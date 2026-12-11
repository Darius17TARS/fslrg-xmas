/* FSLRG Christmas Party infoscreen: main app.
   URL parameters for testing:
     ?mode=awards       force a show mode (normal | countdown | awards | mdtfcount | mdtf | dj); only when no remote channel is paired
     ?slide=3           start at an info slide
     (the /demo/ page runs this same code with window.INFOSCREEN_DEMO = true)
     ?time=22:05        simulate the clock (Europe/Berlin wall time), runs on from there
     ?date=2026-12-17   simulate the date
     ?speed=60          make simulated time run faster (e.g. 60 = one minute per second)
     ?events=1          launch rocket + sleigh right away (for previews) */
(function () {
  'use strict';
  const CFG = window.INFOSCREEN_CONFIG, DEP = window.DEPARTURES, PIX = window.PIX;
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const STAGE_W = 1920, STAGE_H = 1080, ART = 4;

  // ================================================================ time
  const FMT = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  function berlinWall(ms) {
    const p = {};
    for (const part of FMT.formatToParts(new Date(ms))) p[part.type] = part.value;
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) + (ms % 1000);
  }
  const netNow = () => (window.NetTime ? window.NetTime.now() : Date.now());   // device clock + network time correction
  let tzOffset = berlinWall(netNow()) - netNow(), tzCheckedAt = netNow();
  const speed = Math.max(0.01, parseFloat(params.get('speed')) || 1);
  let sim = null;
  if (params.has('time') || params.has('date') || speed !== 1) {
    const w = new Date(Date.now() + tzOffset);
    let Y = w.getUTCFullYear(), M = w.getUTCMonth(), D = w.getUTCDate(), h = w.getUTCHours(), m = w.getUTCMinutes(), s = w.getUTCSeconds();
    const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(params.get('date') || '');
    if (dm) { Y = +dm[1]; M = +dm[2] - 1; D = +dm[3]; }
    const tm = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(params.get('time') || '');
    if (tm) { h = +tm[1]; m = +tm[2]; s = +(tm[3] || 0); }
    sim = { wall0: Date.UTC(Y, M, D, h, m, s), real0: performance.now() };
  }
  function wallNow() { // "Berlin wall clock" as a UTC-based ms value: read with getUTC*()
    if (DEMO) return demoWall();
    if (sim) return sim.wall0 + (performance.now() - sim.real0) * speed;
    const n = netNow();
    if (n - tzCheckedAt > 60000) { tzOffset = berlinWall(n) - n; tzCheckedAt = n; }
    return n + tzOffset;
  }
  // party night: 12:00 .. 11:59 next day is one continuous evening
  const nightMin = (h, m) => (h < 12 ? h + 24 : h) * 60 + m;
  const parseHM = (s) => { const [h, m] = s.split(':').map(Number); return nightMin(h, m); };
  const nightSec = (d) => nightMin(d.getUTCHours(), d.getUTCMinutes()) * 60 + d.getUTCSeconds() + d.getUTCMilliseconds() / 1000;
  const pad2 = (n) => String(n).padStart(2, '0');

  // ================================================================ demo timeline (same code, simulated night)
  const DEMO = (window.INFOSCREEN_DEMO || params.has('demo')) ? CFG.demo : null;
  let demoTab = null, demoTotal = 0, demoBase = 0, demoStart = performance.now(), demoPrev = 0, demoSpeed = 1;
  if (DEMO) {
    const w0 = new Date(Date.now() + tzOffset);
    demoBase = Date.UTC(w0.getUTCFullYear(), w0.getUTCMonth(), w0.getUTCDate());
    // The night is played at a base speed per segment, but eases down to ~real time around every mode switch
    // (knots: [seconds from the switch, speed]; null = base speed). The speed curve is integrated once into a lookup table.
    const segs = DEMO.segments.map((g) => ({ b: parseHM(g.to) * 60, v: g.speed }));
    const S0 = parseHM(DEMO.segments[0].from) * 60, S1 = segs[segs.length - 1].b;
    const BIG = 1e5;
    const PRESETS = {
      switch: [[-480, BIG], [-70, 4], [-45, 2.5], [45, 2.5], [70, 4], [480, BIG]],
      zero: [[-480, BIG], [-50, 6], [-22, 2], [-9, 1.2], [8, 1.2], [16, 15], [60, 15], [480, BIG]],
      live: [[-480, BIG], [-30, 12], [-6, 12], [0, 2.5], [45, 2.5], [70, 4], [480, BIG]]
    };
    const evs = (DEMO.slow || []).map((e) => ({ t: parseHM(e.at) * 60, k: e.knots || PRESETS[e.preset] || PRESETS.switch }));
    const smooth = (u) => u * u * (3 - 2 * u);
    const evSpeed = (e, s) => {
      const x = s - e.t, k = e.k;
      if (x <= k[0][0] || x >= k[k.length - 1][0]) return Infinity;
      for (let i = 1; i < k.length; i++) if (x <= k[i][0]) { const u = smooth((x - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); return Math.exp(Math.log(k[i - 1][1]) + (Math.log(k[i][1]) - Math.log(k[i - 1][1])) * u); }
      return Infinity;
    };
    const DT = 0.05, sArr = [S0], vArr = [];
    let s = S0;
    while (s < S1 && sArr.length < 60000) {
      let v = segs.find((g) => s < g.b) ? segs.find((g) => s < g.b).v : segs[segs.length - 1].v;
      for (const e of evs) v = Math.min(v, evSpeed(e, s));
      vArr.push(v); s += v * DT; sArr.push(s);
    }
    demoTab = { DT, s: sArr, v: vArr };
    demoTotal = (sArr.length - 1) * DT;
    // ?from=20:40 starts the demo at that simulated time (handy for checking one moment of the night)
    if (params.get('from')) { const target = parseHM(params.get('from')) * 60, ix = sArr.findIndex((x) => x >= target); if (ix > 0) demoStart -= ix * DT * 1000; }
  }
  function demoWall() {
    const T = demoTab, t = ((performance.now() - demoStart) / 1000) % demoTotal;
    if (t < demoPrev) onDemoLoop();
    demoPrev = t;
    const i = Math.min(T.v.length - 1, Math.floor(t / T.DT)), f = t / T.DT - i;
    demoSpeed = T.v[i];
    return demoBase + (T.s[i] + (T.s[i + 1] - T.s[i]) * f) * 1000;
  }
  function onDemoLoop() {
    document.body.classList.remove('ready');
    setTimeout(() => document.body.classList.add('ready'), 900);
  }

  // ================================================================ static text
  $('kicker').textContent = CFG.kicker;
  $('title').textContent = CFG.title;
  $('subtitle').textContent = CFG.subtitle;
  $('stopName').textContent = DEP.stop;
  $('disclaimer').textContent = DEP.disclaimer;
  if (sim && !DEMO) { const b = $('simBadge'); b.hidden = false; b.textContent = 'Simulated time'; }
  $('busIcon').appendChild(PIX.element('bus', 4));
  $('holly').appendChild(PIX.element('holly', 4));
  $('emptyArt').prepend(window.Extras.asEl(window.ART.get('busBig').canvas, 4));
  $('emptyTitle').textContent = CFG.goodNight.title;
  $('emptyText').textContent = CFG.goodNight.text;
  $('emptyHint').textContent = CFG.goodNight.hint || '';

  // ================================================================ layout / scaling
  const stage = $('stage'), sky = $('sky');
  const scene = new window.Scene(sky);
  let geo = null, burn = 0;
  const BURN = [[0, 0], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  function layout() {
    const dpr = window.devicePixelRatio || 1;
    const vw = window.innerWidth, vh = window.innerHeight;
    let s = Math.min(vw / STAGE_W, vh / STAGE_H);
    const snapped = Math.floor(s * ART * dpr) / (ART * dpr); // keep art pixels whole device pixels
    if (snapped > 0 && snapped >= s * 0.9) s = snapped;
    const P = ART * s * dpr, Pc = Math.max(1, Math.round(P));
    const offX = Math.round(((vw - STAGE_W * s) / 2) * dpr / Pc) * Pc / dpr;
    const offY = Math.round(((vh - STAGE_H * s) / 2) * dpr / Pc) * Pc / dpr;
    const cw = Math.ceil(vw * dpr / Pc), ch = Math.ceil(vh * dpr / Pc);
    sky.style.width = (cw * Pc / dpr) + 'px'; sky.style.height = (ch * Pc / dpr) + 'px';
    geo = { s, offX, offY, dpr, Pc };
    scene.resize({ W: cw, H: ch, x0: offX * dpr / Pc, y0: offY * dpr / Pc, k: P / Pc });
    applyStageTransform();
  }
  function applyStageTransform() {
    const b = BURN[burn % BURN.length];
    stage.style.transform = 'translate(' + (geo.offX + b[0] * ART * geo.s) + 'px,' + (geo.offY + b[1] * ART * geo.s) + 'px) scale(' + geo.s + ')';
  }
  window.addEventListener('resize', layout);

  // ================================================================ big pixel clock
  const clk = $('clock'); let cx = clk.getContext('2d');
  const C = 5;                        // art px per digit cell
  const DW = 6 * C, DH = 10 * C;      // 30 x 50
  const GAP = 5, COLON = C, CGAP = 6, SC = 2, SW = 6 * SC, SH = 10 * SC;
  const MAIN_W = DW * 4 + GAP * 2 + CGAP * 2 + COLON;
  const CLK_W = MAIN_W + 6 + SW * 2 + 3, CLK_H = DH + 4;
  clk.width = CLK_W; clk.height = CLK_H;
  clk.style.width = CLK_W * ART + 'px'; clk.style.height = CLK_H * ART + 'px';

  function glyphMask(rows, c) {
    const gw = rows[0].length, gh = rows.length, W = gw * c, H = gh * c;
    const m = new Uint8Array(W * H);
    const on = (i, j) => i >= 0 && j >= 0 && i < gw && j < gh && rows[j][i] === '#';
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      if (!on(i, j)) continue;
      for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) m[(j * c + y) * W + i * c + x] = 1;
    }
    if (c >= 4) {
      const cut = Math.floor(c / 2);
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
        if (on(i, j)) {
          // round outer corners
          const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
          for (const [dx, dy] of corners) {
            if (on(i + dx, j) || on(i, j + dy) || on(i + dx, j + dy)) continue;
            for (let a = 0; a < cut; a++) for (let b = 0; b < cut - a; b++) {
              const x = dx < 0 ? i * c + a : i * c + c - 1 - a, y = dy < 0 ? j * c + b : j * c + c - 1 - b;
              m[y * W + x] = 0;
            }
          }
        } else {
          // bridge diagonal-only neighbours so strokes stay solid
          const pairs = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
          for (const [dx, dy] of pairs) {
            if (!(on(i + dx, j) && on(i, j + dy))) continue;
            for (let a = 0; a < cut + 1; a++) for (let b = 0; b < cut + 1 - a; b++) {
              const x = dx < 0 ? i * c + a : i * c + c - 1 - a, y = dy < 0 ? j * c + b : j * c + c - 1 - b;
              m[y * W + x] = 1;
            }
          }
        }
      }
    }
    return { m, W, H };
  }
  const MASKS = {}, SMASKS = {};
  for (const d in PIX.DIGITS) { MASKS[d] = glyphMask(PIX.DIGITS[d], C); SMASKS[d] = glyphMask(PIX.DIGITS[d], SC); }

  function paintMask(g, ox, oy, face, extrude, hi) {
    const { m, W, H } = g;
    for (const [dy, col] of extrude) {
      cx.fillStyle = col;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) cx.fillRect(ox + x, oy + y + dy, 1, 1);
    }
    for (let y = 0; y < H; y++) {
      cx.fillStyle = face[Math.min(face.length - 1, Math.floor(y / H * face.length))];
      let run = -1;
      for (let x = 0; x <= W; x++) {
        const v = x < W && m[y * W + x];
        if (v && run < 0) run = x;
        if (!v && run >= 0) { cx.fillRect(ox + run, oy + y, x - run, 1); run = -1; }
      }
    }
    if (hi) {
      cx.fillStyle = hi;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x] && (y === 0 || !m[(y - 1) * W + x])) cx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
  // render a mask (with extrusion) once into an offscreen canvas, then blit
  const glyphCache = new Map();
  function cachedGlyph(key, g, face, extrude, hi) {
    let c = glyphCache.get(key);
    if (c) return c;
    c = document.createElement('canvas'); c.width = g.W; c.height = g.H + 4;
    const real = cx; cx = c.getContext('2d');
    paintMask(g, 0, 0, face, extrude, hi);
    cx = real;
    glyphCache.set(key, c);
    return c;
  }
  window.PIXTEXT = { glyphMask, paintMask: (ctx, g, ox, oy, f, e, h) => { const real = cx; cx = ctx; paintMask(g, ox, oy, f, e, h); cx = real; } };
  const FACE = ['#fffaf0', '#fff1cf', '#ffe2a2', '#ffd27a', '#ffc85a'];
  const EXTR = [[3, '#2a1a3a'], [2, '#8e4a2a'], [1, '#c4752e']];
  let lastClockKey = '';
  function drawClock(d) {
    const h = d.getUTCHours(), m = d.getUTCMinutes(), s = d.getUTCSeconds(), half = d.getUTCMilliseconds() < 500;
    const key = h + ':' + m + ':' + s + ':' + half;
    if (key === lastClockKey) return;
    lastClockKey = key;
    cx.clearRect(0, 0, CLK_W, CLK_H);
    const hh = pad2(h), mm = pad2(m), ss = pad2(s);
    let x = 0;
    const big = (ch) => cachedGlyph('b' + ch, MASKS[ch], FACE, EXTR, '#ffffff');
    cx.drawImage(big(hh[0]), x, 0); x += DW + GAP;
    cx.drawImage(big(hh[1]), x, 0); x += DW + CGAP;
    // colon: two cells, gently pulsing with the seconds
    const colonFace = half ? FACE : ['#7a5a3a'];
    const colonExtr = half ? EXTR : [[3, '#1a1230'], [2, '#3a2a2a'], [1, '#4a3424']];
    const dot = { m: new Uint8Array(C * C).fill(1), W: C, H: C };
    const dc = cachedGlyph('dot' + half, dot, colonFace, colonExtr, half ? '#ffffff' : null);
    cx.drawImage(dc, x, 3 * C); cx.drawImage(dc, x, 6 * C);
    x += COLON + CGAP;
    cx.drawImage(big(mm[0]), x, 0); x += DW + GAP;
    cx.drawImage(big(mm[1]), x, 0); x += DW + 6;
    // small seconds
    const SF = ['#8299d4', '#6a80bd'], SE = [[1, '#1f2b5e']];
    const sm = (ch) => cachedGlyph('s' + ch, SMASKS[ch], SF, SE, null);
    cx.drawImage(sm(ss[0]), x, DH - SH); cx.drawImage(sm(ss[1]), x + SW + 3, DH - SH);
  }

  const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MO = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  let lastDate = '';
  function drawDate(d) {
    const s = WD[d.getUTCDay()] + '|' + d.getUTCDate() + ' ' + MO[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
    if (s === lastDate) return;
    lastDate = s;
    const [wd, rest] = s.split('|');
    const el = $('date'); el.textContent = '';
    const b = document.createElement('b'); b.textContent = wd + ', ';
    el.append(b, rest);
  }

  // ================================================================ departures
  const colorOf = (line) => {
    const c = DEP.colors;
    if (c[line]) return c[line];
    if (/^RE|^RB/.test(line)) return c.RE;
    if (/^S/.test(line)) return c.S;
    if (/^U/.test(line)) return c.U;
    return c.bus;
  };
  const typeOf = (line) => /^S\d/.test(line) ? 's' : /^U\d/.test(line) ? 'u' : /^R/.test(line) ? 'r' : 'b';
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (f > 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  function badge(line, op, small) {
    const el = document.createElement('span');
    const c = colorOf(line);
    el.className = 'badge ' + typeOf(line) + (small ? ' sm' : '');
    el.style.setProperty('--c', c); el.style.setProperty('--hi', shade(c, 0.22)); el.style.setProperty('--lo', shade(c, -0.35));
    if (op && !small) { const o = document.createElement('span'); o.className = 'op'; o.textContent = op; el.append(o); }
    el.append(line);
    return el;
  }
  function splitModes(name) {
    const modes = []; const clean = name.replace(/\s*\((U|S|R)\)/g, (_, m) => { modes.push(m); return ''; }).trim();
    return { name: clean, modes };
  }
  function modeIcons(modes) {
    const w = document.createElement('span'); w.className = 'modes';
    for (const m of modes) { const i = document.createElement('i'); i.className = 'mode ' + m.toLowerCase(); i.style.setProperty('--c', DEP.colors[m]); i.textContent = m; w.append(i); }
    return w;
  }
  function connItem(c, viaStop) {
    const el = document.createElement('span'); el.className = 'c-item';
    el.append(badge(c.line, c.op, true));
    const t = document.createElement('span'); t.className = 'ct'; t.textContent = c.time; el.append(t);
    el.append(' ' + c.to);
    if (viaStop) { const v = document.createElement('span'); v.className = 'cv'; v.textContent = 'from ' + splitModes(viaStop).name; el.append(v); }
    return el;
  }

  const deps = DEP.list.map((d, i) => Object.assign({}, d, { id: i, min: parseHM(d.time) })).sort((a, b) => a.min - b.min);
  const rowsEl = $('rows'), panel = $('departures');
  const rowEls = new Map();   // id -> element
  let rowH = 100, maxRows = 6;
  const lastCall = document.createElement('div'); lastCall.className = 'lastcall'; lastCall.style.opacity = '0';
  rowsEl.append(lastCall);

  function buildRow(d) {
    const el = document.createElement('div'); el.className = 'row enter';
    const t = document.createElement('div'); t.className = 'r-time'; t.textContent = d.time;
    const b = document.createElement('div'); b.className = 'r-badge'; b.append(badge(d.line));
    const main = document.createElement('div'); main.className = 'r-main';
    const dest = document.createElement('div'); dest.className = 'r-dest';
    const to = splitModes(d.to);
    dest.append(to.name); if (to.modes.length) dest.append(modeIcons(to.modes));
    const conn = document.createElement('div'); conn.className = 'r-conn';
    // chronological: the intermediate (via) connection comes first
    if (d.via) conn.append(connItem(d.via, d.via.stop));
    if (d.conn) conn.append(connItem(d.conn));
    main.append(dest);
    const inn = document.createElement('div'); inn.className = 'r-in';
    el.append(t, b, main, inn, conn);
    el._fit = [dest, conn];
    el._in = inn; el._last = '';
    return el;
  }
  function countdown(el, secs) {
    const mins = Math.floor(secs / 60);
    let key, html;
    if (mins < 1) { key = 'now'; html = 'now'; }
    else if (mins < 60) { key = 'm' + mins; html = '<span class="pre">in</span>' + mins + '<small>min</small>'; }
    else { const h = Math.floor(mins / 60), m = mins % 60; key = 'h' + h + ':' + m; html = '<span class="pre">in</span>' + h + ':' + pad2(m) + '<small>h</small>'; }
    if (key === el._last) return;
    el._last = key;
    el._in.innerHTML = html;
    el._in.classList.toggle('now', key === 'now');
  }

  // shrink a line's font until it fits its box (keeps edited timetables from overflowing)
  function fitText(els) {
    for (const e of els) {
      let fs = parseFloat(getComputedStyle(e).fontSize), guard = 0;
      while (e.scrollWidth > e.clientWidth + 1 && fs > 18 && guard++ < 30) { fs -= 1; e.style.fontSize = fs + 'px'; }
    }
  }

  let emptyShown = null, noteShown = null;
  function updateDepartures(d) {
    const now = nightSec(d);
    const takeover = document.body.classList.contains('takeover');
    const all = deps.filter((x) => x.min * 60 + 60 > now);
    // early-evening hint (never in the slim strip)
    const showNote = !takeover && all.length > 0 && now < parseHM(CFG.earlyHintUntil) * 60 && all[0].id === deps[0].id;
    maxRows = takeover ? 2 : showNote ? 5 : 6;
    const upcoming = all.slice(0, maxRows);
    if (showNote !== noteShown) {
      noteShown = showNote;
      const n = $('depNote');
      n.hidden = !showNote;
      n.textContent = 'Listed from ' + deps[0].time + ' · earlier buses: see MVV app';
      panel.classList.toggle('has-note', showNote);
      return; // let layout settle; rows are placed on the next tick
    }

    const isEmpty = upcoming.length === 0;
    if (isEmpty !== emptyShown) { emptyShown = isEmpty; $('empty').hidden = !isEmpty; rowsEl.hidden = isEmpty; document.querySelector('.dep-cols').style.visibility = isEmpty ? 'hidden' : ''; }
    if (isEmpty) window.Extras.fill($('emptyCards'), d, { banner: true });

    const want = new Set(upcoming.map((x) => x.id));
    // leaving rows
    for (const [id, el] of rowEls) {
      if (!want.has(id) && !el._leaving) {
        el._leaving = true;
        el.classList.add('leaving');
        el.style.transform = 'translate(-96px,' + el._y + 'px)';
        setTimeout(() => { el.remove(); rowEls.delete(id); }, 1000);
      }
    }
    upcoming.forEach((dep, idx) => {
      let el = rowEls.get(dep.id);
      const y = idx * rowH;
      if (!el) {
        el = buildRow(dep);
        el.style.transform = 'translate(0,' + (y + 48) + 'px)';
        rowsEl.append(el);
        rowEls.set(dep.id, el);
        fitText(el._fit);
        el.getBoundingClientRect(); // commit start position
        el.classList.remove('enter');
      }
      if (el._y !== y) { el._y = y; el.style.transform = 'translate(0,' + y + 'px)'; }
      el.classList.toggle('next', idx === 0);
      el.classList.toggle('first', idx === 0);
      countdown(el, dep.min * 60 - now);
    });
    // after the final departures: a calm closing line in the free space
    const isLast = !takeover && upcoming.length > 0 && upcoming[upcoming.length - 1].id === deps[deps.length - 1].id && upcoming.length < maxRows;
    if (isLast) {
      const key = 'lc' + deps[deps.length - 1].time;
      if (lastCall._key !== key) {
        lastCall._key = key;
        lastCall.innerHTML = '';
        const line = document.createElement('div'); line.className = 'lc-line';
        const t = document.createElement('span'); t.append('Last departure tonight: '); const b = document.createElement('b'); b.textContent = deps[deps.length - 1].time; t.append(b);
        line.append(PIX.element('bus', 4), t);
        const h = document.createElement('div'); h.className = 'lc-hint'; h.textContent = CFG.goodNight.hint || '';
        const box = document.createElement('div'); box.className = 'lc-box';
        lastCall.append(line);
        if (CFG.goodNight.hint) lastCall.append(h);
        lastCall.append(box);
        lastCall._box = box; lastCall._line = line;
      }
      const free = rowsEl.clientHeight - upcoming.length * rowH;
      lastCall.style.height = free + 'px';
      const tier = free >= 330 ? 'A' : free >= 175 ? 'B' : 'C';
      if (lastCall.dataset.tier !== tier) lastCall.dataset.tier = tier;
      lastCall._line.firstChild.style.display = free >= 140 ? '' : 'none';
      if (tier !== 'C') window.Extras.fill(lastCall._box, d, { banner: true });
      lastCall.style.transform = 'translateY(' + (upcoming.length * rowH) + 'px)';
      lastCall.style.opacity = '1';
    } else lastCall.style.opacity = '0';
    // the footer walk / U-Bahn lines are redundant while the big cards already show them
    document.body.classList.toggle('big-x', (isEmpty && !takeover) || (isLast && lastCall.dataset.tier === 'A'));
  }

  // ================================================================ info slides
  const slidesEl = $('infoSlides'), dotsEl = $('infoDots');
  let slideIdx = (parseInt(params.get('slide'), 10) || 0) - 1, slideStart = -1e9, factIdx = 0, currentSlide = null;
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function kicker(text, sprite, scale) { const k = el('div', 's-kicker'); if (sprite) k.append(PIX.element(sprite, scale || 4)); k.append(text); return k; }
  // ---- party menu: one slide per page of CFG.menu (icon + name + price rows), see config.js
  function menuPages() { const M = CFG.menu; return M && M.pages && M.pages.length ? M : null; }
  // text with the euro sign drawn as a pixel sprite (kind 'price' or 'note')
  function euroText(node, text, kind) {
    text.split('€').forEach((part, i) => {
      if (i > 0) { const c = PIX.element(kind === 'note' ? 'euro7' : kind === 'dark' ? 'euro6d' : 'euro6', kind === 'big' ? 7 : (kind === 'price' || kind === 'dark') ? 4 : 2, 'euro'); node.append(c); }
      if (part) node.append(document.createTextNode(part));
    });
    return node;
  }
  function menuSlide(n) {
    const M = menuPages(); if (!M) return null;
    const page = n === 'notes' ? M.notes : M.pages[n];
    if (!page) return null;
    const s = el('div', 'slide menu' + (page.cols === 2 ? ' menu2' : '') + (n === 'notes' ? ' menu-notes' : ''));
    s.dataset.k = 'menu'; s.dataset.dwell = String(M.dwellFactor || 1.3);
    const g = el('div', 'menu-list');
    for (const it of page.items) {
      const row = el('div', 'm-row');
      const ic = el('div', 'm-ic'); if (PIX.SPRITES[it.icon]) ic.append(PIX.element(it.icon, 4));
      if (it.steam) { ic.classList.add('steam'); ic.append(el('i', 's1'), el('i', 's2')); }
      const tx = el('div', 'm-tx'); tx.append(el('div', 'm-name', it.name));
      if (it.note) tx.append(euroText(el('div', 'm-note'), it.note, 'note'));
      row.append(ic, tx);
      if (it.price && hhApplied && it.hh && it.hh !== it.price) {
        row.classList.add('hh-deal');
        const pr = el('div', 'm-price hh-price');
        pr.append(euroText(el('span', 'm-old'), it.price, 'note'), euroText(el('span', 'm-new'), it.hh, 'price'));
        row.append(pr);
      } else if (it.price) row.append(euroText(el('div', 'm-price'), it.price, 'price'));
      g.append(row);
    }
    s.append(kicker(page.title, 'star5'), g);
    return s;
  }
  const SLIDES = [
    function greeting(d) {
      const s = el('div', 'slide');
      s.append(kicker('FSLRG wishes', 'star5'), el('div', 's-title', CFG.greeting.title), el('div', 's-text', CFG.greeting.text));
      return s;
    },
    function christmas(d) {
      const s = el('div', 'slide');
      const y = d.getUTCFullYear(), today = Date.UTC(y, d.getUTCMonth(), d.getUTCDate());
      let eve = Date.UTC(y, 11, 24);
      const days = Math.round((eve - today) / 86400000);
      const t = el('div', 's-title');
      if (days > 1) { const n = el('span', 'big-num', String(days)); t.append(n, ' days to go'); }
      else if (days === 1) t.textContent = 'Christmas Eve is tomorrow';
      else if (days === 0) t.textContent = 'It is Christmas Eve!';
      else if (days >= -2) t.textContent = 'Merry Christmas!';
      else t.textContent = 'Happy ' + (d.getUTCMonth() === 11 ? y + 1 : y) + '!';
      s.append(kicker('Countdown', 'bauble'), t, el('div', 's-text', days > 1 ? 'until Christmas Eve. Santa is already in orbit.' : 'Mission Christmas: all systems go.'));
      return s;
    },
    function program(d) {
      if (!CFG.program || !CFG.program.length) return null;
      const s = el('div', 'slide');
      const now = nightSec(d) / 60;
      const items = CFG.program.map((p) => Object.assign({ m: parseHM(p.time) }, p)).sort((a, b) => a.m - b.m);
      let cur = -1; items.forEach((p, i) => { if (p.m <= now) cur = i; });
      const start = Math.max(0, Math.min(cur, items.length - 4));
      const g = el('div', 'prog');
      items.slice(start, start + 4).forEach((p, j) => {
        const i = start + j, st = i < cur ? 'past' : i === cur ? 'now' : '';
        g.append(el('span', 't ' + st, p.time), el('span', st, p.title));
      });
      s.append(kicker('Tonight', 'star5'), g);
      return s;
    },
    function menuFood(d) { return menuSlide(0); },
    function menuDrinks(d) { return menuSlide(1); },
    function menuWarm(d) { return menuSlide(2); },
    function menuNotes(d) { return menuSlide('notes'); },
    function fact(d) {
      const f = CFG.facts[factIdx++ % CFG.facts.length];
      const s = el('div', 'slide');
      s.append(kicker('Space Christmas', 'sparkle'), el('div', 's-title', f.title), el('div', 's-text', f.text));
      return s;
    },
    function about(d) {
      const s = el('div', 'slide');
      s.append(kicker('About us', 'holly'), el('div', 's-title', CFG.about.title), el('div', 's-text', CFG.about.text), el('div', 's-small', CFG.about.socials));
      return s;
    }
  ];
  function djSlide() {
    const s = el('div', 'slide dj'); s.dataset.k = 'dj';
    const RM = CFG.rooms || {};
    s.append(kicker('DJ / Karaoke', 'disco', 4), el('div', 's-title', 'Party time!'), el('div', 's-text', RM.party ? 'Dance floor in ' + RM.party + (RM.karaoke ? ' · Karaoke in ' + RM.karaoke : '') : 'The dance floor is open. Enjoy the music!'));
    return s;
  }
  // Happy Hour: big gold slide (mission patch + "All drinks €1"), then the drink menus with the deal prices
  function hhSlide(d) {
    const H = CFG.happyHour || {};
    const s = el('div', 'slide hh-slide'); s.dataset.k = 'hh'; s.dataset.dwell = '1.2';
    const body = el('div', 'hh-body');
    const patch = el('div', 'hh-patch'); patch.append(PIX.element('hhpatch', 4));
    for (let i = 0; i < 3; i++) { const tw = el('i', 'hh-tw t' + i); tw.append(PIX.element('sparkle', 4)); patch.append(tw); }
    const tx = el('div', 'hh-tx');
    tx.append(el('div', 's-title hh-title', H.title || 'All drinks'), euroText(el('div', 'hh-big'), H.price || '€1', 'big'));
    const u = hhUntil(d);
    tx.append(el('div', 's-small hh-small', (H.text || 'Bar cleared for launch') + (u ? ' · until ' + u : '')));
    body.append(patch, tx);
    s.append(kicker('Happy hour', 'star5'), body);
    return s;
  }
  let forceSlide = null, hhStep = -1;
  function hhSeq() { const seq = ['hh', 1, 2, 'hh', 0, 'notes']; if (slideDJ) seq.splice(3, 0, 'dj'); return seq; }
  let slideDJ = false, djStep = -1;
  const menuPageCount = () => { const M = menuPages(); return M ? M.pages.length + (M.notes && M.notes.items && M.notes.items.length ? 1 : 0) : 0; };
  function showSlide(s, tnow) {
    const old = currentSlide;
    slidesEl.append(s); s.getBoundingClientRect(); s.classList.add('on');
    if (old) { old.classList.remove('on'); setTimeout(() => old.remove(), 900); }
    currentSlide = s; slideStart = tnow; dotsEl.textContent = '';
    document.body.dataset.slide = s.dataset.k || '';
  }
  function nextSlide(d, tnow) {
    if (hhApplied) {
      const seq = hhSeq();
      if (forceSlide === 'hh') hhStep = -1;
      forceSlide = null;
      hhStep = (hhStep + 1) % seq.length;
      const k = seq[hhStep];
      let s = null;
      try { s = k === 'hh' ? hhSlide(d) : k === 'dj' ? djSlide() : menuSlide(k); } catch (e) { console.error(e); }
      showSlide(s || djSlide(), tnow);
      for (let i = 0; i < seq.length; i++) { const dot = document.createElement('i'); if (i === hhStep) dot.className = 'on'; dotsEl.append(dot); }
      return;
    }
    forceSlide = null;
    if (slideDJ) {
      // DJ / Party screen: the party slide, then the menu pages, round and round
      const n = menuPageCount();
      if (!(currentSlide && (currentSlide.dataset.k === 'dj' || currentSlide.dataset.k === 'menu'))) djStep = -1;   // just arrived
      djStep = (djStep + 1) % (n + 1);
      const s = djStep === 0 ? djSlide() : menuSlide(djStep - 1 < (menuPages() ? menuPages().pages.length : 0) ? djStep - 1 : 'notes');
      showSlide(s || djSlide(), tnow);
      const dots = n + 1;
      for (let i = 0; i < dots; i++) { const dot = document.createElement('i'); if (i === djStep) dot.className = 'on'; dotsEl.append(dot); }
      return;
    }
    for (let tries = 0; tries < SLIDES.length; tries++) {
      slideIdx = (slideIdx + 1) % SLIDES.length;
      const s = SLIDES[slideIdx](d);
      if (!s) continue;
      showSlide(s, tnow);
      for (let i = 0; i < SLIDES.length; i++) {
        if (i === 2 && !(CFG.program && CFG.program.length)) continue;
        if (i >= 3 && i <= 6 && i - 3 >= menuPageCount()) continue;
        const dot = document.createElement('i'); if (i === slideIdx) dot.className = 'on'; dotsEl.append(dot);
      }
      return;
    }
  }

  // ================================================================ show modes (remote control / demo schedule)
  const MODES = ['normal', 'countdown', 'awards', 'mdtfcount', 'mdtf', 'dj'];
  let modeSrc = 'auto';   // always the automatic schedule; ?mode=... previews one screen (testing only, no remote override any more)
  const AW = CFG.awards || { time: '19:45', minutes: 20 };
  const MD0 = CFG.mdtf || { time: '21:00', minutes: 120 };
  // Automatic schedule, built from the event times: each countdown starts countdownStartMinutes BEFORE its event.
  const hm = (mins) => { mins = ((mins % 1440) + 1440) % 1440; return pad2(Math.floor(mins / 60)) + ':' + pad2(mins % 60); };
  const AUTO = (() => {
    const lead = CFG.countdownStartMinutes == null ? 15 : CFG.countdownStartMinutes;
    const awS = parseHM(AW.time), awE = awS + (AW.minutes == null ? 30 : AW.minutes);
    const mdS = parseHM(MD0.time), mdE = mdS + (MD0.minutes == null ? 90 : MD0.minutes);
    const djEnd = parseHM(CFG.djUntil || '23:55');
    return [
      { from: hm(awS - lead), to: hm(awE), mode: 'countdown' },   // Teaching Award countdown -> live
      { from: hm(awE), to: hm(mdS - lead), mode: 'dj' },          // karaoke / party
      { from: hm(mdS - lead), to: hm(mdE), mode: 'mdtfcount' },   // MDTF countdown -> on stage
      { from: hm(mdE), to: hm(djEnd), mode: 'dj' }                // after MDTF ends: DJ / party
    ];
  })();
  // Party date: the automatic schedule only runs on that party night (12:00 that day .. 11:59 next day). Empty = every day.
  function isPartyNight(d) {
    const pd = CFG.partyDate;
    if (!pd) return true;
    const e = new Date(d.getTime());
    if (e.getUTCHours() < 12) e.setUTCDate(e.getUTCDate() - 1);
    const iso = e.getUTCFullYear() + '-' + pad2(e.getUTCMonth() + 1) + '-' + pad2(e.getUTCDate());
    return iso === pd;
  }
  function scheduleMode(now) {
    const m = now / 60;
    for (const s of AUTO) if (m >= parseHM(s.from) && m < parseHM(s.to)) return s.mode;
    return 'normal';
  }
  const MD = CFG.mdtf || { time: '21:00', minutes: 120 };
  const AFTER = { countdown: 3.4, mdtfcount: 4.8 };     // seconds after T-0 for the liftoff / takeoff animation
  // The countdown reaches T-0 'leadMinutes' (default 2) BEFORE the start time so people can walk to the room:
  // T-0 -> liftoff / takeoff -> "Head to HSxx now" until the start time -> live screen.
  const leadSec = (cfg) => (cfg.leadMinutes == null ? 2 : cfg.leadMinutes) * 60;
  function effectiveMode(now, d) {
    let m = (DEMO || modeSrc === 'auto') ? (d && !DEMO && !isPartyNight(d) ? 'normal' : scheduleMode(now)) : modeSrc, remaining = null, go = false, untilStart = 0;
    if (m === 'countdown' || m === 'mdtfcount') {
      const cfg = m === 'countdown' ? AW : MD, start = parseHM(cfg.time) * 60, t0 = start - leadSec(cfg);
      remaining = t0 - now; untilStart = start - now;
      if (now >= start) { remaining = null; m = (now - start) < cfg.minutes * 60 ? (m === 'countdown' ? 'awards' : 'mdtf') : 'normal'; }
      else if (remaining < -AFTER[m]) go = true;
    }
    return { m, remaining, go, untilStart };
  }
  if (!DEMO) { const pm = params.get('mode'); if (MODES.includes(pm)) modeSrc = pm; }

  // Happy Hour banner (takes the place of the date line while Happy Hour is on)
  (function buildBanner() {
    const b = $('hhBanner'); if (!b) return;
    const H = CFG.happyHour || {};
    const p = el('div', 'hhb-patch'); p.append(PIX.element('hhpatch', 2));
    const t = el('div', 'hhb-text');
    t.append(el('span', 'hhb-k', 'Happy hour'), euroText(el('span', 'hhb-v'), (H.title || 'All drinks') + ' ' + (H.price || '€1'), 'dark'), el('span', 'hhb-u'));
    t.lastChild.id = 'hhUntil';
    const s1 = el('div', 'hhb-star'); s1.append(PIX.element('star5', 4));
    const s2 = el('div', 'hhb-star'); s2.append(PIX.element('star5', 4));
    b.append(p, t, s1, s2);
  })();

  // ================================================================ Happy Hour (switched on/off from the control page)
  // State comes over the signed ntfy channel (js/channel.js). It is kept in localStorage so a reload shows it at once,
  // and it switches itself off after the auto-off time carried in the message (default 3 h) even if nobody presses "End".
  const HHC = CFG.happyHour || {};
  const HH_LS = 'fslrg-xmas-hh';
  const hh = { on: false, until: 0, at: 0 };
  try { const v = JSON.parse(localStorage.getItem(HH_LS) || 'null'); if (v && v.until) Object.assign(hh, v); } catch (e) { /* ignore */ }
  const screenId = (() => { try { let v = localStorage.getItem('fslrg-xmas-screen'); if (!v) { v = Math.random().toString(36).slice(2, 10); localStorage.setItem('fslrg-xmas-screen', v); } return v; } catch (e) { return 'tv'; } })();
  let hhApplied = null, chTV = null, chSynced = false, ackWanted = false;
  function hhActive(d) {
    if (params.get('hh') === '1') return true;
    if (params.get('hh') === '0') return false;
    if (DEMO) { const H = DEMO.happyHour; if (!H || !d) return false; const n = nightSec(d) / 60; return n >= parseHM(H.from) && n < parseHM(H.to); }
    return hh.on && netNow() < hh.until;
  }
  function hhUntil(d) {   // Berlin wall-clock "HH:MM" when Happy Hour ends (auto-off), or '' in preview/demo
    if (DEMO) return DEMO.happyHour ? DEMO.happyHour.to : '';
    if (!hh.on || params.get('hh') === '1') return '';
    const w = new Date(hh.until + tzOffset); return pad2(w.getUTCHours()) + ':' + pad2(w.getUTCMinutes());
  }
  if (!DEMO) {
    const ch = window.Channel ? window.Channel.loadTV() : null;
    if (ch && ch.s) {
      chTV = ch;
      try {
        window.Channel.watch(ch.k, ch.s, {
          onHH(msg) {
            const max = (HHC.maxMinutes || 180) * 60000;
            hh.on = msg.v === 1; hh.at = msg.time; hh.until = msg.v === 1 ? msg.time + Math.min(max, (msg.d || 180) * 60000) : msg.time;
            try { localStorage.setItem(HH_LS, JSON.stringify(hh)); } catch (e) { /* ignore */ }
            ackWanted = true;
          },
          onStatus(ok) { if (ok && !chSynced) { chSynced = true; ackWanted = true; } }
        });
      } catch (e) { console.error(e); }
    }
  }
  function sendAck(on) {
    if (!chTV || !chSynced) return;
    ackWanted = false;
    window.Channel.publishAck(chTV.k, chTV.s, on, screenId).catch(() => { ackWanted = true; });
  }
  function applyHH(on, d, nowT) {
    const first = hhApplied === null;
    hhApplied = on;
    document.body.classList.toggle('hh', on);
    scene.hh = on;
    if (window.Modes && window.Modes.setHH) window.Modes.setHH(on);
    const hb = $('hhUntil'); if (hb) { const u = hhUntil(d); hb.textContent = u ? 'until ' + u : ''; }
    if (!first) {
      // jump straight to the Happy Hour slide when it starts; refresh the menu prices when it ends
      if (on) { forceSlide = 'hh'; slideStart = -1e9; }
      else if (currentSlide && (currentSlide.dataset.k === 'menu' || currentSlide.dataset.k === 'hh')) slideStart = -1e9;
    }
    try { console.info('[happy hour] ' + (on ? 'ON' : 'off')); } catch (e) { /* ignore */ }
  }

  const demoBadge = $('demoBadge');
  if (DEMO) demoBadge.hidden = false;
  let lastBadge = '';
  function updateDemoBadge(d) {
    const sp = demoSpeed >= 10 ? String(Math.round(demoSpeed)) : String(Math.round(demoSpeed * 10) / 10);
    const s = 'DEMO · x' + sp + ' · ' + pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes());
    if (s !== lastBadge) { lastBadge = s; demoBadge.textContent = s; }
  }

  // ================================================================ main loop
  let lastT = performance.now(), lastTick = 0;
  function tick(nowT) {
    try {
      const dt = Math.min(0.1, (nowT - lastT) / 1000); lastT = nowT;
      const d = new Date(wallNow());
      drawClock(d);
      const hon = hhActive(d);
      if (hon !== hhApplied) { applyHH(hon, d, nowT); ackWanted = true; }
      if (ackWanted && chSynced) sendAck(hon);
      const e = effectiveMode(nightSec(d), d);
      window.Modes.set(e.m);
      window.Modes.frame(dt, e.remaining, e);
      scene.mode = e.m;
      if (nowT - lastTick > 250) {
        lastTick = nowT;
        drawDate(d);
        updateDepartures(d);
        if (DEMO) updateDemoBadge(d);
        window.Extras.tick(d);
        const wantDJ = e.m === 'dj';
        if (wantDJ !== slideDJ) { slideDJ = wantDJ; slideStart = -1e9; }
        if (nowT - slideStart > (DEMO && DEMO.slideSeconds || CFG.slideSeconds || 12) * 1000 * (currentSlide && parseFloat(currentSlide.dataset.dwell) || 1)) nextSlide(d, nowT);
      }
      scene.frame(dt);
    } catch (err) { console.error(err); }
    requestAnimationFrame(tick);
  }

  // ================================================================ burn-in shift, version check
  setInterval(() => { burn++; applyStageTransform(); }, 4 * 60 * 1000);

  let knownVersion = null;
  async function checkVersion() {
    try {
      const r = await fetch('version.json?ts=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const v = (await r.json()).version;
      if (knownVersion === null) knownVersion = v;
      else if (v !== knownVersion) location.reload();
    } catch (e) { /* offline: keep running */ }
  }
  checkVersion();
  setInterval(checkVersion, (CFG.versionCheckMinutes || 3) * 60 * 1000);

  // ================================================================ snow caps on panels
  const caps = [];
  function snowCaps() {
    const R = (() => { let s = 99; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
    document.querySelectorAll('.panel').forEach((p) => {
      const w = Math.round(p.offsetWidth / ART), H = 9;
      const c = document.createElement('canvas'); c.className = 'snowcap-c';
      c.width = w; c.height = H;
      c.style.width = w * ART + 'px'; c.style.height = H * ART + 'px';
      c.style.left = p.offsetLeft + 'px'; c.style.top = (p.offsetTop - 4 * ART) + 'px';
      const x = c.getContext('2d');
      let hgt = 2, target = 2;
      for (let i = 2; i < w - 2; i++) {
        if (R() < 0.18) target = 1 + Math.floor(R() * 4);
        hgt += Math.sign(target - hgt) * (R() < 0.6 ? 1 : 0);
        const top = 4 - hgt + 1;
        x.fillStyle = '#f4f8ff'; x.fillRect(i, top, 1, 4 - top + 1);
        x.fillStyle = '#bfd2f2'; x.fillRect(i, 5, 1, 1);
        if (top > 0 && R() < 0.06) { x.fillStyle = '#ffffff'; x.fillRect(i, top - 1, 1, 1); }
        if (R() < 0.05 && i > 4 && i < w - 5) { x.fillStyle = '#9fc3ee'; const L = 1 + Math.floor(R() * 3); x.fillRect(i, 6, 1, L); }
      }
      // rounded ends
      x.clearRect(0, 0, 3, H); x.clearRect(w - 3, 0, 3, H);
      x.fillStyle = '#f4f8ff'; x.fillRect(3, 3, 1, 2); x.fillRect(w - 4, 3, 1, 2);
      stage.appendChild(c);
      caps.push({ id: p.id, c });
      if (p.id === 'hero') c.style.opacity = '0';
    });
  }
  // snow caps follow the panels when a show mode slides the departures down
  window.addEventListener('modechange', (ev) => {
    for (const k of caps) {
      if (k.id === 'departures') k.c.style.top = ((ev.detail.takeover ? 776 : 136) - 4 * ART) + 'px';
      if (k.id === 'hero') k.c.style.opacity = ev.detail.takeover ? '1' : '0';
    }
  });

  // ================================================================ start
  function start() {
    layout();
    snowCaps();
    window.Modes.init();
    window.Extras.init({ badge, sim: !!sim || !!DEMO });
    if (DEMO && DEMO.events) { scene.timing = DEMO.events.timing; scene.events.nextRocket = DEMO.events.firstRocket; scene.events.nextSleigh = DEMO.events.firstSleigh; }
    if (params.get('events') === '1') { scene.events.nextRocket = 0.5; scene.events.nextSleigh = 0.2; }
    document.body.classList.add('ready');
    requestAnimationFrame((t) => { lastT = t; tick(t); });
  }
  (document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))]) : Promise.resolve()).then(start);
})();
