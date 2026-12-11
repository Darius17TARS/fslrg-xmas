/* Infoscreen control page: Happy Hour switch. Static; talks to the TV through a secret ntfy.sh topic (see ../js/channel.js).
   The countdowns, T-0 and live screens run by themselves from the timetable, so there are no mode buttons any more.
   The only secret-derived value in this file is VERIFY, an HMAC of a 300k-round PBKDF2 key: it can check a typed
   password but is not the topic or the signing key. Regenerate it with tools/make-verifier.js after a password change. */
(function () {
  'use strict';
  const VERIFY = '8e617c513604972012b43552ce8bf494328f149278e851a5f6414d1929855877';
  const AUTO_OFF_MIN = 180;          // Happy Hour switches itself off after 3 h (the TV enforces this too)
  const $ = (id) => document.getElementById(id);
  const SS = 'fslrg-xmas-ctrl';
  const tm = (ms) => new Date(ms).toLocaleTimeString('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const hmTime = (ms) => new Date(ms).toLocaleTimeString('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' });
  let ch = null, sub = null, online = false, how = '';
  let st = null;                      // latest Happy Hour message on the channel: { v, d, time, id }
  const acks = new Map();             // screen id -> latest ack { v, time }
  let req = null, reqTimer = null;    // the press being confirmed: { v, at, receipt }

  // ---------------------------------------------------------- background (same sky as the TV, no events)
  (function sky() {
    const c = $('sky'), scene = new window.Scene(c);
    scene.noEarth = true; scene.events.nextRocket = scene.events.nextSleigh = 1e9;
    function size() {
      const vw = window.innerWidth, vh = window.innerHeight, P = vw < 700 ? 3 : 4;
      const cw = Math.ceil(vw / P), chh = Math.ceil(vh / P);
      c.style.width = cw * P + 'px'; c.style.height = chh * P + 'px';
      scene.resize({ W: cw, H: chh, x0: 0, y0: 0, k: Math.max(0.5, cw / 480) });
    }
    size(); window.addEventListener('resize', size);
    let last = performance.now();
    (function loop(t) { scene.frame(Math.min(0.1, (t - last) / 1000)); last = t; requestAnimationFrame(loop); })(last);
  })();

  // ---------------------------------------------------------- state helpers
  const isOn = () => !!(st && st.v === 1 && Date.now() < st.time + Math.min(st.d || AUTO_OFF_MIN, AUTO_OFF_MIN) * 60000 + 5000);
  const untilMs = () => st ? st.time + Math.min(st.d || AUTO_OFF_MIN, AUTO_OFF_MIN) * 60000 : 0;
  function screensAfter(t, v) { let n = 0, last = 0; for (const a of acks.values()) if (a.time >= t - 1000 && a.v === v) { n++; last = Math.max(last, a.time); } return { n, last }; }

  function step(id, state, text) { const e = $(id); e.className = 'st ' + state; e.querySelector('span').textContent = text; e.hidden = false; }
  function render() {
    $('dot').className = online ? 'ok' : 'off';
    const on = isOn();
    document.body.classList.toggle('hh-on', on);
    $('hhState').textContent = !st && !online ? '…' : on ? 'ON · all drinks one euro' : 'Off';
    $('hhSub').textContent = !online ? (how === 'rate limited' ? 'ntfy.sh is rate limiting this network. Retrying…' : 'Offline. Retrying…')
      : on ? 'Since ' + hmTime(st.time) + ' · switches off by itself at ' + hmTime(untilMs())
      : st ? 'Last change ' + tm(st.time) : 'Connected. Happy Hour has not been started yet.';
    $('hhOn').disabled = !ch || (req && req.v === 1 && !req.done);
    $('hhOff').disabled = !ch || (req && req.v === 0 && !req.done);
    // what the screens report
    // screens that confirmed the CURRENT state (older test tabs or screens that are off don't count)
    let n = 0, last = 0;
    if (st) for (const a of acks.values()) if (a.v === st.v && a.time >= st.time - 1000) { n++; last = Math.max(last, a.time); }
    $('tvState').textContent = !st ? (acks.size ? 'A screen is connected. Happy Hour has not been used yet.' : 'No screen has reported yet (open the TV link on the TV once).')
      : n ? n + (n === 1 ? ' screen shows' : ' screens show') + ' this (last confirmation ' + tm(last) + ')' : 'No screen has confirmed the current state yet.';
    // confirmation of the last press
    if (req) {
      const word = req.v ? 'ON' : 'OFF';
      if (req.receipt) step('stSent', 'ok', 'Sent: ntfy.sh accepted "Happy Hour ' + word + '" at ' + tm(req.receipt.time * 1000));
      else if (req.err) step('stSent', 'bad', req.err);
      else step('stSent', 'wait', 'Sending "Happy Hour ' + word + '"…');
      const echoed = req.receipt && st && st.id === req.receipt.id;
      if (req.receipt) step('stEcho', echoed ? 'ok' : 'wait', echoed ? 'Read back from the channel: Happy Hour ' + word : 'Reading it back from the channel…');
      else $('stEcho').hidden = true;
      if (req.receipt) {
        const s = screensAfter(req.receipt.time * 1000, req.v);
        if (s.n) { step('stTV', 'ok', 'TV switched to Happy Hour ' + word + ' (' + s.n + (s.n === 1 ? ' screen' : ' screens') + ', ' + tm(s.last) + ')'); req.done = true; }
        else if (Date.now() - req.at > 15000) step('stTV', 'bad', 'No TV has confirmed yet. Is the TV on and online, and was the TV link opened on it once?');
        else step('stTV', 'wait', 'Waiting for the TV to confirm…');
      } else $('stTV').hidden = true;
    }
  }
  function say(text, bad) { const m = $('msg'); m.textContent = text || ''; m.className = 'msg' + (bad ? ' bad' : ''); }

  async function press(on) {
    if (!ch) return;
    req = { v: on ? 1 : 0, at: Date.now(), receipt: null, err: '', done: false };
    say(''); render();
    clearInterval(reqTimer);
    reqTimer = setInterval(() => { render(); if (!req || req.done || Date.now() - req.at > 60000) clearInterval(reqTimer); }, 500);
    try {
      req.receipt = await window.Channel.publishHH(ch.topic, ch.sign, on, AUTO_OFF_MIN);
      if (!req.receipt.id) req.receipt = { id: 'x', time: Math.round(Date.now() / 1000) };
      if (sub) { setTimeout(sub.poll, 600); setTimeout(sub.poll, 2500); }   // read it back even if the live stream is slow
    } catch (e) {
      req.err = /429/.test(String(e.message)) ? 'ntfy.sh message limit reached for this network. Switch to mobile data and press again.' : 'Could not send. Check the connection and press again.';
    }
    render();
  }

  function open(c) {
    ch = c;
    $('login').hidden = true; $('panel').hidden = false;
    $('tvlink').value = location.origin + location.pathname.replace(/ctrl-[^/]*\/?(index\.html)?$/, /index\.html$/.test(location.pathname) ? 'index.html' : '') + '#k=' + ch.topic + '&s=' + ch.sign;
    render();
    sub = window.Channel.watch(ch.topic, ch.sign, {
      onHH(m) { st = m; render(); },
      onAck(m) { const p = acks.get(m.sid); if (!p || m.time >= p.time) acks.set(m.sid, { v: m.v, time: m.time }); render(); },
      onStatus(ok, h) { online = ok; how = h || ''; render(); }
    });
  }
  function lock() {
    sessionStorage.removeItem(SS);
    if (sub) sub.stop();
    sub = null; ch = null; st = null; req = null; online = false; acks.clear();
    for (const id of ['stSent', 'stEcho', 'stTV']) $(id).hidden = true;
    $('panel').hidden = true; $('login').hidden = false; $('pw').value = ''; $('loginMsg').textContent = '';
    $('tvlink').value = '';
  }

  $('hhOn').addEventListener('click', () => press(true));
  $('hhOff').addEventListener('click', () => press(false));

  $('login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const go = $('go'), msg = $('loginMsg'), pw = $('pw').value;
    if (!pw) return;
    go.disabled = true; go.textContent = 'Checking…'; msg.textContent = '';
    try {
      const d = await window.Channel.derive(pw);
      await new Promise((r) => setTimeout(r, 350));
      if (d.verify === VERIFY) {
        sessionStorage.setItem(SS, JSON.stringify({ topic: d.topic, sign: d.sign }));
        $('pw').value = '';
        open({ topic: d.topic, sign: d.sign });
      } else { msg.textContent = 'Wrong password.'; msg.className = 'msg bad'; }
    } catch (err) { msg.textContent = 'This browser cannot run the login (needs HTTPS and WebCrypto).'; msg.className = 'msg bad'; }
    go.disabled = false; go.textContent = 'Unlock';
  });

  $('show').addEventListener('click', () => {
    const i = $('tvlink'), hide = i.type === 'text';
    i.type = hide ? 'password' : 'text'; $('show').textContent = hide ? 'Show' : 'Hide';
  });
  $('copy').addEventListener('click', async () => {
    const i = $('tvlink'), v = i.value, b = $('copy');
    let ok = false;
    try { await navigator.clipboard.writeText(v); ok = true; } catch (e) {
      const t = i.type; i.type = 'text'; i.focus(); i.select(); i.setSelectionRange(0, v.length);
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      i.type = t; i.blur();
    }
    b.textContent = ok ? 'Copied' : 'Press and hold to copy'; if (!ok) { i.type = 'text'; $('show').textContent = 'Hide'; }
    setTimeout(() => { b.textContent = 'Copy'; }, 2200);
  });
  $('logout').addEventListener('click', lock);
  setInterval(render, 15000);   // auto-off time passes, "no TV confirmed" timeouts

  try {
    const saved = JSON.parse(sessionStorage.getItem(SS) || 'null');
    if (saved && /^[0-9a-f]{64}$/.test(saved.topic) && /^[0-9a-f]{64}$/.test(saved.sign)) open(saved);
  } catch (e) { /* ignore */ }
})();
