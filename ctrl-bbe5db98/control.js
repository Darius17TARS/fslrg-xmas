/* Infoscreen control page. Static; talks to the TV through a secret ntfy.sh topic (see ../js/channel.js).
   The only secret-derived value in this file is VERIFY, an HMAC of a 300k-round PBKDF2 key: it can check a typed
   password but is not the topic or the signing key. Regenerate it with tools/make-verifier.js after a password change. */
(function () {
  'use strict';
  const VERIFY = '8e617c513604972012b43552ce8bf494328f149278e851a5f6414d1929855877';
  const $ = (id) => document.getElementById(id);
  const MODES = [
    { id: 'auto', name: 'Auto (follow schedule)', sub: 'Countdowns start by themselves 15 min before each event', icon: ['sparkle', 3], tone: '#7ff0ff' },
    { id: 'normal', name: 'Normal', sub: 'Clock and timetable', icon: ['bus', 2], tone: '#bfe3ff' },
    { id: 'countdown', name: 'Teaching Award countdown', sub: 'T-0 at 19:28, "Head to HS10", live at 19:30', icon: ['rocket', 2], tone: '#ffc85a' },
    { id: 'awards', name: 'Teaching Award · live now', sub: 'Trophy and spotlights', icon: ['trophy', 2], tone: '#ffc85a' },
    { id: 'mdtfcount', name: 'MDTF countdown', sub: 'T-0 at 20:58 (A340 takes off), "Head to HS11", live at 21:00', icon: ['plane', 2], tone: '#c05cff' },
    { id: 'mdtf', name: 'MDTF on stage', sub: 'DJ booth, neon sign and stage lights', icon: ['headphones', 3], tone: '#c05cff' },
    { id: 'dj', name: 'DJ / Party', sub: 'Disco ball and equalizer', icon: ['disco', 3], tone: '#3fbf7f' }
  ];
  const NAME = Object.fromEntries(MODES.map((m) => [m.id, m.name]));
  const SS = 'fslrg-xmas-ctrl';
  let ch = null, sub = null, active = null, activeTs = 0, pending = null, pendingTimer = null, online = false;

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

  // ---------------------------------------------------------- UI
  function buildModes() {
    const box = $('modes'); box.textContent = '';
    for (const m of MODES) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'mode'; b.dataset.mode = m.id; b.style.setProperty('--tone', m.tone);
      const ic = document.createElement('span'); ic.className = 'ic'; ic.append(window.PIX.element(m.icon[0], m.icon[1]));
      const tx = document.createElement('span'); tx.className = 'tx';
      const n = document.createElement('b'); n.textContent = m.name;
      const s = document.createElement('small'); s.textContent = m.sub;
      tx.append(n, s);
      const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = 'On air';
      tx.append(tag);
      b.append(ic, tx);
      b.addEventListener('click', () => choose(m.id));
      box.append(b);
    }
  }
  function render() {
    for (const b of $('modes').children) {
      b.classList.toggle('on', b.dataset.mode === active);
      b.classList.toggle('pending', b.dataset.mode === pending);
    }
    $('nowName').textContent = active && active !== 'auto' ? NAME[active] : (online ? 'Auto (follow schedule)' : '…');
    $('dot').className = online ? 'ok' : 'off';
    const t = activeTs ? new Date(activeTs) : null;
    $('nowSub').textContent = !online ? 'Offline. Retrying…' : t ? 'Set at ' + t.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'Connected. No mode set yet.';
  }
  function say(text, bad) { const m = $('msg'); m.textContent = text || ''; m.className = 'msg' + (bad ? ' bad' : ''); }

  async function choose(id) {
    if (!ch) return;
    pending = id; say(''); render();
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(() => { if (pending === id) { pending = null; say('Sent, but not confirmed yet. Check the TV.', true); render(); } }, 9000);
    try { await window.Channel.publish(ch.topic, ch.sign, id); }
    catch (e) {
      pending = null; clearTimeout(pendingTimer);
      say(/429/.test(String(e.message)) ? 'ntfy.sh message limit reached for this network today. Switch to mobile data or Wi-Fi and retry.' : 'Could not send. Check the connection and try again.', true);
      render();
    }
  }

  function open(c) {
    ch = c;
    $('login').hidden = true; $('panel').hidden = false;
    buildModes();
    $('tvlink').value = location.origin + location.pathname.replace(/ctrl-[^/]*\/?$/, '') + '#k=' + ch.topic + '&s=' + ch.sign;
    render();
    sub = window.Channel.subscribe(ch.topic, ch.sign, (st) => {
      active = st.mode; activeTs = st.ts;
      if (pending === st.mode) { pending = null; clearTimeout(pendingTimer); say(''); }
      render();
    }, (ok) => { online = ok; render(); });
  }
  function lock() {
    sessionStorage.removeItem(SS);
    if (sub) sub.stop();
    sub = null; ch = null; active = null; pending = null; online = false;
    $('panel').hidden = true; $('login').hidden = false; $('pw').value = ''; $('loginMsg').textContent = '';
    $('tvlink').value = '';
  }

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

  try {
    const saved = JSON.parse(sessionStorage.getItem(SS) || 'null');
    if (saved && /^[0-9a-f]{64}$/.test(saved.topic) && /^[0-9a-f]{64}$/.test(saved.sign)) open(saved);
  } catch (e) { /* ignore */ }
})();
