/* FSLRG Xmas Infoscreen: show modes (hero takeovers + DJ equalizer).
   Hero canvas: 254 x 150 art px (1 art px = 4 stage px), sprites drawn crisp, everything integer-aligned. */
(function () {
  'use strict';
  const PIX = window.PIX, CFG = window.INFOSCREEN_CONFIG;
  const $ = (id) => document.getElementById(id);
  const W = 254, H = 150;
  const TAKEOVER = { awards: 1, mdtf: 1, countdown: 1 };
  let hero, cv, ctx, body, textEl, eq, eqx, flashEl, wrap;
  let kind = 'normal', drawKind = null, hideTimer = null, pending = null, swapAt = 0, visible = false, t = 0;
  let heroT = 0;

  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const R = rng(777);
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const hash = (n) => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; };

  // ------------------------------------------------------------ shared particles
  const parts = [];
  for (let i = 0; i < 140; i++) parts.push({ on: false });
  const CONF = ['#e8434f', '#ffc85a', '#3fbf7f', '#64a0e0', '#f4f8ff', '#ff7b84', '#fff0b8'];
  function spawnConfetti(x, y, vx, vy, g, life) {
    for (const p of parts) if (!p.on) { Object.assign(p, { on: true, x, y, vx, vy, g, age: 0, life, c: CONF[(R() * CONF.length) | 0], ph: R() * 6.28, sp: 3 + R() * 5 }); return; }
  }
  function drawConfetti(dt) {
    for (const p of parts) {
      if (!p.on) continue;
      p.age += dt; if (p.age > p.life || p.y > H + 3) { p.on = false; continue; }
      p.vy += p.g * dt; p.vx *= (1 - 0.6 * dt);
      p.x += (p.vx + Math.sin(p.age * p.sp + p.ph) * 6) * dt; p.y += p.vy * dt;
      if (p.vy > 28 && p.g > 0) p.vy = 28;
      ctx.fillStyle = p.c;
      const flip = Math.floor(p.age * p.sp * 1.3 + p.ph) % 2;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), flip ? 1 : 2, flip ? 2 : 1);
    }
  }

  // ------------------------------------------------------------ helpers
  function sprite(name, x, y, s, flip) {
    const c = PIX.get(name, flip);
    ctx.drawImage(c, Math.round(x), Math.round(y), c.width * s, c.height * s);
  }
  function stars(list, tt) {
    for (const s of list) {
      const b = 0.5 + 0.5 * Math.sin(tt * s.sp + s.ph);
      if (b < 0.3) continue;
      ctx.fillStyle = b > 0.8 ? '#f2f6ff' : b > 0.55 ? '#93a3cf' : '#4b5888';
      ctx.fillRect(s.x, s.y, 1, 1);
    }
  }
  function makeStars(n, seed) {
    const r = rng(seed), out = [];
    for (let i = 0; i < n; i++) out.push({ x: (r() * W) | 0, y: (r() * H) | 0, ph: r() * 6.28, sp: 0.5 + r() * 1.5 });
    return out;
  }
  const bg = {};

  // ------------------------------------------------------------ AWARDS
  const GOLD = [];
  function awardsInit() {
    const spr = PIX.SPRITES.trophy;
    for (let y = 0; y < spr.length; y++) for (let x = 0; x < spr[y].length; x++) if ('YyL'.includes(spr[y][x])) GOLD.push([x, y]);
    bg.aStars = makeStars(40, 5);
    bg.sparks = [];
    for (let i = 0; i < 9; i++) bg.sparks.push({ t: -R() * 3, x: 0, y: 0 });
  }
  const TX = 127, TY = 30, TS = 3;      // trophy art position / scale
  function beam(ax, ay, tx, ty, w0, w1, col, a, bottom) {
    ctx.fillStyle = col;
    for (let y = ay; y <= bottom; y++) {
      const u = (y - ay) / (ty - ay);
      const cx = ax + (tx - ax) * u, half = (w0 + (w1 - w0) * u) / 2;
      const x0 = Math.round(cx - half), x1 = Math.round(cx + half);
      ctx.globalAlpha = a; ctx.fillRect(x0, y, x1 - x0, 1);
      ctx.globalAlpha = a * 2.2; ctx.fillRect(x0, y, 1, 1); ctx.fillRect(x1 - 1, y, 1, 1);
    }
    ctx.globalAlpha = 1;
  }
  function awardsFrame(dt, tt) {
    stars(bg.aStars, tt);
    const sway = Math.sin(tt * 0.8) * 38, sway2 = Math.sin(tt * 0.8 + 2.4) * 38;
    beam(14, 0, TX + sway, 62, 4, 54, '#fff0b8', 0.07, 100);
    beam(240, 0, TX + sway2, 62, 4, 54, '#bfe3ff', 0.07, 100);
    // lamps
    for (const lx of [8, 236]) { ctx.fillStyle = '#3a4570'; ctx.fillRect(lx, 0, 12, 4); ctx.fillStyle = '#fff0b8'; ctx.fillRect(lx + 3, 3, 6, 1); }
    // floor glow under the trophy
    const fy = TY + 21 * TS + 3;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = ['#ffc85a', '#c78a2c', '#6b4a22', '#3a2d22'][i]; ctx.globalAlpha = 0.34 - i * 0.05;
      ctx.fillRect(TX - 46 + i * 8, fy + i, 92 - i * 16, 1);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#16214d'; ctx.fillRect(TX - 54, fy + 4, 108, 1);
    // trophy with gentle float
    const bob = Math.round(Math.sin(tt * 1.6) * 1);
    const sp = PIX.get('trophy');
    ctx.drawImage(sp, TX - Math.floor(sp.width * TS / 2), TY + bob, sp.width * TS, sp.height * TS);
    // glint sweeping over the gold
    const phase = (tt % 3.2) / 3.2;
    if (phase < 0.45) {
      const band = -4 + phase / 0.45 * 36;
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.85;
      const ox = TX - Math.floor(sp.width * TS / 2);
      for (const [gx, gy] of GOLD) {
        const d = gx + gy * 0.9 - band;
        if (d >= 0 && d < 2.2) ctx.fillRect(ox + gx * TS, TY + bob + gy * TS, TS, TS);
      }
      ctx.globalAlpha = 1;
    }
    // sparkles
    for (const s of bg.sparks) {
      s.t += dt;
      if (s.t > 0.9) { s.t = -R() * 1.4; s.x = TX + (R() * 2 - 1) * 54; s.y = TY + R() * 56; }
      if (s.t >= 0) {
        const k = s.t / 0.9, sz = k < 0.5 ? 1 : 0;
        const sx = Math.round(s.x), sy = Math.round(s.y);
        ctx.fillStyle = k < 0.7 ? '#ffffff' : '#ffc85a';
        ctx.fillRect(sx, sy, 1, 1);
        if (sz) { ctx.fillRect(sx - 1, sy, 1, 1); ctx.fillRect(sx + 1, sy, 1, 1); ctx.fillRect(sx, sy - 1, 1, 1); ctx.fillRect(sx, sy + 1, 1, 1); }
      }
    }
    // rain of confetti
    if (R() < dt * 26) spawnConfetti(R() * W, -2, (R() - 0.5) * 6, 8 + R() * 8, 4, 12);
    drawConfetti(dt);
  }
  function awardsEnter() {
    for (let i = 0; i < 70; i++) {
      const a = -Math.PI / 2 + (R() - 0.5) * 1.9, v = 40 + R() * 60;
      spawnConfetti(TX + (R() - 0.5) * 20, TY + 24, Math.cos(a) * v, Math.sin(a) * v, 60, 6 + R() * 3);
    }
  }

  // ------------------------------------------------------------ MDTF
  const LET = {
    M: ['#...#', '##.##', '#.#.#', '#...#', '#...#', '#...#', '#...#'],
    D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
    T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
    F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....']
  };
  const NS = 8, NX0 = 35, NY0 = 36;
  function bakePlanet() {
    const cx0 = 127, cy0 = 66, r = 48;
    const mk2 = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    const back = mk2(), front = mk2();
    const bx = back.getContext('2d'), fx = front.getContext('2d');
    const tilt = -0.22, rx = 112, ry = 20;
    const ring = (c, from, to, col, off) => {
      for (let a = from; a < to; a += 0.004) {
        const ex = Math.cos(a) * (rx + off), ey = Math.sin(a) * (ry + off * 0.2);
        const x = Math.round(cx0 + ex * Math.cos(tilt) - ey * Math.sin(tilt)), y = Math.round(cy0 + ex * Math.sin(tilt) + ey * Math.cos(tilt));
        c.fillStyle = col; c.fillRect(x, y, 1, 1);
      }
    };
    ring(bx, Math.PI, Math.PI * 2, '#2e2d78', 0); ring(bx, Math.PI, Math.PI * 2, '#25235e', 5); ring(bx, Math.PI, Math.PI * 2, '#25235e', 9);
    const tones = ['#0c0c26', '#13143a', '#1a1a4c', '#232262', '#2f2d7c'];
    const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y); if (d > r) continue;
      const nz = Math.sqrt(1 - (d / r) ** 2);
      const lit = cl((-x * 0.5 - y * 0.6) / r * 0.7 + nz * 0.55 + 0.1, 0, 0.999) * (tones.length - 1);
      const b = Math.floor(lit), fr = lit - b;
      const k = fr * 16 > B4[((y & 3) + 4) % 4 * 4 + ((x & 3) + 4) % 4] ? b + 1 : b;
      // soft bands
      const band = Math.sin((y + x * 0.12) * 0.32) > 0.62 ? -1 : 0;
      bx.fillStyle = tones[cl(k + band, 0, tones.length - 1)];
      bx.fillRect(cx0 + x, cy0 + y, 1, 1);
    }
    ring(fx, 0, Math.PI, '#3a39a0', 0); ring(fx, 0, Math.PI, '#2f2d84', 1); ring(fx, 0, Math.PI, '#292874', 5); ring(fx, 0, Math.PI, '#201f5a', 9);
    return { back, front, cx0, cy0, rx, ry, tilt };
  }
  function mdtfInit() { bg.mStars = makeStars(70, 11); bg.planet = bakePlanet(); }
  function neonCells() {
    const cells = [];
    ['M', 'D', 'T', 'F'].forEach((ch, li) => {
      const x0 = NX0 + li * (5 * NS + NS), rows = LET[ch];
      for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (rows[j][i] === '#') {
        cells.push({ li, x: x0 + i * NS, y: NY0 + j * NS, L: i > 0 && rows[j][i - 1] === '#', Rr: i < 4 && rows[j][i + 1] === '#', U: j > 0 && rows[j - 1][i] === '#', D: j < 6 && rows[j + 1][i] === '#' });
      }
    });
    return cells;
  }
  const NEON = neonCells();
  function mdtfFrame(dt, tt) {
    stars(bg.mStars, tt);
    const p = bg.planet;
    ctx.drawImage(p.back, 0, 0); ctx.drawImage(p.front, 0, 0);
    // satellite riding the ring
    const a = (tt * 0.22) % (Math.PI * 2);
    const ex = Math.cos(a) * (p.rx + 5), ey = Math.sin(a) * (p.ry + 1);
    const sx = Math.round(p.cx0 + ex * Math.cos(p.tilt) - ey * Math.sin(p.tilt)), sy = Math.round(p.cy0 + ex * Math.sin(p.tilt) + ey * Math.cos(p.tilt));
    const front = Math.sin(a) > 0;
    ctx.fillStyle = '#c8d3f2'; ctx.fillRect(sx - 1, sy, 3, 2); ctx.fillStyle = '#64a0e0'; ctx.fillRect(sx - 4, sy, 3, 2); ctx.fillRect(sx + 2, sy, 3, 2);
    if (Math.sin(tt * 4) > 0.2) { ctx.fillStyle = '#ff7b84'; ctx.fillRect(sx, sy - 1, 1, 1); }
    void front;
    // neon sign
    const ph = tt % 9.5;
    const flick = ph > 8.7 ? (Math.floor(tt * 16) % 2 ? 0.3 : 1) : 1;
    const pulse = 0.85 + 0.15 * Math.sin(tt * 2.2);
    for (const c of NEON) {
      const k = c.li === 2 ? flick : 1;
      if (k < 0.5) { ctx.fillStyle = '#2b3a6a'; ctx.fillRect(c.x + 1, c.y + 1, NS - 2, NS - 2); continue; }
      ctx.fillStyle = '#c05cff';
      ctx.globalAlpha = 0.05 * pulse; ctx.fillRect(c.x - 4, c.y - 4, NS + 8, NS + 8);
      ctx.globalAlpha = 0.09 * pulse; ctx.fillRect(c.x - 3, c.y - 3, NS + 6, NS + 6);
      ctx.globalAlpha = 0.16 * pulse; ctx.fillRect(c.x - 2, c.y - 2, NS + 4, NS + 4);
      ctx.globalAlpha = 1;
    }
    for (const c of NEON) {
      const k = c.li === 2 ? flick : 1; if (k < 0.5) continue;
      ctx.fillStyle = '#3fd9f2'; ctx.fillRect(c.x, c.y, NS, NS);
      ctx.fillStyle = '#7ff0ff';
      ctx.fillRect(c.x + (c.L ? 0 : 1), c.y + (c.U ? 0 : 1), NS - (c.L ? 0 : 1) - (c.Rr ? 0 : 1), NS - (c.U ? 0 : 1) - (c.D ? 0 : 1));
      ctx.fillStyle = '#d6fcff';
      ctx.fillRect(c.x + (c.L ? 0 : 2), c.y + (c.U ? 0 : 2), NS - (c.L ? 0 : 2) - (c.Rr ? 0 : 2), NS - (c.U ? 0 : 2) - (c.D ? 0 : 2));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(c.x + (c.L ? 0 : 3), c.y + (c.U ? 0 : 3), NS - (c.L ? 0 : 3) - (c.Rr ? 0 : 3), NS - (c.U ? 0 : 3) - (c.D ? 0 : 3));
    }
    // mounting wires
    ctx.fillStyle = '#3a4570';
    for (const x of [NX0 + 14, NX0 + 170]) { ctx.fillRect(x, 0, 1, NY0 - 4); ctx.fillRect(x - 1, NY0 - 5, 3, 1); }
    // little cyan/violet dust
    if (R() < dt * 10) spawnConfetti(NX0 + R() * 184, NY0 + 60 + R() * 6, (R() - 0.5) * 4, 4 + R() * 6, 0, 2.5);
    for (const q of parts) if (q.on && q.g === 0) q.c = R() < 0.5 ? '#7ff0ff' : '#c05cff';
    drawConfetti(dt);
  }

  // ------------------------------------------------------------ COUNTDOWN
  const CD = { launched: false, smoke: [] };
  const FACE = ['#fffaf0', '#fff1cf', '#ffe2a2', '#ffd27a', '#ffc85a'], EXTR = [[3, '#2a1a3a'], [2, '#8e4a2a'], [1, '#c4752e']];
  const FACE_R = ['#fff0ec', '#ffc2b8', '#ff8e80', '#ff5a4a', '#e8434f'], EXTR_R = [[3, '#2a1020'], [2, '#7a1e3a'], [1, '#b02840']];
  const digitCache = new Map();
  function digitImg(ch, C, red) {
    const key = ch + C + (red ? 'r' : '');
    let c = digitCache.get(key); if (c) return c;
    const g = ch === ':' ? { m: new Uint8Array(C * C).fill(1), W: C, H: C } : window.PIXTEXT.glyphMask(PIX.DIGITS[ch], C);
    c = document.createElement('canvas'); c.width = g.W; c.height = g.H + 4;
    window.PIXTEXT.paintMask(c.getContext('2d'), g, 0, 0, red ? FACE_R : FACE, red ? EXTR_R : EXTR, '#ffffff');
    digitCache.set(key, c); return c;
  }
  function fmtRemaining(s) {
    s = Math.max(0, Math.ceil(s));
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    return h > 0 ? h + ':' + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0') : String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
  }
  function countdownInit() {
    bg.cStars = makeStars(30, 21);
  }
  const PAD_X = 20, BASE_Y = 134;
  function countdownFrame(dt, tt, remaining) {
    stars(bg.cStars, tt);
    // faint mission-control dot grid
    ctx.fillStyle = '#1a2552';
    for (let y = 10; y < H; y += 12) for (let x = 76; x < W; x += 12) ctx.fillRect(x, y, 1, 1);
    const rem = remaining == null ? 600 : remaining;
    const red = rem <= 10;
    const str = fmtRemaining(rem);
    const C = str.length > 5 ? 4 : 6;
    const toks = str.split('');
    const gD = Math.round(C * 0.7), gC = Math.round(C * 1.2);
    let wTot = 0;
    toks.forEach((ch, i) => { wTot += (ch === ':' ? C : 6 * C) + (i < toks.length - 1 ? (ch === ':' || toks[i + 1] === ':' ? gC : gD) : 0); });
    let x = 78 + Math.round((172 - wTot) / 2);
    const y = 30 + (C === 6 ? 0 : 10);
    const pulse = red && Math.floor(tt * 2) % 2 === 0 ? 1 : 0;
    toks.forEach((ch, i) => {
      const img = digitImg(ch, C, red);
      const yy = ch === ':' ? y + 2 * C : y;
      if (ch === ':') { ctx.drawImage(img, x, y + 3 * C); ctx.drawImage(img, x, y + 6 * C); }
      else ctx.drawImage(img, x, yy + pulse * 0);
      x += (ch === ':' ? C : 6 * C) + (i < toks.length - 1 ? (ch === ':' || toks[i + 1] === ':' ? gC : gD) : 0);
    });
    // launch window progress
    const total = 900, prog = cl(1 - rem / total, 0, 1), n = 34, lit = Math.floor(prog * n + 0.0001);
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i < lit ? (red ? '#e8434f' : '#ffc85a') : '#1c2752';
      ctx.fillRect(74 + i * 5, 117, 4, 3);
    }
    // pad + tower + rocket
    ctx.fillStyle = '#16214d'; ctx.fillRect(4, BASE_Y + 12, W - 8, 1);
    ctx.fillStyle = '#2a3358'; ctx.fillRect(PAD_X - 10, BASE_Y + 7, 56, 5); ctx.fillStyle = '#4a5580'; ctx.fillRect(PAD_X - 10, BASE_Y + 7, 56, 1);
    ctx.fillStyle = '#3a4570';
    ctx.fillRect(PAD_X + 30, BASE_Y - 62, 2, 69); ctx.fillRect(PAD_X + 36, BASE_Y - 62, 2, 69);
    ctx.fillStyle = '#2a3358';
    for (let yy = BASE_Y - 61; yy < BASE_Y + 6; yy += 4) { ctx.fillRect(PAD_X + 32, yy, 4, 1); ctx.fillRect(PAD_X + 32 + (yy % 8 ? 0 : 2), yy + 2, 2, 1); }
    ctx.fillStyle = '#3a4570'; ctx.fillRect(PAD_X + 27, BASE_Y - 38, 4, 2);
    ctx.fillStyle = Math.floor(tt * 1.2) % 2 ? '#ff5a66' : '#5a1a2a'; ctx.fillRect(PAD_X + 34, BASE_Y - 64, 2, 2);
    let rx = PAD_X, ry = BASE_Y - 18 * 3 + 7;
    if (rem <= 3) rx += (Math.floor(tt * 30) % 2) - 0.5 | 0;
    if (rem <= 0) { const u = -rem; ry -= 0.5 * 80 * u * u; CD.launched = true; }
    if (rem <= 2.6) {
      const fr = ['flame1', 'flame2', 'flame3'][Math.floor(tt * 14) % 3];
      sprite(fr, rx, ry + 17 * 3, 3);
      if (R() < dt * 50) CD.smoke.push({ x: rx + 13 + (R() - 0.5) * 8, y: Math.min(BASE_Y + 5, ry + 56), vx: (R() - 0.5) * 50, vy: -(R() * 6), age: 0, life: 1.6 });
    }
    sprite('rocket', rx, ry, 3);
    for (let i = CD.smoke.length - 1; i >= 0; i--) {
      const s = CD.smoke[i]; s.age += dt; if (s.age > s.life) { CD.smoke.splice(i, 1); continue; }
      s.x += s.vx * dt; s.vx *= 0.97; s.y += s.vy * dt;
      const k = s.age / s.life, r = 1 + Math.floor(k * 3);
      ctx.fillStyle = ['#eef2ff', '#b7c1df', '#7a86a8', '#465072'][Math.min(3, Math.floor(k * 4))];
      ctx.fillRect(Math.round(s.x) - r, Math.round(s.y) - r, r * 2, Math.max(1, r * 2 - 1));
    }
  }
  function updateChecklist(rem) {
    if (kind !== 'countdown') return;
    const items = textEl.querySelectorAll('.h-check li');
    items.forEach((li) => {
      const go = rem <= +li.dataset.go;
      if (li._go !== go) { li._go = go; li.classList.toggle('go', go); li.lastChild.textContent = go ? 'GO' : 'WAIT'; }
    });
    const tm = textEl.querySelector('.h-tm');
    if (tm) tm.classList.toggle('red', rem <= 10);
  }

  // ------------------------------------------------------------ DJ equalizer
  const EQ_N = 32, EQ_H = 12;
  const eqPeak = new Float32Array(EQ_N), eqVal = new Float32Array(EQ_N);
  function eqFrame(tt, on) {
    eqx.clearRect(0, 0, EQ_N * 5, EQ_H);
    if (!on) return;
    const beat = Math.pow(0.5 + 0.5 * Math.cos(tt * Math.PI * 2 * 2.0), 3);   // 120 bpm
    for (let i = 0; i < EQ_N; i++) {
      const w = 0.5 + 0.5 * Math.sin(tt * (1.7 + i * 0.13) + i * 1.9) * Math.sin(tt * 0.9 + i * 0.5);
      const target = cl((0.18 + 0.55 * w + 0.35 * beat * (1 - i / EQ_N * 0.6)) * EQ_H, 1, EQ_H);
      eqVal[i] += (target - eqVal[i]) * 0.35;
      if (eqVal[i] > eqPeak[i]) eqPeak[i] = eqVal[i]; else eqPeak[i] = Math.max(0, eqPeak[i] - 0.08);
      const hgt = Math.round(eqVal[i]);
      for (let j = 0; j < hgt; j++) {
        eqx.fillStyle = j > EQ_H - 3 ? '#e8434f' : j > EQ_H - 6 ? '#ffc85a' : '#3fbf7f';
        eqx.fillRect(i * 5, EQ_H - 1 - j, 4, 1);
      }
      eqx.fillStyle = '#f4f8ff'; eqx.fillRect(i * 5, EQ_H - 1 - Math.round(eqPeak[i]), 4, 1);
    }
  }

  // ------------------------------------------------------------ hero text per kind
  function buildText(k) {
    textEl.textContent = '';
    textEl.className = 'hero-text k-' + k;
    if (k === 'awards' || k === 'mdtf') {
      const live = mk('div', 'h-live'); live.append(mk('i'), 'Live now');
      textEl.append(live);
      if (k === 'awards') textEl.append(mk('div', 'h-title', 'FSLRG Awards'), mk('div', 'h-sub', 'The ceremony is on. Cheer for the winners!'));
      else textEl.append(mk('div', 'h-sub', 'MDTF is happening right now. Join in!'));
      textEl.setAttribute('aria-label', k === 'awards' ? 'FSLRG Awards, live now' : 'MDTF, live now');
    } else if (k === 'countdown') {
      textEl.append(mk('div', 'h-kick', 'Mission control · Awards'), mk('div', 'h-tm', 'T-minus'), mk('div', 'h-title', 'to the FSLRG Awards'));
      const ul = mk('ul', 'h-check');
      for (const [label, go] of [['Trophy polished', 720], ['Spotlights armed', 480], ['Confetti loaded', 240], ['Host on stage', 60]]) {
        const li = mk('li'); li.dataset.go = go; li.append(mk('span', 'lbl', label), mk('b', null, 'WAIT')); ul.append(li);
      }
      textEl.append(ul);
    }
  }

  // ------------------------------------------------------------ public API
  function applyBody(k) {
    body.classList.toggle('takeover', !!TAKEOVER[k]);
    body.dataset.mode = k;
    window.dispatchEvent(new CustomEvent('modechange', { detail: { mode: k, takeover: !!TAKEOVER[k] } }));
  }
  function enter(k) {
    const wasVisible = visible;
    kind = k; heroT = 0;
    if (TAKEOVER[k]) { drawKind = k; clearTimeout(hideTimer); }
    else if (wasVisible) { clearTimeout(hideTimer); hideTimer = setTimeout(() => { drawKind = null; ctx.clearRect(0, 0, W, H); }, 1100); }
    if (TAKEOVER[k]) {
      buildText(k);
      if (k === 'awards') awardsEnter();
      if (k === 'awards' || k === 'mdtf') { flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go'); }
      CD.launched = false; CD.smoke.length = 0;
      wrap.classList.remove('swap');
    }
    visible = !!TAKEOVER[k];
    applyBody(k);
  }
  function set(k) {
    if (pending === null && k === kind) return;
    if (k === (pending !== null ? pending : kind)) return;
    if (TAKEOVER[kind] && TAKEOVER[k]) {          // hero -> hero: dissolve text/art, then rebuild
      pending = k; swapAt = performance.now() + 380; wrap.classList.add('swap'); return;
    }
    pending = null; enter(k);
  }
  function frame(dt, remaining) {
    t += dt; heroT += dt;
    if (pending !== null && performance.now() >= swapAt) { const k = pending; pending = null; enter(k); }
    eq.style.opacity = body.dataset.mode === 'dj' ? '1' : '0';
    eqFrame(t, body.dataset.mode === 'dj');
    if (!drawKind) return;
    ctx.clearRect(0, 0, W, H);
    if (drawKind === 'awards') awardsFrame(dt, heroT);
    else if (drawKind === 'mdtf') mdtfFrame(dt, heroT);
    else if (drawKind === 'countdown') { countdownFrame(dt, heroT, remaining); updateChecklist(remaining == null ? 600 : remaining); }
  }
  function init() {
    hero = $('hero'); cv = $('heroArt'); body = document.body; textEl = $('heroText'); eq = $('eq'); flashEl = $('flash'); wrap = $('heroBody');
    ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    cv.width = W; cv.height = H; cv.style.width = W * 4 + 'px'; cv.style.height = H * 4 + 'px';
    eq.width = EQ_N * 5 - 1; eq.height = EQ_H; eqx = eq.getContext('2d');
    eq.style.width = eq.width * 4 + 'px'; eq.style.height = EQ_H * 4 + 'px';
    awardsInit(); mdtfInit(); countdownInit();
    body.dataset.mode = 'normal';
  }
  window.Modes = { init, set, frame, fmtRemaining, get kind() { return kind; } };
})();
