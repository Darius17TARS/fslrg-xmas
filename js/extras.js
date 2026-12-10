/* FSLRG Christmas infoscreen: outside temperature (Open-Meteo), walking times and the Friday-night U-Bahn notice.
   Everything is optional: if the weather can't be loaded the temperature simply stays hidden. */
(function () {
  'use strict';
  const CFG = window.INFOSCREEN_CONFIG, ART = window.ART;
  const WXC = CFG.weather || {}, V = CFG.venue || { lat: 48.04879, lon: 11.6566 };
  const netNow = () => (window.NetTime ? window.NetTime.now() : Date.now());
  const MINUS = '\u2212';
  const pad2 = (n) => String(n).padStart(2, '0');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const fmtT = (v) => { const r = Math.round(v); return (r < 0 ? MINUS : '') + Math.abs(r); };
  let badge = null, sim = false;

  // ------------------------------------------------------------ weather
  const WX = { data: null, ts: 0, idx: null };
  function indexHourly() { WX.idx = new Map(); if (WX.data && WX.data.hourly) WX.data.hourly.time.forEach((t, i) => WX.idx.set(t, i)); }
  function loadCache() {
    try { const s = JSON.parse(localStorage.getItem('fslrg-xmas-wx') || 'null'); if (s && s.data && s.ts) { WX.data = s.data; WX.ts = s.ts; indexHourly(); } } catch (e) { /* ignore */ }
  }
  async function fetchWx() {
    if (WXC.enabled === false) return;
    try {
      const u = 'https://api.open-meteo.com/v1/forecast?latitude=' + V.lat + '&longitude=' + V.lon +
        '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,apparent_temperature,weather_code&timezone=Europe%2FBerlin&forecast_days=3';
      const r = await fetch(u, { cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json();
      if (!j || !j.current || !j.hourly) return;
      WX.data = j; WX.ts = netNow(); indexHourly();
      try { localStorage.setItem('fslrg-xmas-wx', JSON.stringify({ data: j, ts: WX.ts })); } catch (e) { /* ignore */ }
    } catch (e) { /* offline: keep the last value */ }
  }
  // d: Date whose UTC fields are the Berlin wall clock
  function weatherAt(d) {
    const D = WX.data; if (!D) return null;
    const age = (netNow() - WX.ts) / 60000;
    if (age > 360 && !sim) return null;
    let t, f, code, src;
    if (!sim && age <= 45 && D.current) { t = D.current.temperature_2m; f = D.current.apparent_temperature; code = D.current.weather_code; src = 'now'; }
    else {
      const key = d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()) + 'T' + pad2(d.getUTCHours()) + ':00';
      let i = WX.idx.get(key);
      if (i == null) i = d.getUTCHours();
      t = D.hourly.temperature_2m[i]; f = D.hourly.apparent_temperature[i]; code = D.hourly.weather_code[i]; src = 'forecast';
    }
    if (t == null) return null;
    return { t, f: f == null ? t : f, code, src, age, stale: !sim && age > 30 };
  }
  // "°C" drawn as pixels on the FSLRG numeral grid (1 art px = 0.1 em, a digit is 7 art px tall and sits on the baseline).
  // The degree ring is 4x4 at the cap top; the C is bold and as tall as the digits. The canvas is sized in em so it
  // scales with whatever font-size the temperature is shown at, and its bottom edge is the baseline.
  const DEG = ['.##.', '#..#', '#..#', '.##.'];
  const CEE = ['.####.', '##..##', '##....', '##....', '##....', '##..##', '.####.'];
  function unit(color) {
    const GAP = 1, degW = 4, cW = 6, H = 7, W = degW + GAP + cW;
    const c = ART.mkc(W, H), x = c.getContext('2d'); x.fillStyle = color || '#f4e9d0';
    const paint = (rows, ox) => rows.forEach((row, yy) => { for (let xx = 0; xx < row.length; xx++) if (row[xx] === '#') x.fillRect(ox + xx, yy, 1, 1); });
    paint(DEG, 0); paint(CEE, degW + GAP);
    c.className = 'px-sprite u-px';
    c.style.width = (W * 0.1) + 'em'; c.style.height = (H * 0.1) + 'em';
    return c;
  }
  const ageLabel = (m) => m < 90 ? Math.round(m) + ' min ago' : Math.round(m / 60) + ' h ago';

  // ------------------------------------------------------------ pixel icons (native grid)
  function thermo(t) {
    const c = ART.mkc(8, 20), x = c.getContext('2d');
    const p = (px, py, col) => { x.fillStyle = col; x.fillRect(px, py, 1, 1); };
    const merc = t <= 0 ? '#7ff0ff' : t <= 10 ? '#64a0e0' : t <= 20 ? '#ffc85a' : '#e8434f';
    const lvl = Math.max(1, Math.min(11, Math.round((t + 12) / 42 * 11)));
    p(3, 0, '#7b88ad'); p(4, 0, '#4a5580');
    for (let y = 1; y <= 12; y++) { p(2, y, '#9aa7cc'); p(5, y, '#4a5580'); p(3, y, '#141a33'); p(4, y, '#141a33'); }
    for (let y = 12 - lvl + 1; y <= 12; y++) { p(3, y, merc); p(4, y, merc === '#7ff0ff' ? '#3fd9f2' : merc === '#64a0e0' ? '#2d5a9e' : merc === '#ffc85a' ? '#c78a2c' : '#9e2236'); }
    p(3, 12 - lvl + 1, '#ffffff');
    for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) {
      const dx = i - 3.5, dy = j + 13.5 - 16.5 + 0.0, d = Math.hypot(dx, dy * 1.0);
      if (d <= 3.6) p(i, 13 + j, d > 2.6 ? (dx < 0 ? '#9aa7cc' : '#4a5580') : (dx < -0.5 && dy < 0 ? '#ffffff' : merc));
    }
    p(2, 15, '#ffffff');
    for (const y of [2, 4, 6, 8, 10]) { p(6, y, '#55608a'); if (y % 4 === 2) p(7, y, '#55608a'); }
    return c;
  }
  const FLAKE = ['.....W.....', '..W..W..W..', '...W.W.W...', '....cWc....', '.W..WWW..W.', 'WWWWWcWWWWW', '.W..WWW..W.', '....cWc....', '...W.W.W...', '..W..W..W..', '.....W.....'];
  function flake() {
    const c = ART.mkc(11, 11), x = c.getContext('2d');
    FLAKE.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.') return; x.fillStyle = ch === 'W' ? '#f4f8ff' : '#7ff0ff'; x.fillRect(i, j, 1, 1); }));
    return c;
  }
  const MOON = ['...LLL...', '..LLY....', '.LLY.....', '.LLY.....', '.LLY.....', '.LLLY....', '..LLLYYY.', '...LLLLY.', '.....YY..'];
  function moon() {
    const c = ART.mkc(9, 9), x = c.getContext('2d');
    MOON.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.') return; x.fillStyle = ch === 'L' ? '#fff0b8' : '#ffc85a'; x.fillRect(i, j, 1, 1); }));
    return c;
  }
  const asEl = (canvas, scale) => { const c = ART.mkc(canvas.width, canvas.height); c.getContext('2d').drawImage(canvas, 0, 0); c.className = 'px-sprite'; c.style.width = canvas.width * scale + 'px'; c.style.height = canvas.height * scale + 'px'; return c; };

  // ------------------------------------------------------------ Friday-night U-Bahn notice
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function ubahn(d) {
    const U = CFG.uBahn || {};
    if (U.mode === 'off') return { on: false };
    if (window.INFOSCREEN_DEMO && CFG.demo && CFG.demo.uBahn) return { on: true, text: 'Friday night: U-Bahn runs all night', detail: U.detail || '' };
    let eve = d.getUTCDay();                   // weekday of the evening this party night belongs to
    if (d.getUTCHours() < 12) eve = (eve + 6) % 7;
    const night = U.force ? U.force : DAYS[eve];
    const on = U.mode === 'on' || eve === 5 || eve === 6;
    return { on, text: night + ' night: U-Bahn runs all night', detail: U.detail || '' };
  }

  // ------------------------------------------------------------ DOM pieces
  const adviceFor = (t) => t <= 5 ? 'Dress warm tonight.' : t <= 14 ? 'A jacket helps.' : 'Mild evening.';
  function weatherCard(w) {
    const card = el('div', 'x-card x-wx');
    const art = el('div', 'x-art'); art.append(asEl(thermo(w.t), 4));
    if (w.t <= 2) { const f = asEl(flake(), 4); f.classList.add('x-flake'); art.append(f); }
    const tx = el('div', 'x-tx');
    const big = el('div', 'x-big'); big.append("It's " + fmtT(w.t), unit('#f4e9d0'), ' outside.');
    tx.append(big);
    const sub = el('div', 'x-sub');
    if (Math.abs(w.f - w.t) >= 1.5) sub.append('Feels like ' + fmtT(w.f), unit('#b4c3ea'), '. ');
    sub.append(adviceFor(Math.min(w.t, w.f)));
    tx.append(sub);
    if (w.stale) tx.append(el('div', 'x-age', 'Updated ' + ageLabel(w.age)));
    card.append(art, tx);
    return card;
  }
  function walkCard() {
    const items = (CFG.walk && CFG.walk.items) || [];
    if (!items.length) return null;
    const card = el('div', 'x-card x-walk');
    card.append(el('div', 'x-h', 'Walk'));
    for (const it of items) { const r = el('div', 'x-row'); r.append(el('span', 'x-n', it.name), el('span', 'x-v', it.km.toFixed(1) + ' km · ' + it.min + ' min')); card.append(r); }
    return card;
  }
  function ubahnBanner(u) {
    const b = el('div', 'x-ub');
    b.append(asEl(moon(), 4));
    const tx = el('div', 'x-ubt'); tx.append(el('b', null, u.text));
    if (u.detail) tx.append(el('span', null, u.detail));
    b.append(tx);
    return b;
  }
  const filled = new WeakMap();
  // fills a container with the weather card, walking times and (optionally) the U-Bahn banner
  function fill(box, d, opts) {
    const w = weatherAt(d), u = ubahn(d), o = opts || {};
    const key = [w ? Math.round(w.t) + '/' + Math.round(w.f) + (w.stale ? 's' + Math.round(w.age / 10) : '') : '-', u.on ? u.text : '-', o.banner, o.cards].join('|');
    if (filled.get(box) === key) return; filled.set(box, key);
    box.textContent = '';
    if (o.cards !== false) {
      const row = el('div', 'x-cards');
      if (w) row.append(weatherCard(w));
      const wc = walkCard(); if (wc) row.append(wc);
      if (!w) row.classList.add('one');
      box.append(row);
    }
    if (o.banner !== false && u.on) box.append(ubahnBanner(u));
  }

  // header chip + footer lines
  let chip, chipArt, chipT, chipF, walkEl, ubnEl, lastChip = '', lastWalk = '', lastUbn = '';
  function init(o) {
    badge = o.badge; sim = !!o.sim;
    chip = document.getElementById('wx'); walkEl = document.getElementById('walk'); ubnEl = document.getElementById('ubn');
    if (chip) { chipArt = chip.querySelector('.wx-art'); chipT = chip.querySelector('.wx-t'); chipF = chip.querySelector('.wx-f'); }
    loadCache(); fetchWx();
    if (WXC.enabled !== false) setInterval(fetchWx, (WXC.refreshMinutes || 10) * 60000);
    if (walkEl) {
      const items = (CFG.walk && CFG.walk.items) || [];
      walkEl.textContent = '';
      if (items.length) {
        walkEl.append(el('span', 'wk-l', 'Walk'));
        items.forEach((it, i) => { const s = el('span', 'wk-i'); s.append(el('b', null, it.name), ' ' + it.km.toFixed(1) + ' km · ' + it.min + ' min'); walkEl.append(s); });
        walkEl.hidden = false;
      }
    }
  }
  function tick(d) {
    if (chip) {
      const w = weatherAt(d), key = w ? Math.round(w.t) + '/' + Math.round(w.f) + w.stale : '-';
      if (key !== lastChip) {
        lastChip = key;
        chip.hidden = !w;
        if (w) {
          chipArt.textContent = ''; chipArt.append(asEl(thermo(w.t), 4));
          chipT.textContent = ''; chipT.append(fmtT(w.t), unit('#f4e9d0'));
          chipF.textContent = ''; chipF.append(Math.abs(w.f - w.t) >= 1.5 ? 'feels ' + fmtT(w.f) : 'outside'); if (Math.abs(w.f - w.t) >= 1.5) { chipF.append(unit('#b4c3ea')); }
          if (w.stale) chipF.append(' · ' + ageLabel(w.age));
        }
      }
    }
    if (ubnEl) {
      const u = ubahn(d), k = u.on ? u.text : '';
      if (k !== lastUbn) { lastUbn = k; ubnEl.hidden = !u.on; ubnEl.textContent = u.on ? u.text : ''; }
    }
  }
  window.Extras = { init, tick, fill, weatherAt, ubahn, thermo, flake, moon, asEl, fmtT };
})();
