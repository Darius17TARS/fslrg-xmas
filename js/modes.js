/* FSLRG Christmas Infoscreen: show modes (hero takeovers + DJ equalizer).
   Hero canvas: 254 x 150 art px (1 art px = 4 stage px). Every sprite here is authored at the pixel grid it is shown on
   (see art.js): nothing is scaled up, so all pixels in the hero have the same size as in the rest of the screen. */
(function () {
  'use strict';
  const PIX = window.PIX, ART = window.ART, CFG = window.INFOSCREEN_CONFIG;
  const $ = (id) => document.getElementById(id);
  const W = 254, H = 150;
  const TAKEOVER = { awards: 1, mdtf: 1, countdown: 1, mdtfcount: 1 };
  let hero, cv, ctx, body, textEl, eq, eqx, flashEl, wrap;
  let kind = 'normal', drawKind = null, hideTimer = null, pending = null, swapAt = 0, visible = false, t = 0;
  let heroT = 0;

  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const R = rng(777);
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const bay = (x, y) => B4[(y & 3) * 4 + (x & 3)] / 16;
  const fr = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  function disc(cx, cy, r, c) { ctx.fillStyle = c; for (let y = -r; y <= r; y++) { const hw = Math.floor(Math.sqrt(r * r + r * 0.4 - y * y)); ctx.fillRect(cx - hw, cy + y, hw * 2 + 1, 1); } }
  function thick(x0, y0, x1, y1, c, w) {
    ctx.fillStyle = c;
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
    for (let i = 0; i <= n; i++) { const k = n ? i / n : 0; ctx.fillRect(Math.round(lerp(x0, x1, k)), Math.round(lerp(y0, y1, k)), w, w); }
  }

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
  // soft pixel puffs (steam, exhaust, contrails)
  const puffs = [];
  function addPuff(o) { if (puffs.length < 160) puffs.push(Object.assign({ age: 0, vx: 0, vy: 0, r0: 1, r1: 3, life: 2, ramp: 0, drag: 0.98, rise: 0 }, o)); }
  const PUFF = [['#ffffff', '#f4f8ff', '#d3dcf0', '#9aa7cc'], ['#fff0b8', '#ffd27a', '#b08a6a', '#6a5a60'], ['#f4f8ff', '#d3dcf0', '#b8c4e0', '#8794b8']];
  function drawPuffs(dt) {
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]; p.age += dt;
      if (p.age > p.life) { puffs.splice(i, 1); continue; }
      p.vx *= Math.pow(p.drag, dt * 60); p.vy = p.vy * Math.pow(p.drag, dt * 60) + p.rise * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const k = p.age / p.life, r = Math.round(lerp(p.r0, p.r1, Math.sqrt(k))), cx = Math.round(p.x), cy = Math.round(p.y);
      const fade = 1 - k * k, ramp = PUFF[p.ramp];
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
        const d2 = x * x + y * y; if (d2 > r * r + r * 0.6) continue;
        const edge = d2 > (r - 1) * (r - 1);
        if (bay(cx + x, cy + y) > fade * (edge ? 1.0 : 1.7)) continue;
        const sh = (x + y * 0.8) / (r + 1), idx = cl(Math.floor(k * 2 + (sh + 0.7) * 1.4), 0, 3);
        ctx.fillStyle = ramp[idx]; ctx.fillRect(cx + x, cy + y, 1, 1);
      }
    }
  }

  // ------------------------------------------------------------ helpers
  // soft twinkle between three tones (a star never blinks out); 'skip' = [x0, y0, x1, y1] keeps the area behind text calm
  function stars(list, tt, skip) {
    for (const s of list) {
      if (skip && s.x >= skip[0] && s.x <= skip[2] && s.y >= skip[1] && s.y <= skip[3]) continue;
      const b = 0.5 + 0.5 * Math.sin(tt * s.sp * 0.6 + s.ph);
      ctx.fillStyle = b > 0.82 ? '#e6ecff' : b > 0.5 ? '#93a3cf' : '#4b5888';
      ctx.fillRect(s.x, s.y, 1, 1);
    }
  }
  function makeStars(n, seed) {
    const r = rng(seed), out = [];
    for (let i = 0; i < n; i++) out.push({ x: (r() * W) | 0, y: (r() * H) | 0, ph: r() * 6.28, sp: 0.5 + r() * 1.5 });
    return out;
  }
  const bg = {};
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

  // ------------------------------------------------------------ AWARDS (trophy authored at 52 x 58)
  let TROPHY = null;
  const TX = 127, TY = 33;
  function awardsInit() {
    TROPHY = ART.get('trophy');
    bg.aStars = makeStars(40, 5);
    bg.sparks = [];
    for (let i = 0; i < 9; i++) bg.sparks.push({ t: -R() * 3, x: 0, y: 0 });
    // stepped sunburst behind the trophy: 6 pre-baked rotations of a 12-ray dithered burst
    bg.burst = [];
    const BW = 190, BH = 96, bcx = 95, bcy = 56;
    for (let f = 0; f < 6; f++) {
      const c = ART.mkc(BW, BH), x = c.getContext('2d');
      for (let y = 0; y < BH; y++) for (let px = 0; px < BW; px++) {
        const dx = px - bcx, dy = (y - bcy) * 1.25, d = Math.hypot(dx, dy); if (d < 18 || d > 94) continue;
        const ang = Math.atan2(dy, dx) + f * (Math.PI / 6 / 6), sec = ((ang / (Math.PI / 6)) % 1 + 1) % 1;
        if (sec > 0.5) continue;
        const k = (1 - (d - 18) / 76) * (0.22 + 0.5 * Math.sin(sec * Math.PI * 2));
        if (bay(px, y) < k * 0.45) { x.fillStyle = d < 44 ? '#ffd27a' : '#c78a2c'; x.fillRect(px, y, 1, 1); }
      }
      bg.burst.push(c);
    }
  }
  function awardsFrame(dt, tt) {
    stars(bg.aStars, tt);
    const sway = Math.sin(tt * 0.8) * 38, sway2 = Math.sin(tt * 0.8 + 2.4) * 38;
    beam(14, 0, TX + sway, 62, 4, 54, '#fff0b8', 0.07, 100);
    beam(240, 0, TX + sway2, 62, 4, 54, '#bfe3ff', 0.07, 100);
    for (const lx of [8, 236]) { ctx.fillStyle = '#3a4570'; ctx.fillRect(lx, 0, 12, 4); ctx.fillStyle = '#fff0b8'; ctx.fillRect(lx + 3, 3, 6, 1); }
    // floor glow under the trophy
    ctx.globalAlpha = 0.55; ctx.drawImage(bg.burst[Math.floor(tt * 3) % 6], TX - 95, TY + 29 - 56); ctx.globalAlpha = 1;
    const fy = TY + TROPHY.H + 3;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = ['#ffc85a', '#c78a2c', '#6b4a22', '#3a2d22'][i]; ctx.globalAlpha = 0.34 - i * 0.05;
      ctx.fillRect(TX - 46 + i * 8, fy + i, 92 - i * 16, 1);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#16214d'; ctx.fillRect(TX - 54, fy + 4, 108, 1);
    // trophy with gentle float
    const bob = Math.round(Math.sin(tt * 1.6) * 1);
    const ox = TX - TROPHY.CX;
    ctx.drawImage(TROPHY.canvas, ox, TY + bob);
    // glint sweeping over the gold
    const phase = (tt % 3.2) / 3.2;
    if (phase < 0.45) {
      const band = -4 + phase / 0.45 * 62;
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.85;
      for (const [gx, gy] of TROPHY.gold) {
        const d = gx * 0.55 + gy * 0.9 - band * 0.6;
        if (d >= 0 && d < 1.6) ctx.fillRect(ox + gx, TY + bob + gy, 1, 1);
      }
      ctx.globalAlpha = 1;
    }
    for (const s of bg.sparks) {
      s.t += dt;
      if (s.t > 0.9) { s.t = -R() * 1.4; s.x = TX + (R() * 2 - 1) * 40; s.y = TY + R() * 50; }
      if (s.t >= 0) {
        const k = s.t / 0.9, sz = k < 0.5 ? 1 : 0;
        const sx = Math.round(s.x), sy = Math.round(s.y);
        ctx.fillStyle = k < 0.7 ? '#ffffff' : '#ffc85a';
        ctx.fillRect(sx, sy, 1, 1);
        if (sz) { ctx.fillRect(sx - 1, sy, 1, 1); ctx.fillRect(sx + 1, sy, 1, 1); ctx.fillRect(sx, sy - 1, 1, 1); ctx.fillRect(sx, sy + 1, 1, 1); }
      }
    }
    if (R() < dt * 26) spawnConfetti(R() * W, -2, (R() - 0.5) * 6, 8 + R() * 8, 4, 12);
    drawConfetti(dt);
  }
  function awardsEnter() {
    for (let i = 0; i < 70; i++) {
      const a = -Math.PI / 2 + (R() - 0.5) * 1.9, v = 40 + R() * 60;
      spawnConfetti(TX + (R() - 0.5) * 20, TY + 28, Math.cos(a) * v, Math.sin(a) * v, 60, 6 + R() * 3);
    }
  }

  // ------------------------------------------------------------ MDTF on stage: neon sign, DJ booth, speakers, LED wall, stage lights
  const NEON_X0 = 52, NEON_Y0 = 22, NEON_STEP = 40;
  const BEAMC = ['#c05cff', '#3fd9f2', '#ff5ac8', '#ffc85a', '#7ff0ff', '#c05cff'];
  function mdtfInit() {
    bg.mStars = makeStars(26, 11);
    bg.neon = ART.get('neonLetters');
    bg.dj = { wall: new Float32Array(33), cones: [0, 0] };
    // static backdrop: truss, floor, booth, speaker stacks
    const c = ART.mkc(W, H), x = c.getContext('2d');
    const f = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
    // back wall (dithered gradient so the dark stage still reads)
    for (let y = 8; y < 124; y++) for (let px = 0; px < W; px++) { const k = 0.1 + 0.28 * (y - 8) / 116; if (bay(px, y) < k * 0.5) { x.fillStyle = '#10163f'; x.fillRect(px, y, 1, 1); } }
    f(0, 124, W, H - 124, '#0b1030');
    for (let y = 124; y < H; y++) for (let px = 0; px < W; px++) if (bay(px, y) < 0.3 - (y - 124) * 0.008) { x.fillStyle = '#16214d'; x.fillRect(px, y, 1, 1); }
    f(0, 124, W, 1, '#2a3358'); f(0, 125, W, 1, '#1a2147');
    // truss across the top
    f(4, 2, W - 8, 1, '#7b88ad'); f(4, 3, W - 8, 1, '#4a5580'); f(4, 8, W - 8, 1, '#3a4570'); f(4, 9, W - 8, 1, '#222b50');
    for (let px = 6; px < W - 6; px += 6) { for (let k = 0; k < 4; k++) { x.fillStyle = '#4a5580'; x.fillRect(px + k, 4 + k, 1, 1); x.fillRect(px + 6 - k, 4 + k, 1, 1); } }
    f(4, 2, 2, 8, '#55608a'); f(W - 6, 2, 2, 8, '#55608a');
    // booth: table top + front panel
    const bx0 = 67, bx1 = 187;
    f(bx0, 101, bx1 - bx0, 1, '#9aa7cc'); f(bx0, 102, bx1 - bx0, 3, '#4a5580'); f(bx0, 105, bx1 - bx0, 1, '#2a3358');
    f(bx0 + 2, 106, bx1 - bx0 - 4, 18, '#141a33');
    f(bx0 + 2, 106, 1, 18, '#222b50'); f(bx1 - 3, 106, 1, 18, '#0b1030');
    for (let px = bx0 + 4; px < bx1 - 4; px += 8) f(px, 108, 1, 14, '#1b2447');
    f(bx0 + 2, 123, bx1 - bx0 - 4, 1, '#0b1030');
    f(bx0 + 6, 124, 6, 2, '#1a2147'); f(bx1 - 12, 124, 6, 2, '#1a2147');
    // tiny logo on the front panel: FSLRG rocket glyph
    for (const [dx, dy, col] of [[0, 0, '#f4f8ff'], [-1, 1, '#f4f8ff'], [0, 1, '#f4f8ff'], [1, 1, '#f4f8ff'], [-1, 2, '#f4f8ff'], [0, 2, '#64a0e0'], [1, 2, '#f4f8ff'], [-1, 3, '#e8434f'], [1, 3, '#e8434f']]) f(bx0 + 60 + dx, 110 + dy, 1, 1, col);
    // speaker stacks
    for (const sx of [14, 212]) {
      f(sx, 78, 28, 46, '#141a33'); f(sx, 78, 28, 1, '#4a5580'); f(sx, 78, 1, 46, '#2a3358'); f(sx + 27, 78, 1, 46, '#0b1030');
      f(sx + 2, 80, 24, 20, '#1a2147'); f(sx + 2, 102, 24, 20, '#1a2147');
      for (const cy of [112, 90]) { for (const [dx, dy] of [[3, 3], [24, 3], [3, 17], [24, 17]]) { /* screws */ } }
      f(sx + 3, 81, 1, 1, '#7b88ad'); f(sx + 24, 81, 1, 1, '#7b88ad'); f(sx + 3, 120, 1, 1, '#7b88ad'); f(sx + 24, 120, 1, 1, '#7b88ad');
    }
    bg.back = c;
    bg.lights = [28, 70, 184, 226];
  }
  function neonLetter(i, on, pulse) {
    const L = bg.neon.letters['MDTF'[i]], ax = NEON_X0 + i * NEON_STEP, ox = ax - bg.neon.PAD, oy = NEON_Y0 - bg.neon.PAD;
    if (on) { ctx.globalAlpha = 0.55 + 0.45 * pulse; ctx.drawImage(L.glow, ox, oy); ctx.globalAlpha = 1; ctx.drawImage(L.on, ox, oy); }
    else ctx.drawImage(L.off, ox, oy);
  }
  // ---- the trumpet routine (MDTF's meme): idle -> reach -> lift -> play -> lower -> back to the decks
  const TRP = ((window.INFOSCREEN_DEMO && CFG.demo && CFG.demo.trumpet) || CFG.trumpet || {}), TRQ = new URLSearchParams(location.search).get('trumpet');
  const smooth = (u) => u * u * (3 - 2 * u);
  function trState(tt) {
    const T = bg.tr || (bg.tr = { next: TRQ ? 3 : (TRP.first != null ? TRP.first : 8), notes: [], nt: 0 }), P = 6;
    const e = tt - T.next, o = { reach: 0, k: 0, play: false };
    if (e < 0) return o;
    if (e < 0.5) o.reach = smooth(e / 0.5);
    else if (e < 1.2) { o.reach = 1; o.k = smooth((e - 0.5) / 0.7); }
    else if (e < 1.2 + P) { o.reach = 1; o.k = 1; o.play = true; }
    else if (e < 1.9 + P) { o.reach = 1; o.k = 1 - smooth((e - 1.2 - P) / 0.7); }
    else if (e < 2.4 + P) o.reach = 1 - smooth((e - 1.9 - P) / 0.5);
    else T.next = tt + (TRP.min || 30) + R() * ((TRP.max || 60) - (TRP.min || 30));
    return o;
  }
  function trumpetPos(tr) {
    const k = tr.k;
    return { x: Math.round(lerp(163, 131, k)), y: Math.round(lerp(91, 80, k)), slope: 0.1 * k };
  }
  function trumpet(ox, oy, slope) {
    const Y = (x) => Math.round(oy - slope * x);
    fr(ox, Y(0), 2, 2, '#c8d3f2'); fr(ox, Y(0), 1, 1, '#ffffff');
    for (let x = 2; x <= 18; x++) { const y = Y(x); fr(ox + x, y, 1, 1, '#ffe08a'); fr(ox + x, y + 1, 1, 1, '#c4752e'); }
    for (let x = 4; x <= 15; x++) fr(ox + x, Y(x) + 4, 1, 1, '#d9922e');
    fr(ox + 4, Y(4) + 2, 1, 3, '#ffc85a'); fr(ox + 15, Y(15) + 2, 1, 3, '#d9922e');
    for (const vx of [9, 11, 13]) { const y = Y(vx); fr(ox + vx, y - 3, 1, 3, '#ffd27a'); fr(ox + vx, y - 4, 1, 1, '#ffffff'); fr(ox + vx, y + 2, 1, 1, '#8e5a1e'); }
    for (let i = 0; i < 7; i++) {
      const x = 17 + i, h = 2 + i, y0 = Math.round(Y(x) + 0.5 - h / 2);
      for (let j = 0; j < h; j++) fr(ox + x, y0 + j, 1, 1, j === 0 ? '#fff0b8' : j < h / 2 ? '#ffd27a' : j < h - 1 ? '#e0a040' : '#9a5a1e');
      if (i === 6) { fr(ox + x, y0, 1, h, '#fff0b8'); fr(ox + x, y0 + h - 1, 1, 1, '#d9922e'); }
    }
  }
  const NOTE_C = ['#fff0b8', '#7ff0ff', '#ff9ad8', '#a9f0b0'];
  function trumpetFx(dt, tt, tp, beat) {
    const T = bg.tr, bx = tp.x + 24, by = Math.round(tp.y - tp.slope * 24) + 1;
    T.nt -= dt;
    if (T.nt <= 0) { T.nt = 0.32 + R() * 0.2; T.notes.push({ x: bx + 1, y: by - 2, vx: 7 + R() * 6, vy: -(6 + R() * 5), age: 0, life: 2.4, c: NOTE_C[(R() * 4) | 0], type: R() < 0.35 ? 1 : 0, ph: R() * 6 }); }
    for (let i = 0; i < 2; i++) { const p = ((tt * 1.6 + i * 0.5) % 1), x = bx + 3 + Math.round(p * 9); ctx.globalAlpha = 0.55 * (1 - p); fr(x, by - 3 - (p > 0.5 ? 1 : 0), 1, 6 + (p > 0.5 ? 2 : 0), '#fff0b8'); }
    ctx.globalAlpha = 0.25 + 0.15 * beat; disc(bx - 1, by, 4, '#ffc85a'); ctx.globalAlpha = 1;
    for (let i = T.notes.length - 1; i >= 0; i--) {
      const n = T.notes[i]; n.age += dt;
      if (n.age > n.life) { T.notes.splice(i, 1); continue; }
      n.x += n.vx * dt; n.y += n.vy * dt; n.vx *= 1 - 0.1 * dt;
      const px = Math.round(n.x + Math.sin(n.age * 4 + n.ph) * 2), py = Math.round(n.y), fade = n.age > n.life - 0.7;
      const put = (dx, dy) => { if (fade && bay(px + dx, py + dy) > (n.life - n.age) / 0.7) return; ctx.fillStyle = n.c; ctx.fillRect(px + dx, py + dy, 1, 1); };
      if (n.type === 0) { for (let j = 0; j < 6; j++) put(3, j); put(1, 6); put(2, 6); put(3, 6); put(1, 5); put(2, 5); put(4, 0); put(5, 1); put(5, 2); }
      else { for (let j = 0; j < 6; j++) { put(1, j); put(6, j); } for (let x = 1; x <= 6; x++) { put(x, 0); put(x, 1); } for (const x of [-1, 4]) { put(x + 1, 6); put(x + 2, 6); put(x + 1, 5); put(x + 2, 5); } }
    }
  }
  function mdtfFrame(dt, tt) {
    ctx.drawImage(bg.back, 0, 0);
    stars(bg.mStars, tt);
    const beat = Math.pow(0.5 + 0.5 * Math.cos(tt * Math.PI * 4), 3);
    const bar = Math.floor(tt * 2) % 6;
    // stage-light beams (each can has its own colour; they sweep out of phase)
    bg.lights.forEach((lx, i) => {
      const col = BEAMC[(i + Math.floor(tt / 3)) % BEAMC.length], sw = Math.sin(tt * (0.7 + i * 0.13) + i * 1.7);
      const tx = lx + (i < 2 ? 20 : -20) + sw * 46;
      beam(lx, 11, tx, 112, 3, 34, col, 0.055 + 0.03 * beat, 122);
      fr(lx - 4, 9, 9, 4, '#2a3358'); fr(lx - 3, 13, 7, 2, '#55608a'); fr(lx - 2, 13, 5, 1, col);
    });
    // LED wall behind the DJ: equaliser bars
    const wall = bg.dj.wall;
    for (let i = 0; i < 33; i++) {
      const wv = 0.5 + 0.5 * Math.sin(tt * (1.9 + i * 0.17) + i * 2.3) * Math.sin(tt * 0.8 + i * 0.4);
      const target = cl((0.2 + 0.5 * wv + 0.45 * beat * (1 - Math.abs(i - 16) / 24)) * 44, 2, 44);
      wall[i] += (target - wall[i]) * 0.3;
      const hgt = Math.round(wall[i]), bx = 28 + i * 6;
      for (let j = 0; j < hgt; j += 2) { ctx.globalAlpha = 0.5; fr(bx, 122 - j, 4, 1, j > 30 ? '#ff5ac8' : j > 16 ? '#a456e8' : '#3fd9f2'); }
      ctx.globalAlpha = 1;
    }
    // neon sign
    const ph = tt % 9.5, flick = ph > 8.7 ? (Math.floor(tt * 16) % 2 ? 0.3 : 1) : 1, pulse = 0.8 + 0.2 * beat;
    ctx.fillStyle = '#2a3358'; ctx.fillRect(NEON_X0 + 6, 10, 1, NEON_Y0 - 11); ctx.fillRect(NEON_X0 + 3 * NEON_STEP + 24, 10, 1, NEON_Y0 - 11);
    for (let i = 0; i < 4; i++) neonLetter(i, i === 2 ? flick >= 0.5 : true, pulse);
    for (let i = 0; i < 4; i++) { const ax = NEON_X0 + i * NEON_STEP; fr(ax + 4, NEON_Y0 + 36, 4, 2, '#55608a'); fr(ax + 22, NEON_Y0 + 36, 4, 2, '#55608a'); }
    // speaker cones pump with the beat
    for (const sx of [14, 212]) for (const cy of [90, 111]) {
      const pump = beat > 0.55 ? 1 : 0;
      disc(sx + 14, cy, 8 - pump, '#0b1030'); disc(sx + 14, cy, 6 - pump, '#222b50'); disc(sx + 14, cy, 3, '#3a4570'); disc(sx + 14, cy, 1, '#7b88ad');
      fr(sx + 14 - 5, cy - 4 + pump, 2, 1, '#55608a');
      if (pump) { ctx.globalAlpha = 0.5; fr(sx + 6, cy - 8, 17, 1, '#7ff0ff'); ctx.globalAlpha = 1; }
    }
    // floor pools of light
    bg.lights.forEach((lx, i) => {
      const col = BEAMC[(i + Math.floor(tt / 3)) % BEAMC.length], sw = Math.sin(tt * (0.7 + i * 0.13) + i * 1.7), tx = lx + (i < 2 ? 20 : -20) + sw * 46;
      ctx.globalAlpha = 0.16 + 0.1 * beat; fr(tx - 14, 127, 28, 1, col); ctx.globalAlpha = 0.1; fr(tx - 22, 128, 44, 1, col); ctx.globalAlpha = 1;
    });
    // DJ (light skin): head, torso, arms; every 30-60 s he grabs his trumpet (meme) and plays a few bars
    const tr = trState(tt), playing = tr.play;
    const bob = playing ? (Math.floor(tt * 4.4) % 2) : (beat > 0.6 ? 1 : 0), rimA = BEAMC[(Math.floor(tt / 3)) % BEAMC.length], rimB = BEAMC[(Math.floor(tt / 3) + 1) % BEAMC.length];
    const SK = ['#ffe2c8', '#f1c7a5', '#d9a07c', '#b9805f'];
    for (let y = 86; y <= 101; y++) {
      const hw = Math.round(13 - (y - 86) * 0.1 - (y < 89 ? (89 - y) * 1.7 : 0));
      fr(127 - hw, y + bob, hw * 2 + 1, 1, y < 94 ? '#232d5c' : '#171e42');
      fr(127 - hw, y + bob, 1, 1, rimA); fr(127 + hw, y + bob, 1, 1, rimB);
    }
    fr(124, 84 + bob, 7, 3, SK[2]); fr(124, 84 + bob, 7, 1, SK[3]);                    // neck
    fr(123, 86 + bob, 9, 1, '#f4f8ff'); fr(125, 87 + bob, 5, 1, '#c8d3f2');            // shirt collar
    const hy = 78 + bob;
    disc(127, hy, 4, SK[2]); disc(126, hy - 1, 3, SK[1]); fr(124, hy - 2, 2, 1, SK[0]); fr(125, hy + 2, 5, 1, SK[2]);
    if (playing) { fr(122, hy + 1, 1, 2, SK[1]); fr(132, hy + 1, 1, 2, SK[2]); fr(124, hy, 2, 1, '#3a2a2a'); fr(128, hy, 2, 1, '#3a2a2a'); }   // puffed cheeks, closed eyes
    else { fr(124, hy, 1, 2, '#2a2230'); fr(129, hy, 1, 2, '#2a2230'); fr(126, hy + 2, 3, 1, '#b8685a'); }
    fr(123, hy - 5, 9, 2, '#141a33'); fr(124, hy - 6, 7, 1, '#141a33'); fr(122, hy - 3, 12, 1, '#0b1030');   // cap with brim
    fr(122, hy - 4, 11, 1, '#e8434f');                                                  // headphone band
    fr(121, hy - 3, 2, 5, '#e8434f'); fr(132, hy - 3, 2, 5, '#9e2236'); fr(121, hy - 3, 1, 1, '#ff7b84');
    const sw = Math.round(Math.sin(tt * 6.3) * 3), sw2 = Math.round(Math.sin(tt * 5.1 + 1) * 2);
    // left arm to the left deck (scratch); right arm to the right deck, or to the trumpet
    thick(116, 89 + bob, 109, 94, '#232d5c', 3); thick(109, 94, 97 + sw, 99, '#232d5c', 3); fr(95 + sw, 98, 4, 3, SK[1]);
    const dkx = 150 + sw2, dky = 99, tp = trumpetPos(tr), vx = tp.x + 11, vy = tp.y + 3;
    const hx = Math.round(lerp(dkx, vx, tr.reach)), hyy = Math.round(lerp(dky, vy, tr.reach));
    const ex = Math.round((138 + hx) / 2 + 3), ey = Math.round((89 + bob + hyy) / 2 + 3);
    thick(138, 89 + bob, ex, ey, '#171e42', 3); thick(ex, ey, hx, hyy, '#171e42', 3);
    fr(115, 89 + bob, 1, 3, rimA);
    if (tr.reach < 0.05) fr(hx - 1, hyy - 1, 4, 3, SK[2]);
    // decks on the table
    for (const dxc of [97, 157]) {
      fr(dxc - 18, 96, 36, 5, '#222b50'); fr(dxc - 18, 96, 36, 1, '#55608a'); fr(dxc - 18, 100, 36, 1, '#141a33');
      for (let y = -4; y <= 4; y++) { const hw = Math.round(14 * Math.sqrt(1 - (y / 4.6) * (y / 4.6))); fr(dxc - hw, 98 + y * 0 + (y + 4) * 0 + Math.round(y * 0.0), 1, 1, '#000'); }
      // platter (ellipse in perspective) with a spinning highlight
      for (let y = -3; y <= 3; y++) { const hw = Math.round(14 * Math.sqrt(1 - (y / 3.6) * (y / 3.6))); fr(dxc - hw, 98 + y, hw * 2 + 1, 1, '#0b1030'); }
      for (let y = -2; y <= 2; y++) { const hw = Math.round(11 * Math.sqrt(1 - (y / 2.8) * (y / 2.8))); fr(dxc - hw, 98 + y, hw * 2 + 1, 1, '#1a2147'); }
      const ang = tt * 4.2 + (dxc > 120 ? 1.6 : 0), hx = Math.round(Math.cos(ang) * 11), hy = Math.round(Math.sin(ang) * 2.6);
      fr(dxc + hx, 98 + hy, 2, 1, '#9aa7cc'); fr(dxc - hx, 98 - hy, 2, 1, '#55608a');
      fr(dxc - 2, 97, 4, 2, '#e8434f'); fr(dxc - 1, 97, 2, 1, '#ff7b84');
      fr(dxc + 14, 94, 1, 4, '#9aa7cc'); fr(dxc + 11, 94, 4, 1, '#7b88ad');             // tonearm
    }
    // mixer
    fr(113, 95, 28, 7, '#2a3358'); fr(113, 95, 28, 1, '#7b88ad'); fr(113, 101, 28, 1, '#141a33');
    for (let k = 0; k < 4; k++) { fr(116 + k * 4, 97, 2, 2, '#c8d3f2'); }
    for (let k = 0; k < 2; k++) { const lv = 1 + Math.round(wall[10 + k * 12] / 16); for (let j = 0; j < 4; j++) fr(131 + k * 4, 100 - j * 1, 2, 1, j < lv ? (j > 2 ? '#e8434f' : j > 1 ? '#ffc85a' : '#3fbf7f') : '#141a33'); }
    fr(125 + sw2, 96, 3, 1, '#ffffff');
    if (tr.reach > 0 || tr.k > 0 || playing) {
      trumpet(tp.x, tp.y, tp.slope);
      fr(hx - 1, hyy - 1, 4, 3, SK[1]); fr(hx - 1, hyy + 1, 4, 1, SK[2]);
    } else trumpet(tp.x, tp.y, 0);
    if (playing) trumpetFx(dt, tt, tp, beat);
    // LED strip along the booth front chasing in the stage colours
    for (let i = 0; i < 28; i++) { const lit = ((i + Math.floor(tt * 10)) % 7) < 3; fr(71 + i * 4, 106, 3, 2, lit ? BEAMC[(i >> 2) % 5] : '#222b50'); }
    // dust / sparkles over the crowd
    if (R() < dt * 12) spawnConfetti(R() * W, 124 + R() * 6, (R() - 0.5) * 6, -(4 + R() * 8), 0, 2.4);
    for (const q of parts) if (q.on && q.g === 0) q.c = R() < 0.5 ? '#7ff0ff' : '#c05cff';
    drawConfetti(dt);
    void bar;
  }

  // ------------------------------------------------------------ COUNTDOWN shared: digits
  const CD = { launched: false };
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
  function drawDigits(rem, cfg) {
    const red = rem <= 10, str = fmtRemaining(rem), C = str.length > 5 ? cfg.Cs : cfg.C, toks = str.split('');
    const gD = Math.round(C * 0.7), gC = Math.round(C * 1.2);
    let wTot = 0;
    toks.forEach((ch, i) => { wTot += (ch === ':' ? C : 6 * C) + (i < toks.length - 1 ? (ch === ':' || toks[i + 1] === ':' ? gC : gD) : 0); });
    let x = cfg.cx0 != null ? cfg.cx0 + Math.round((cfg.cw - wTot) / 2) : Math.round(cfg.mid - wTot / 2);
    const y = cfg.y + (C === cfg.C ? 0 : cfg.dy);
    toks.forEach((ch, i) => {
      const img = digitImg(ch, C, red);
      if (ch === ':') { ctx.drawImage(img, x, y + 3 * C); ctx.drawImage(img, x, y + 6 * C); }
      else ctx.drawImage(img, x, y);
      x += (ch === ':' ? C : 6 * C) + (i < toks.length - 1 ? (ch === ':' || toks[i + 1] === ':' ? gC : gD) : 0);
    });
  }
  function progressBar(rem, total, x0, y, n, step, w, h) {
    const red = rem <= 10, prog = cl(1 - rem / total, 0, 1), lit = Math.floor(prog * n + 0.0001);
    for (let i = 0; i < n; i++) { ctx.fillStyle = i < lit ? (red ? '#e8434f' : '#ffc85a') : '#1c2752'; ctx.fillRect(x0 + i * step, y, w, h); }
  }

  // ------------------------------------------------------------ COUNTDOWN: rocket on the launch tower (awards)
  let RK = null, TOWER = null, GLOW = null;
  const PAD_TOP = 141, RK_X = 8, TW_X = 43, TW_Y = 28;
  function bakeTower() {
    const w = 14, h = PAD_TOP - TW_Y + 1, g = new ART.Grid(w, h);
    // legs: lit left edge, shaded right edge
    for (let y = 0; y < h; y++) { g.set(0, y, '#6a78ac'); g.set(1, y, '#3a4570'); g.set(12, y, '#4a5580'); g.set(13, y, '#222b50'); }
    // lattice between the legs: horizontals every 8 rows, alternating diagonals
    for (let y = 8; y < h - 2; y += 8) {
      for (let x = 2; x <= 11; x++) g.set(x, y, '#4a5580');
      for (let k = 0; k < 7; k++) { g.set(2 + Math.round(k * 9 / 7), y + 1 + k, '#3a4570'); g.set(11 - Math.round(k * 9 / 7), y + 1 + k, ((y / 8) | 0) % 2 ? '#2a3358' : '#3a4570'); }
    }
    // service platforms with railings
    for (let y = 22; y < h - 8; y += 26) {
      for (let x = -0; x < w; x++) { g.set(x, y, '#9aa7cc'); g.set(x, y + 1, '#55608a'); }
      for (let x = 0; x < w; x += 3) for (let k = 1; k <= 3; k++) g.set(x, y - k, '#4a5580');
      for (let x = 0; x < w; x++) g.set(x, y - 3, '#7b88ad');
    }
    // cable bundle down the right leg and the mast
    for (let y = 4; y < h - 2; y++) if (y % 3) g.set(11, y, '#141a33');
    for (let y = 0; y < 8; y++) g.set(6, y - 0, '#9aa7cc');
    // floodlights near the top
    g.set(1, 10, '#fff0b8'); g.set(2, 10, '#fff0b8'); g.set(0, 10, '#7b88ad');
    return g.render();
  }
  function bakeGlow() {
    const w = 78, h = 34, c = ART.mkc(w, h), x = c.getContext('2d');
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const dx = (i - w / 2) / (w / 2), dy = (j - h + 2) / (h - 2), d = Math.sqrt(dx * dx + dy * dy * 1.7);
      const a = 1 - d; if (a <= 0) continue;
      const thr = bay(i, j), lvl = a > 0.66 ? 3 : a > 0.38 ? 2 : 1;
      if (a * 1.25 > thr) { x.fillStyle = ['#', '#7a2a1a', '#d9552a', '#ffa04a'][lvl]; x.fillRect(i, j, 1, 1); }
    }
    return c;
  }
  function countdownInit() {
    bg.cStars = makeStars(30, 21);
    RK = ART.get('rocket'); TOWER = bakeTower(); GLOW = bakeGlow();
  }
  function flame(cx, y0, len, tt, hw0) {
    for (let i = 0; i < len; i++) {
      const k = i / len, hw = Math.max(0, hw0 * Math.pow(1 - k, 0.75) * (1 + 0.14 * Math.sin(tt * 40 + i * 0.9)) + (i < 2 ? 1 : 0));
      const r = Math.round(hw);
      for (let x = -r; x <= r; x++) {
        const d = r === 0 ? 0 : Math.abs(x) / (r + 0.5);
        if (d > 0.8 && ((x + i + Math.floor(tt * 30)) & 1)) continue;
        let c = d < 0.28 && k < 0.5 ? '#ffffff' : d < 0.5 && k < 0.7 ? '#fff0b8' : d < 0.72 ? '#ffc85a' : k < 0.75 ? '#ff8a3a' : '#d9452f';
        if (i % 7 === 3 && d < 0.3) c = '#ffffff';
        ctx.fillStyle = c; ctx.fillRect(cx + x, y0 + i, 1, 1);
      }
    }
  }
  const ARM_Y = [27, 47, 66], ARM_AT = [14, 7, 3];
  // 'Head to the room' arrows marching to the right (both countdowns, after T-0)
  function chevrons(tt, y, x0, x1) {
    const step = 20, off = (tt * 26) % step;
    for (let x = x0 - step + off; x < x1; x += step) {
      const a = cl((x - x0) / 24, 0, 1) * cl((x1 - x) / 24, 0, 1); if (a <= 0) continue;
      ctx.globalAlpha = a;
      for (let k = 0; k < 9; k++) { const dx = k <= 4 ? k : 8 - k; fr(x + dx * 2, y + k, 2, 1, k % 2 ? '#ffc85a' : '#fff0b8'); fr(x + dx * 2 + 4 - 2, y + k, 1, 1, '#c4752e'); }
    }
    ctx.globalAlpha = 1;
  }
  function countdownFrame(dt, tt, remaining, go) {
    stars(bg.cStars, tt, [62, 6, 160, 30]);
    ctx.fillStyle = '#1a2552';
    for (let y = 10; y < H; y += 12) for (let x = 76; x < W; x += 12) ctx.fillRect(x, y, 1, 1);
    const rem = remaining == null ? 600 : remaining;
    if (!go) drawDigits(rem, { C: 6, Cs: 4, dy: 10, y: 34, cx0: 78, cw: 172 }); else chevrons(tt, 108, 74, 240);
    // --- pad: slab, flame trench, clamps
    ctx.fillStyle = '#16214d'; ctx.fillRect(2, PAD_TOP + 6, W - 4, 1);
    fr(2, PAD_TOP, 62, 6, '#2a3358'); fr(2, PAD_TOP, 62, 1, '#6a78ac'); fr(2, PAD_TOP + 1, 62, 1, '#4a5580'); fr(2, PAD_TOP + 5, 62, 1, '#1a2147');
    fr(13, PAD_TOP + 1, 22, 5, '#0b1030');
    for (let x = 14; x < 35; x += 3) fr(x, PAD_TOP + 2, 1, 4, '#141a33');
    // engine glow ramps up over the last 10 s
    const I = cl((10 - rem) / 10, 0, 1) * (remaining == null ? 0 : 1) * (go ? 0 : 1);
    if (I > 0) { ctx.globalAlpha = 0.12 + 0.55 * I; ctx.drawImage(GLOW, 24 - 39, PAD_TOP - 30); ctx.globalAlpha = 1; }
    // --- tower
    ctx.drawImage(TOWER, TW_X, TW_Y);
    fr(TW_X + 6, TW_Y - 2, 1, 2, '#9aa7cc');
    fr(TW_X + 6, TW_Y - 4, 2, 2, Math.floor(tt * 1.2) % 2 ? '#ff5a66' : '#5a1a2a');
    // --- rocket position
    let rx = RK_X, ry = PAD_TOP - RK.H;
    if (remaining != null && rem <= 2.6 && rem > 0) rx += (Math.floor(tt * 30) % 2);
    let flying = false;
    if (rem <= 0) { const u = -rem; ry -= 0.5 * 70 * u * u; CD.launched = true; flying = true; }
    ry = Math.round(ry);
    // --- umbilical arms retract before ignition
    ARM_Y.forEach((ay, i) => {
      const f = remaining == null ? 0 : cl((ARM_AT[i] - rem) / 0.9, 0, 1);
      const x1 = RK_X + RK.CX + 9 + 1, len = Math.round((TW_X - x1) * (1 - f)), y = PAD_TOP - RK.H + ay;
      if (len <= 0) return;
      const xs = TW_X - len;
      fr(xs, y, len, 1, '#6a78ac'); fr(xs, y + 1, len, 1, '#3a4570'); fr(xs, y + 2, len, 1, '#2a3358');
      for (let x = xs + 1; x < TW_X; x += 2) fr(x, y + 1, 1, 1, '#4a5580');
      fr(xs - 1, y - 1, 2, 5, '#9aa7cc'); fr(xs - 1, y + 3, 2, 1, '#55608a'); fr(xs - 1, y - 1, 1, 1, '#ffffff');
      if (f < 1 && Math.floor(tt * 2) % 2) fr(xs - 1, y - 2, 1, 1, '#ff7b84');
      // hose with a gentle sag
      for (let x = xs; x < TW_X; x++) { const sag = Math.round(Math.sin((x - xs) / Math.max(1, len) * Math.PI) * 3); fr(x, y + 3 + sag, 1, 1, '#55608a'); }
    });
    // --- venting LOX vapour from the rocket's flank
    if (!flying && R() < dt * 9) { const vy = RK.ventY[(R() * 2) | 0]; addPuff({ x: rx + RK.leftX - 1, y: ry + vy, vx: -(6 + R() * 8), vy: -(2 + R() * 4), r0: 1, r1: 2 + (R() * 2 | 0), life: 1.6 + R() * 1.2, ramp: 0, rise: -3 }); }
    if (!flying && R() < dt * 5) addPuff({ x: rx + RK.CX + (R() - 0.5) * 10, y: PAD_TOP + 1, vx: (R() - 0.5) * 8, vy: -(1 + R() * 3), r0: 1, r1: 3, life: 1.8, ramp: 2, rise: -2 });
    // --- ignition: flame, ground fire and smoke
    if (remaining != null && rem <= 2.6 && rem > -7) {
      const power = cl((2.6 - rem) / 1.2, 0.4, 1), cx = rx + RK.CX;
      if (!flying) {
        flame(cx, PAD_TOP + 1, 5, tt, 5);
        for (let k = 0; k < 4; k++) { const L = Math.round(8 + 16 * power + Math.sin(tt * 30 + k) * 2); ctx.fillStyle = k < 2 ? '#ffc85a' : '#ff8a3a'; ctx.fillRect(cx - 4 - L, PAD_TOP - 1 + (k >> 1) * 0 - (k % 2), L, 1); ctx.fillRect(cx + 4, PAD_TOP - 1 - (k % 2), L, 1); }
      } else flame(cx, ry + RK.H - 1, Math.round(18 + 18 * cl(-rem / 1.4, 0, 1)), tt, 6);
      if (R() < dt * 60) addPuff({ x: cx + (R() - 0.5) * 10, y: PAD_TOP - 1, vx: (R() < 0.5 ? -1 : 1) * (14 + R() * 30), vy: -(1 + R() * 4), r0: 2, r1: 6 + (R() * 3 | 0), life: 2.4 + R() * 1.2, ramp: 1, rise: -2, drag: 0.985 });
      if (flying && R() < dt * 50) addPuff({ x: cx + (R() - 0.5) * 6, y: ry + RK.H + 4, vx: (R() - 0.5) * 14, vy: 10 + R() * 8, r0: 2, r1: 5, life: 1.6, ramp: 1, drag: 0.97 });
      if (!flying && R() < dt * 40) addPuff({ x: cx + (R() - 0.5) * 8, y: PAD_TOP - 2, vx: (R() - 0.5) * 60, vy: -(R() * 14), r0: 1, r1: 1, life: 0.5, ramp: 1 });
    }
    ctx.drawImage(RK.canvas, rx, ry);
    drawPuffs(dt);
  }
  function updateChecklist(rem) {
    if (kind !== 'countdown') return;
    const items = textEl.querySelectorAll('.h-check li');
    items.forEach((li) => {
      const go = rem <= +li.dataset.go;
      if (li._go !== go) { li._go = go; li.classList.toggle('go', go); li.lastChild.textContent = go ? 'GO' : 'WAIT'; }
    });
  }

  // ------------------------------------------------------------ MDTF COUNTDOWN: A340 on the runway, rotating at T-0
  let AIR = null, BGJET = null; const airFrames = {};
  const RWY_Y = 136, PL_X0 = 2, ROLL = 14, X_ROT = 40;
  function airFrame(gr) { const k = Math.round(gr * 8) / 8; return airFrames[k] || (airFrames[k] = ART.a340Frame(AIR, k)); }
  function mdtfcountInit() { bg.pStars = makeStars(46, 31); AIR = ART.get('a340'); bg.apron = bakeApron(); BGJET = bakeBgJet(); }
  // distant airport: hills, terminal, control tower, floodlight masts, antenna (baked once, behind everything; the lights are live)
  function bakeApron() {
    const c = ART.mkc(W, H), x = c.getContext('2d'), r = rng(5);
    const f = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
    let hy = 124;
    for (let px = 0; px < W; px++) { hy += (r() < 0.25 ? (r() < 0.5 ? -1 : 1) : 0); hy = cl(hy, 118, 130); f(px, hy, 1, RWY_Y - hy, '#0e1538'); if (bay(px, hy) < 0.5) f(px, hy - 1, 1, 1, '#0e1538'); }
    f(160, 120, 54, 16, '#141c48'); f(160, 120, 54, 1, '#2a3358'); f(158, 119, 58, 1, '#3a4570');
    for (let px = 163; px < 212; px += 4) { f(px, 124, 3, 2, ((px * 7) % 5 < 3) ? '#ffc85a' : '#2a3358'); f(px, 129, 3, 2, ((px * 3) % 7 < 3) ? '#ffe08a' : '#222b50'); }
    f(172, 104, 1, 15, '#3a4570'); f(170, 112, 5, 1, '#3a4570');                 // terminal antenna
    f(224, 100, 4, 36, '#1a2147'); f(224, 100, 1, 36, '#2a3358'); f(220, 92, 12, 6, '#222b50'); f(219, 91, 14, 1, '#4a5580'); f(220, 98, 12, 1, '#141a33');
    for (let px = 221; px < 231; px += 3) f(px, 94, 2, 2, '#7ff0ff');
    f(225, 84, 1, 7, '#55608a');
    for (const mx of [140, 244]) { f(mx, 104, 1, 32, '#2a3358'); f(mx - 3, 102, 7, 2, '#3a4570'); for (let k = 0; k < 3; k++) f(mx - 3 + k * 3, 104, 1, 1, '#fff0b8'); }
    f(104, 112, 1, 22, '#2a3358'); f(102, 114, 5, 1, '#2a3358');                 // far antenna (clear of the climb-out)
    f(198, 117, 1, 19, '#9aa7cc');                                                  // windsock pole
    for (let px = 130; px < 250; px++) for (let y = 132; y < RWY_Y; y++) if (bay(px, y) < 0.12) f(px, y, 1, 1, '#3a3350');
    return c;
  }
  // a small narrow-body taxiing in the distance (nose to the left), 34 x 13
  function bakeBgJet() {
    const g = new ART.Grid(34, 13);
    const body = [ART.WH[0], ART.WH[1], ART.WH[2], ART.WH[3]];
    for (let x = 1; x <= 31; x++) {
      const e = x < 4 ? 4 - x : x > 28 ? (x - 28) : 0;
      for (let j = 0; j < 4; j++) { if (j === 0 && e) continue; g.set(x, 6 + j - (x > 28 ? Math.round((x - 28) * 0.7) : 0), body[j]); }
    }
    for (let x = 3; x <= 27; x += 2) g.set(x, 7, '#6a78ac');                          // windows
    g.set(1, 7, '#64a0e0'); g.set(2, 7, '#64a0e0');
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6 - y * 0.5; x++) g.set(27 + x - Math.round(y * 0.0) + Math.round(y * 0.8), 5 - y, y < 2 ? ART.RD[1] : ART.RD[2]); // fin
    for (let x = 12; x <= 20; x++) g.set(x, 10, body[3]); for (let x = 14; x <= 19; x++) g.set(x, 11, ART.ST[3]);  // wing
    g.set(12, 11, ART.ST[4]); g.set(13, 11, ART.ST[4]); g.set(13, 12, ART.ST[5]);        // engine
    g.set(5, 10, '#222b50'); g.set(5, 11, '#141a33'); g.set(17, 12, '#141a33'); g.set(18, 12, '#141a33');
    return g.render();
  }
  function planeState(rem) {
    if (rem == null || rem > ROLL) return { x: PL_X0, h: 0, pitch: 0, gr: 0, roll: 0, air: false, u: 0 };
    if (rem > 0) { const u = ROLL - rem, a = (X_ROT - PL_X0) * 2 / (ROLL * ROLL); return { x: PL_X0 + 0.5 * a * u * u, h: 0, pitch: 0, gr: 0, roll: a * u, air: false, u: 0 }; }
    const u = -rem, v0 = (X_ROT - PL_X0) * 2 / ROLL, a2 = 24;
    const x = X_ROT + v0 * u + 0.5 * a2 * u * u;
    const pitch = 0.2 * cl(u / 1.1, 0, 1) * (1 - 0.1 * cl((u - 2.5) / 2, 0, 1));
    const lift = cl((u - 0.65) / 2.6, 0, 1.4);
    return { x, h: 36 * Math.pow(lift, 1.4), pitch, gr: cl((u - 1.5) / 1.2, 0, 1), roll: v0 + a2 * u, air: u > 0.65, u };
  }
  // follow-me car (pointing right) and baggage tug with two carts
  function followMe(x, y, dir, tt) {
    const f = (dx, dy, w, h, c) => { const px = dir > 0 ? x + dx : x + 9 - dx - w + 1; fr(px, y + dy, w, h, c); };
    f(0, 2, 10, 3, '#ffc85a'); f(0, 2, 10, 1, '#fff0b8'); f(0, 4, 10, 1, '#c4752e');
    f(2, 0, 5, 2, '#ffc85a'); f(3, 0, 3, 1, '#7ff0ff'); f(3, 1, 3, 1, '#3a4a7a');
    f(2, 5, 2, 1, '#0b1030'); f(7, 5, 2, 1, '#0b1030');
    const on = Math.floor(tt * 4) % 2; f(4, -1, 2, 1, on ? '#ffa04a' : '#7a4a1a');
    if (on) { ctx.globalAlpha = 0.3; fr(x + 2, y - 3, 7, 3, '#ffa04a'); ctx.globalAlpha = 1; }
    ctx.globalAlpha = 0.28; for (let i = 0; i < 6; i++) fr(dir > 0 ? x + 10 + i : x - 1 - i, y + 3, 1, 1 + (i < 3 ? 1 : 0), '#fff0b8'); ctx.globalAlpha = 1;
  }
  function baggage(x, y, dir) {
    const cols = ['#e8434f', '#64a0e0', '#ffc85a', '#3fbf7f', '#c8d3f2'];
    const f = (dx, dy, w, h, c) => { const px = dir > 0 ? x + dx : x + 27 - dx - w + 1; fr(px, y + dy, w, h, c); };
    f(0, 1, 7, 4, '#4a5a90'); f(0, 1, 7, 1, '#7b88ad'); f(1, 0, 3, 1, '#55608a'); f(4, 0, 2, 1, '#1a2147'); f(1, 5, 2, 1, '#0b1030'); f(5, 5, 2, 1, '#0b1030');
    for (const cx of [8, 18]) {
      f(cx, 3, 9, 1, '#55608a'); f(cx + 1, 4, 1, 2, '#0b1030'); f(cx + 7, 4, 1, 2, '#0b1030');
      for (let i = 0; i < 3; i++) f(cx + 1 + i * 3, 1 + (i % 2 ? 0 : 1), 2, 2 - (i % 2 ? 0 : 0), cols[(cx + i) % 5]);
      f(cx - 1, 4, 1, 1, '#7b88ad');
    }
  }
  function blinkRed(x, y, on) { fr(x, y, 1, 1, on ? '#ff5a66' : '#5a1a2a'); if (on) { ctx.globalAlpha = 0.28; fr(x - 1, y - 1, 3, 3, '#ff5a66'); ctx.globalAlpha = 1; } }
  function mdtfcountFrame(dt, tt, remaining, go) {
    stars(bg.pStars, tt, [36, 2, 218, 24]);
    const rem = go ? -100 : remaining == null ? 600 : remaining;
    ctx.drawImage(bg.apron, 0, 0);
    // --- the airport lives
    const ph = tt % 1.6;
    // control tower: radar bar + rotating beacon (white / green flashes), tower and mast obstruction lights
    const ra = tt * 3.2, rw = 1 + Math.round(Math.abs(Math.cos(ra)) * 5), rcx = 225 + Math.round(Math.sin(ra) * 1.5);
    fr(rcx - rw, 89, rw * 2 + 1, 1, '#9aa7cc'); fr(rcx - rw, 88, Math.max(1, rw - 1) * 2 + 1, 1, '#55608a'); fr(225, 90, 1, 1, '#55608a');
    const bw = ph < 0.18, bg2 = ph > 0.8 && ph < 0.98;
    fr(224, 82, 3, 2, bw ? '#ffffff' : bg2 ? '#3fe08a' : '#3a4570');
    if (bw || bg2) { const sweepX = bw ? -1 : 1; ctx.globalAlpha = 0.5; fr(225 - 2, 82, 5, 2, bw ? '#ffffff' : '#3fe08a'); ctx.globalAlpha = 0.18; fr(225 + sweepX * 10 - (sweepX < 0 ? 0 : 0), 82, 12, 2, bw ? '#ffffff' : '#3fe08a'); ctx.globalAlpha = 1; }
    const ob = Math.floor(tt * 1.25) % 2 === 0;
    blinkRed(225, 80, ob); blinkRed(140, 101, !ob); blinkRed(244, 101, !ob); blinkRed(172, 103, ob); blinkRed(172, 111, ob); blinkRed(104, 111, !ob);
    // windsock
    for (let i = 0; i < 5; i++) {
      const sx = 197 - i * 3, hgt = 4 - (i > 2 ? 1 : 0) - (i > 3 ? 1 : 0), droop = Math.round(Math.sin(tt * 2.4 - i * 0.9) * 0.8 + i * 0.4);
      fr(sx - 2, 118 + droop, 3, hgt, i % 2 ? '#f4f8ff' : '#e8434f');
    }
    fr(197, 117, 2, 1, '#c8d3f2');
    // approach-light "rabbit" running towards the runway threshold, with its crossbars
    for (let i = 0; i < 15; i++) {
      const lx = 132 + i * 8, on = (i + Math.floor(tt * 14)) % 15 === 0, on2 = (i + Math.floor(tt * 14)) % 15 === 1;
      if (i % 3 === 0) fr(lx - 2, 133, 5, 1, '#3a4570');
      fr(lx, 132, 1, 1, on ? '#ffffff' : on2 ? '#c8d3f2' : '#4a5580');
      if (on) { ctx.globalAlpha = 0.3; fr(lx - 2, 131, 5, 3, '#fff0b8'); ctx.globalAlpha = 1; }
    }
    // a small jet taxiing slowly in the distance
    const jx = 280 - ((tt * 3.3 + 20) % 340);
    ctx.globalAlpha = 0.85; ctx.drawImage(BGJET, Math.round(jx), 120); ctx.globalAlpha = 1;
    { const jf = Math.floor(tt * 2) % 2, jx2 = Math.round(jx); fr(jx2 + 13, 11 + 120, 1, 1, '#ff5a66'); fr(jx2 + 19, 11 + 120, 1, 1, '#3fe08a'); if (jf) fr(jx2 + 31, 5 + 120, 1, 1, '#ffffff'); if ((Math.floor(tt * 3) % 4) === 0) fr(jx2 + 16, 5 + 120, 1, 1, '#ff5a66'); }
    // service vehicles on the apron road: follow-me car, then a baggage train coming back
    const cyc = (tt + 11) % 50;
    if (cyc < 23) followMe(Math.round(-14 + cyc * 12.4), RWY_Y - 7, 1, tt);
    else if (cyc >= 25 && cyc < 49) baggage(Math.round(262 - (cyc - 25) * 12.2), RWY_Y - 7, -1);
    if (!go) drawDigits(rem, { C: 5, Cs: 3, dy: 8, y: 28, mid: 127 }); else chevrons(tt, 108, 24, 234);
    // runway
    fr(0, RWY_Y, W, 14, '#16214d'); fr(0, RWY_Y, W, 1, '#2a3358'); fr(0, RWY_Y + 13, W, 1, '#0b1030');
    for (let x = 0; x < W; x += 1) if (bay(x, RWY_Y + 4) < 0.18) fr(x, RWY_Y + 3 + (x * 7 % 5), 1, 1, '#1d2a5c');
    for (let x = 0; x < W; x += 22) fr(x, RWY_Y + 7, 12, 1, '#c8d3f2');
    // edge lights: chase towards the plane
    for (let x = 6, i = 0; x < W; x += 12, i++) {
      const lit = (Math.floor(tt * 6) + i) % 4 === 0;
      fr(x, RWY_Y - 1, 2, 2, lit ? '#fff0b8' : '#8a6a3a'); if (lit) { ctx.globalAlpha = 0.25; fr(x - 1, RWY_Y - 2, 4, 4, '#ffc85a'); ctx.globalAlpha = 1; }
      fr(x, RWY_Y + 14, 2, 1, lit ? '#ffc85a' : '#4a3a24');
    }
    // threshold bars + PAPI (red/white)
    for (let k = 0; k < 5; k++) fr(2 + k * 3, RWY_Y + 3, 2, 8, '#9aa7cc');
    for (let k = 0; k < 4; k++) fr(150 + k * 7, RWY_Y + 16, 3, 2, k < 2 ? '#ff5a66' : '#f4f8ff');
    // plane
    const st = planeState(go ? null : rem === 600 ? null : rem);
    const gone = go || (remaining != null && st.x > W + 6);
    if (!gone) {
      const gx = Math.round(st.x), top = RWY_Y - AIR.ground - Math.round(st.h);
      const spr = airFrame(st.gr), tn = Math.tan(st.pitch), piv = AIR.pivotX;
      const tp = (x, y) => [Math.round(gx + x), Math.round(top + y - (x - piv) * tn)];
      if (remaining != null && rem <= ROLL && !st.air && st.roll > 3 && R() < dt * (6 + st.roll * 0.5)) addPuff({ x: gx + 96 + R() * 10, y: RWY_Y - 1, vx: -(4 + R() * 6) - st.roll * 0.4, vy: -(R() * 3), r0: 1, r1: 2 + (R() * 2 | 0), life: 1.1, ramp: 2, rise: -2 });
      if (remaining != null && rem <= ROLL) for (const [ex, ey] of AIR.engines.slice(0, 2)) { const [px, py] = tp(ex - 2, ey); if (R() < dt * 26) addPuff({ x: px, y: py, vx: -(14 + R() * 12), vy: (R() - 0.5) * 2, r0: 1, r1: 2, life: 0.55, ramp: 1, drag: 0.95 }); }
      if (st.air) for (const [ex, ey] of AIR.engines) { if (R() < dt * 34) { const [px, py] = tp(ex - 1, ey); addPuff({ x: px, y: py, vx: -(2 + R() * 3), vy: 0.4, r0: 1, r1: 2, life: 3.4, ramp: 0, drag: 0.995 }); } }
      drawPuffs(dt);
      ART.drawPitched(ctx, spr, gx, top, st.pitch, piv);
      // anti-collision lights
      const B = AIR.beacons;
      if (Math.floor(tt * 1.5) % 2) { const [bx, by] = tp(B.top[0], B.top[1]); fr(bx, by, 1, 1, '#ff5a66'); const [cx2, cy2] = tp(B.belly[0], B.belly[1]); fr(cx2, cy2, 1, 1, '#ff5a66'); }
      if (Math.floor(tt * 2.2) % 4 === 0) { const [sx, sy] = tp(B.tail[0], B.tail[1]); fr(sx, sy, 2, 1, '#ffffff'); const [wx, wy] = tp(B.wingtip[0], B.wingtip[1]); fr(wx, wy, 1, 1, '#ffffff'); }
      if (remaining != null && rem <= 2) { for (const [ex, ey] of AIR.engines.slice(0, 2)) { const [px, py] = tp(ex - 3, ey); ctx.globalAlpha = 0.5; fr(px - 1, py - 1, 3, 3, '#ffa04a'); ctx.globalAlpha = 1; } }
    } else drawPuffs(dt);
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
  const T = (CFG.texts || {});
  const RM = CFG.rooms || {};
  const roomOf = (k) => (k === 'awards' || k === 'countdown') ? RM.awards : RM.mdtf;
  const cfgOf = (k) => (k === 'awards' || k === 'countdown') ? (CFG.awards || {}) : (CFG.mdtf || {});
  const ARTIST = () => CFG.artist || 'MDTF';
  const dot = (room) => room ? ' · ' + room : '';
  function buildText(k) {
    textEl.textContent = '';
    textEl.className = 'hero-text k-' + k;
    if (k === 'awards' || k === 'mdtf') {
      const live = mk('div', 'h-live'); live.append(mk('i'), k === 'mdtf' ? 'Live on stage' : 'Live now'); if (roomOf(k)) live.append(mk('b', 'h-rm', roomOf(k)));
      textEl.append(live);
      if (k === 'awards') textEl.append(mk('div', 'h-title', 'Teaching Award'), mk('div', 'h-sub', 'The ceremony is on' + (RM.awards ? ' in ' + RM.awards : '') + '. Cheer for the winners!'));
      else textEl.append(mk('div', 'h-name', 'Mike Digs The Funk'), mk('div', 'h-sub', 'On the decks: ' + ARTIST()));
      textEl.setAttribute('aria-label', (k === 'awards' ? 'Teaching Award, live now' : ARTIST() + ' (Mike Digs The Funk), live on stage') + dot(roomOf(k)));
    } else if (k === 'countdown' || k === 'mdtfcount') {
      const cfg = cfgOf(k), lead = cfg.leadMinutes == null ? 2 : cfg.leadMinutes, rm = roomOf(k);
      const note = rm && lead > 0 ? 'At zero, head to ' + rm + ' · ' + (k === 'countdown' ? 'starts ' : 'show starts ') + cfg.time : (cfg.time ? 'Starts ' + cfg.time : '');
      if (k === 'countdown') {
        textEl.append(mk('div', 'h-kick', 'Mission control · Teaching Award'), mk('div', 'h-tm', 'T-minus'), mk('div', 'h-title', 'to the Teaching Award'), mk('div', 'h-note', note));
        const ul = mk('ul', 'h-check');
        for (const [label, go] of [['Trophy polished', 720], ['Spotlights armed', 480], ['Confetti loaded', 240], ['Host on stage', 90]]) {
          const li = mk('li'); li.dataset.go = go; li.append(mk('span', 'lbl', label), mk('b', null, 'WAIT')); ul.append(li);
        }
        textEl.append(ul);
      } else textEl.append(mk('div', 'h-kick', 'Showtime · ' + ARTIST()), mk('div', 'h-tm', rm && lead > 0 ? 'T-minus · head to ' + rm + ' at zero' : 'T-minus'), mk('div', 'h-title', 'until ' + ARTIST() + ' takes the stage'));
    }
  }
  // after T-0 (and the liftoff / takeoff): "Head to HSxx now" until the start time
  let goSub = null, goSubTxt = '';
  function buildGo(k) {
    const rm = roomOf(k) || 'the room';
    textEl.textContent = '';
    textEl.className = 'hero-text k-' + k + ' go';
    goSub = mk('div', 'h-gosub'); goSubTxt = '';
    textEl.append(mk('div', 'h-kick', k === 'countdown' ? 'Mission control · Teaching Award' : 'Showtime · ' + ARTIST()), mk('div', 'h-room', rm), mk('div', 'h-title', 'Head to ' + rm + ' now'), goSub);
    textEl.dataset.go = '1';
  }
  function updateGo(k, untilStart) {
    const s = (k === 'countdown' ? 'The Teaching Award starts' : ARTIST() + ' takes the stage') + ' in ' + fmtRemaining(untilStart);
    if (s !== goSubTxt) { goSubTxt = s; goSub.textContent = s; }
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
      textEl.dataset.go = ''; bg.tr = null;
      buildText(k);
      if (k === 'awards') awardsEnter();
      if (k === 'awards' || k === 'mdtf') { flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go'); }
      CD.launched = false; puffs.length = 0;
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
  function frame(dt, remaining, info) {
    t += dt; heroT += dt;
    if (pending !== null && performance.now() >= swapAt) { const k = pending; pending = null; enter(k); }
    const eqOn = body.dataset.mode === 'dj' && body.dataset.slide !== 'menu';   // the menu slides need the whole panel
    eq.style.opacity = eqOn ? '1' : '0';
    eqFrame(t, eqOn);
    if (!drawKind) return;
    ctx.clearRect(0, 0, W, H);
    if (drawKind === 'awards') awardsFrame(dt, heroT);
    else if (drawKind === 'mdtf') mdtfFrame(dt, heroT);
    else if (drawKind === 'countdown' || drawKind === 'mdtfcount') {
      const go = !!(info && info.go) && kind === drawKind && pending === null;
      if (go && textEl.dataset.go !== '1') buildGo(drawKind);
      else if (!go && textEl.dataset.go === '1') { buildText(drawKind); textEl.dataset.go = ''; }
      if (drawKind === 'countdown') { countdownFrame(dt, heroT, remaining, go); if (!go) updateChecklist(remaining == null ? 600 : remaining); }
      else mdtfcountFrame(dt, heroT, remaining, go);
      if (go) updateGo(drawKind, info.untilStart);
    }
  }
  function init() {
    hero = $('hero'); cv = $('heroArt'); body = document.body; textEl = $('heroText'); eq = $('eq'); flashEl = $('flash'); wrap = $('heroBody');
    ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    cv.width = W; cv.height = H; cv.style.width = W * 4 + 'px'; cv.style.height = H * 4 + 'px';
    eq.width = EQ_N * 5 - 1; eq.height = EQ_H; eqx = eq.getContext('2d');
    eq.style.width = eq.width * 4 + 'px'; eq.style.height = EQ_H * 4 + 'px';
    awardsInit(); mdtfInit(); countdownInit(); mdtfcountInit();
    body.dataset.mode = 'normal';
  }
  window.Modes = { init, set, frame, fmtRemaining, get kind() { return kind; } };
})();
