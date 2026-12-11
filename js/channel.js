/* FSLRG Xmas Infoscreen: remote control channel (Happy Hour switch).
   Static, serverless: control page and TV talk through a secret topic on ntfy.sh.
   - The password never leaves the control page. PBKDF2-SHA256 (300k iterations) turns it into a master key,
     HMAC(master, label) then yields three independent values: a verifier (the only thing committed to the
     repo), the secret topic name, and a signing key.
   - The TV learns topic + signing key from the URL fragment of the "TV link" (shown on the control page after login).
   - Messages (JSON, HMAC-signed with the signing key; anything unsigned or unknown is ignored):
       {k:'hh', v:1|0, d:<auto-off minutes>, t, g}    Happy Hour on/off, sent by the control page
       {k:'ack', v:1|0, id:<screen id>, t, g}         "I am showing Happy Hour on/off", sent by every TV after a change
   - Transport: every client fetches the full recent history on load (so a TV that was off still gets the latest state),
     listens on the live stream (EventSource) and ALSO polls for new messages as a safety net: every 6 s while the live
     stream is down or unsupported, every 30 s while it is healthy. Order = ntfy server time, so phone clocks don't matter. */
(function () {
  'use strict';
  const NTFY = 'https://ntfy.sh/';
  const ITER = 300000;
  const SALT = 'fslrg-xmas-infoscreen|2026|v1';
  const enc = new TextEncoder();
  const toHex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  const fromHex = (h) => new Uint8Array((h.match(/../g) || []).map((x) => parseInt(x, 16)));

  async function hmac(keyBytes, msg) {
    const k = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return crypto.subtle.sign('HMAC', k, enc.encode(msg));
  }
  async function derive(password) {
    const pk = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const master = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(SALT), iterations: ITER }, pk, 256);
    const m = new Uint8Array(master);
    return {
      verify: toHex(await hmac(m, 'verify')),
      topic: toHex(await hmac(m, 'channel')),   // 64 hex chars, valid ntfy topic
      sign: toHex(await hmac(m, 'sign'))
    };
  }
  const payload = (b) => b.k === 'hh' ? 'hh|' + b.v + '|' + b.d + '|' + b.t : 'ack|' + b.v + '|' + b.id + '|' + b.t;
  async function signMsg(signHex, b) { return toHex(await hmac(fromHex(signHex), payload(b))); }

  async function post(topic, signHex, b) {
    b.g = await signMsg(signHex, b);
    const r = await fetch(NTFY + topic, { method: 'POST', body: JSON.stringify(b), cache: 'no-store' });
    if (!r.ok) throw new Error('ntfy ' + r.status);
    let j = null; try { j = await r.json(); } catch (e) { /* ignore */ }
    return j || {};   // ntfy's receipt: { id, time, ... }
  }
  // Happy Hour on/off from the control page. Returns the ntfy receipt (id + server time) = proof it was accepted.
  function publishHH(topic, signHex, on, minutes) { return post(topic, signHex, { k: 'hh', v: on ? 1 : 0, d: on ? Math.round(minutes || 180) : 0, t: Date.now() }); }
  function publishAck(topic, signHex, on, id) { return post(topic, signHex, { k: 'ack', v: on ? 1 : 0, id: String(id).slice(0, 16), t: Date.now() }); }

  // watch(topic, signKey, { onHH(msg), onAck(msg), onStatus(ok, how) })  msg = { v, d, t, time (server ms), id (ntfy id), sid }
  function watch(topic, signHex, h) {
    const seen = new Set();
    let since = '12h', es = null, esOk = false, esLast = 0, stopped = false, pollTimer = null, backoff = 2000, lastHH = -1, polling = false;
    const status = (ok, how) => { try { h.onStatus && h.onStatus(ok, how); } catch (e) { /* ignore */ } };
    async function consider(raw) {
      let m;
      try { m = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return; }
      if (!m || (m.event && m.event !== 'message') || !m.id || seen.has(m.id)) return;
      seen.add(m.id); since = m.id;
      let b; try { b = JSON.parse(m.message); } catch (e) { return; }
      if (!b || (b.k !== 'hh' && b.k !== 'ack') || !(b.t > 0) || (b.v !== 0 && b.v !== 1)) return;
      try { if (!signHex || b.g !== await signMsg(signHex, b)) return; } catch (e) { return; }   // spoofed / corrupt: ignore
      const msg = { v: b.v, d: +b.d || 0, t: b.t, time: (m.time || 0) * 1000, id: m.id, sid: b.id };
      try {
        if (b.k === 'hh') { if (msg.time >= lastHH) { lastHH = msg.time; h.onHH && h.onHH(msg); } }
        else h.onAck && h.onAck(msg);
      } catch (e) { /* handler errors must not kill the channel */ }
    }
    async function poll() {
      if (polling || stopped) return;
      polling = true;
      try {
        const r = await fetch(NTFY + topic + '/json?poll=1&since=' + encodeURIComponent(since), { cache: 'no-store' });
        if (r.status === 429) { status(false, 'rate limited'); }
        else if (r.ok) {
          const lines = (await r.text()).split('\n').filter(Boolean);
          for (const l of lines) await consider(l);
          status(true, esOk ? 'live' : 'polling');
        } else status(false, 'http ' + r.status);
      } catch (e) { status(false, 'offline'); }
      polling = false;
    }
    function schedule() {
      clearTimeout(pollTimer);
      if (stopped) return;
      const healthy = esOk && Date.now() - esLast < 80000;
      pollTimer = setTimeout(async () => { await poll(); schedule(); }, healthy ? 30000 : 6000);
    }
    function openStream() {
      if (stopped || typeof EventSource !== 'function') return;
      try { es && es.close(); } catch (e) { /* ignore */ }
      try {
        es = new EventSource(NTFY + topic + '/sse');
        es.addEventListener('open', () => { esOk = true; esLast = Date.now(); backoff = 2000; poll(); });
        es.addEventListener('message', (e) => { esLast = Date.now(); consider(e.data); });
        es.addEventListener('keepalive', () => { esLast = Date.now(); });
        es.onerror = () => {
          esOk = false;
          try { es.close(); } catch (e) { /* ignore */ }
          setTimeout(openStream, backoff);
          backoff = Math.min(60000, Math.round(backoff * 1.7));
          schedule();
        };
      } catch (e) { esOk = false; }
    }
    poll().then(schedule);
    openStream();
    // stream went silent (no keepalive for 80 s): reopen it
    const wd = setInterval(() => { if (esOk && Date.now() - esLast > 80000) { esOk = false; openStream(); schedule(); } }, 20000);
    const onVis = () => { if (!document.hidden) poll(); };
    try { document.addEventListener('visibilitychange', onVis); window.addEventListener('online', onVis); } catch (e) { /* ignore */ }
    return {
      poll,
      stop() { stopped = true; clearTimeout(pollTimer); clearInterval(wd); try { es && es.close(); } catch (e) { /* ignore */ } try { document.removeEventListener('visibilitychange', onVis); } catch (e) { /* ignore */ } }
    };
  }

  // ---- TV side: the link fragment (#k=<topic>&s=<signKey>) is remembered in localStorage
  const LS = 'fslrg-xmas-channel';
  function loadTV() {
    try {
      const h = new URLSearchParams(location.hash.replace(/^#/, ''));
      if (h.has('clear')) localStorage.removeItem(LS);
      if (/^[A-Za-z0-9_-]{16,64}$/.test(h.get('k') || '')) {
        const s = /^[0-9a-f]{64}$/.test(h.get('s') || '') ? h.get('s') : '';
        localStorage.setItem(LS, JSON.stringify({ k: h.get('k'), s }));
      }
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      const v = JSON.parse(localStorage.getItem(LS) || 'null');
      return v && v.k ? v : null;
    } catch (e) { return null; }
  }

  window.Channel = { derive, publishHH, publishAck, watch, loadTV, ITER, SALT };
})();
