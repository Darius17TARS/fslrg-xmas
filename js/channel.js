/* FSLRG Xmas Infoscreen: remote control channel.
   Static, serverless: control page and TV talk through a secret topic on ntfy.sh.
   - The password never leaves the control page. PBKDF2-SHA256 (300k iterations) turns it into a master key,
     HMAC(master, label) then yields three independent values: a verifier (the only thing committed to the
     repo), the secret topic name, and a signing key.
   - The TV learns topic + signing key from the URL fragment of the "TV link" (shown on the control page after login).
   - Every message is {m: mode, t: timestamp, g: HMAC(signKey, "m|t")}; the TV ignores anything not validly signed. */
(function () {
  'use strict';
  const NTFY = 'https://ntfy.sh/';
  const ITER = 300000;
  const SALT = 'fslrg-xmas-infoscreen|2026|v1';
  const MODES = ['normal', 'countdown', 'awards', 'mdtfcount', 'mdtf', 'dj', 'auto'];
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
  async function sign(signHex, mode, t) { return toHex(await hmac(fromHex(signHex), mode + '|' + t)); }

  async function publish(topic, signHex, mode) {
    const t = Date.now();
    const body = JSON.stringify({ m: mode, t, g: await sign(signHex, mode, t) });
    const r = await fetch(NTFY + topic, { method: 'POST', body });
    if (!r.ok) throw new Error('ntfy ' + r.status);
    return t;
  }

  // Subscribe with robust reconnect. onState({mode, ts}) fires for each newer valid message.
  function subscribe(topic, signHex, onState, onStatus) {
    let es = null, latest = 0, backoff = 2000, lastSeen = Date.now(), timer = null, stopped = false;
    const status = (ok) => { try { onStatus && onStatus(ok); } catch (e) { /* ignore */ } };
    async function consider(raw) {
      try {
        const m = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (m.event && m.event !== 'message') return;
        const b = JSON.parse(m.message);
        if (!MODES.includes(b.m) || !(b.t > 0)) return;
        if (signHex && b.g !== await sign(signHex, b.m, b.t)) return;   // spoofed / corrupt: ignore
        if (b.t > latest) { latest = b.t; onState({ mode: b.m, ts: b.t }); }
      } catch (e) { /* not ours */ }
    }
    async function poll() {
      try {
        const r = await fetch(NTFY + topic + '/json?poll=1&since=12h', { cache: 'no-store' });
        if (!r.ok) return;
        status(true);
        const lines = (await r.text()).split('\n').filter(Boolean);
        for (const l of lines) await consider(l);
      } catch (e) { /* offline: keep last mode */ }
    }
    function open() {
      if (stopped) return;
      try { es && es.close(); } catch (e) { /* ignore */ }
      es = new EventSource(NTFY + topic + '/sse');
      es.addEventListener('open', () => { lastSeen = Date.now(); backoff = 2000; status(true); poll(); });
      es.addEventListener('message', (e) => { lastSeen = Date.now(); consider(e.data); });
      es.addEventListener('keepalive', () => { lastSeen = Date.now(); });
      es.onerror = () => {
        status(false);
        try { es.close(); } catch (e) { /* ignore */ }
        setTimeout(open, backoff);
        backoff = Math.min(30000, Math.round(backoff * 1.7));
      };
    }
    open();
    poll();
    // watchdog: ntfy sends keepalives about every 55 s; reconnect if the stream went silent, and re-poll every minute
    timer = setInterval(() => {
      if (Date.now() - lastSeen > 150000) { lastSeen = Date.now(); open(); }
      poll();
    }, 60000);
    return { stop() { stopped = true; clearInterval(timer); try { es && es.close(); } catch (e) { /* ignore */ } } };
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

  window.Channel = { MODES, derive, publish, subscribe, loadTV, ITER, SALT };
})();
