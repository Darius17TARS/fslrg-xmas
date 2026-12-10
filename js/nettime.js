/* FSLRG Christmas infoscreen: network time correction.
   The TV's own clock may be wrong (minutes, hours, even the date). This module asks a few internet clocks
   for the real time, computes  offset = realTime - Date.now()  and exposes NetTime.now() = Date.now() + offset.
   Sources (each one is optional, failures are ignored):
     1. same-origin  version.json  -> HTTP Date header (1 s resolution), served by GitHub Pages itself
     2. https://timeapi.io         -> JSON with milliseconds (UTC)
     3. https://www.cloudflare.com/cdn-cgi/trace -> "ts=<unix seconds>" (1 s resolution)
   Every sample is corrected for the round trip (midpoint). Sources are cross-checked against each other;
   the last good offset is kept in localStorage so a reload without internet still starts corrected. */
(function () {
  'use strict';
  const LS = 'fslrg-xmas-nettime';
  const RESYNC_MS = 10 * 60 * 1000;       // normal resync interval
  const RETRY_MS = [20e3, 60e3, 3 * 60e3]; // quicker retries while no source has answered yet
  const TIMEOUT_MS = 8000;
  const AGREE_MS = 3000;                  // sources within 3 s of each other are considered to agree
  const SNAP_MS = 3000;                   // corrections larger than this are applied at once
  const SLEW_RATE = 0.05;                 // small corrections: the shown clock runs at 0.95x .. 1.05x until caught up
  const MIN_TRUE = Date.UTC(2025, 0, 1), MAX_TRUE = Date.UTC(2036, 0, 1);

  let target = 0;     // best known offset (real - device)
  let applied = 0;    // offset currently used (slews towards target for small changes)
  let slewLast = performance.now();
  let haveSync = false, source = 'device clock', failures = 0, running = false;

  // ---- restore the last good offset (only if the device clock moved forwards by a plausible amount since then)
  try {
    const s = JSON.parse(localStorage.getItem(LS) || 'null');
    if (s && isFinite(s.offset) && isFinite(s.dev)) {
      const since = Date.now() - s.dev;
      const trueEst = Date.now() + s.offset;
      if (since > -60e3 && since < 3 * 86400e3 && trueEst > MIN_TRUE && trueEst < MAX_TRUE) {
        target = applied = s.offset; source = 'saved';
      }
    }
  } catch (e) { /* ignore */ }

  function slew() {
    const p = performance.now(), dt = Math.max(0, p - slewLast);
    slewLast = p;
    const diff = target - applied;
    if (diff === 0) return;
    const step = dt * SLEW_RATE;
    applied = Math.abs(diff) <= step ? target : applied + Math.sign(diff) * step;
  }
  function now() { slew(); return Date.now() + applied; }

  function setTarget(offset, src) {
    slew();
    target = offset;
    if (Math.abs(target - applied) > SNAP_MS) applied = target;   // big error: correct immediately
    haveSync = true; source = src; failures = 0;
    try { localStorage.setItem(LS, JSON.stringify({ offset: Math.round(target), dev: Date.now() })); } catch (e) { /* ignore */ }
    try { console.info('[time] synced via ' + src + ', correction ' + (target / 1000).toFixed(1) + ' s'); } catch (e) { /* ignore */ }
  }

  function fetchT(url) {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const t = setTimeout(() => { try { ctl && ctl.abort(); } catch (e) { /* ignore */ } }, TIMEOUT_MS);
    const o = { cache: 'no-store' };
    if (ctl) o.signal = ctl.signal;
    return fetch(url, o).finally(() => clearTimeout(t));
  }

  // one sample: offset = estimated real time at the midpoint of the request - device time at that midpoint
  async function sample(src) {
    const p0 = performance.now();
    const r = await fetchT(src.url());
    if (!r.ok) throw new Error('http ' + r.status);
    const server = await src.parse(r);
    const p1 = performance.now(), d1 = Date.now();
    if (!isFinite(server) || server < MIN_TRUE || server > MAX_TRUE) throw new Error('bad time');
    const rtt = p1 - p0;
    const devMid = d1 - (p1 - p0) / 2;
    // 1 s-resolution sources report the start of a second: add half a second on average
    return { offset: server + src.res / 2 + rtt / 2 - devMid, rtt, name: src.name, ms: src.res < 1000 };
  }

  const SOURCES = [
    {
      name: 'github-pages', res: 1000,
      url: () => new URL('version.json?t=' + Math.random().toString(36).slice(2), document.baseURI).href,
      parse: async (r) => { const s = r.headers.get('date'); await r.text().catch(() => {}); return s ? Date.parse(s) : NaN; }
    },
    {
      name: 'timeapi.io', res: 1,
      url: () => 'https://timeapi.io/api/Time/current/zone?timeZone=UTC',
      parse: async (r) => {
        const j = await r.json();
        if (j && typeof j.dateTime === 'string') return Date.parse(j.dateTime.replace(/(\.\d{3})\d*$/, '$1') + 'Z');
        return NaN;
      }
    },
    {
      name: 'cloudflare', res: 1000,
      url: () => 'https://www.cloudflare.com/cdn-cgi/trace',
      parse: async (r) => { const m = /^ts=(\d+(?:\.\d+)?)$/m.exec(await r.text()); return m ? parseFloat(m[1]) * 1000 : NaN; }
    }
  ];

  async function bestSample(src) {
    let best = null;
    for (let i = 0; i < 2; i++) {
      try {
        const s = await sample(src);
        if (!best || s.rtt < best.rtt) best = s;
      } catch (e) { break; }   // unreachable: don't hammer it
    }
    return best;
  }

  async function sync() {
    if (running) return;
    running = true;
    let ok = false;
    try {
      const results = (await Promise.all(SOURCES.map(bestSample))).filter(Boolean);
      let group = [];
      for (const a of results) {
        const g = results.filter((b) => Math.abs(b.offset - a.offset) <= AGREE_MS);
        if (g.length > group.length || (g.length === group.length && g.some((s) => s.ms))) group = g;
      }
      // two or more sources that all disagree: trust nothing new this round
      if (results.length >= 2 && group.length < 2) group = [];
      if (group.length) {
        // prefer a millisecond-precision source if it agrees with the others
        const pick = group.filter((s) => s.ms).sort((a, b) => a.rtt - b.rtt)[0] || group.sort((a, b) => a.rtt - b.rtt)[0];
        setTarget(pick.offset, group.map((s) => s.name).join('+'));
        ok = true;
      }
    } catch (e) { /* never break the screen */ }
    if (!ok) {
      failures++;
      try { console.info('[time] no reliable network time, keeping ' + source); } catch (e) { /* ignore */ }
    }
    running = false;
    const delay = ok ? RESYNC_MS : RETRY_MS[Math.min(failures - 1, RETRY_MS.length - 1)];
    setTimeout(sync, delay);
  }
  // start after the first frames are drawn
  setTimeout(sync, 0);
  // when the TV comes back online, resync soon
  try { window.addEventListener('online', () => setTimeout(sync, 1000)); } catch (e) { /* ignore */ }

  window.NetTime = {
    now,
    offset: () => { slew(); return applied; },
    status: () => ({ offsetMs: Math.round(applied), targetMs: Math.round(target), source, synced: haveSync })
  };
})();
