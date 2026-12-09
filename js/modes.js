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
    // DJ: head, torso, arms (scratching)
    const bob = beat > 0.6 ? 1 : 0, rimA = BEAMC[(Math.floor(tt / 3)) % BEAMC.length], rimB = BEAMC[(Math.floor(tt / 3) + 1) % BEAMC.length];
    for (let y = 79; y <= 101; y++) {
      const hw = Math.round(13.5 - (y - 79) * 0.2 + (y < 83 ? -((83 - y) * 1.2) : 0));
      fr(127 - hw, y + bob, hw * 2 + 1, 1, y < 90 ? '#1a2147' : '#141a33');
      fr(127 - hw, y + bob, 1, 1, rimA); fr(127 + hw, y + bob, 1, 1, rimB);
    }
    fr(124, 77 + bob, 7, 3, '#141a33');                                       // neck / collar
    disc(127, 71 + bob, 4, '#8a5a47'); disc(126, 70 + bob, 3, '#c98663'); fr(125, 72 + bob, 5, 1, '#8a5a47');
    fr(123, 67 + bob, 9, 2, '#141a33'); fr(124, 66 + bob, 7, 1, '#141a33');   // cap
    fr(122, 68 + bob, 11, 1, '#e8434f');                                      // headphone band
    fr(121, 69 + bob, 2, 5, '#e8434f'); fr(132, 69 + bob, 2, 5, '#9e2236'); fr(121, 69 + bob, 1, 1, '#ff7b84');
    const sw = Math.round(Math.sin(tt * 6.3) * 3), sw2 = Math.round(Math.sin(tt * 5.1 + 1) * 2);
    // left arm to the left deck (scratch), right arm to the mixer / right deck
    thick(116, 82 + bob, 108, 91, '#1a2147', 3); thick(108, 91, 97 + sw, 99, '#1a2147', 3); fr(95 + sw, 98, 4, 3, '#c98663');
    thick(138, 82 + bob, 146, 91, '#141a33', 3); thick(146, 91, 150 + sw2, 99, '#141a33', 3); fr(149 + sw2, 98, 4, 3, '#8a5a47');
    fr(115, 82 + bob, 1, 3, rimA);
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
  function countdownFrame(dt, tt, remaining) {
    stars(bg.cStars, tt);
    ctx.fillStyle = '#1a2552';
    for (let y = 10; y < H; y += 12) for (let x = 76; x < W; x += 12) ctx.fillRect(x, y, 1, 1);
    const rem = remaining == null ? 600 : remaining;
    drawDigits(rem, { C: 6, Cs: 4, dy: 10, y: 30, cx0: 78, cw: 172 });
    progressBar(rem, 900, 74, 117, 34, 5, 4, 3);
    // --- pad: slab, flame trench, clamps
    ctx.fillStyle = '#16214d'; ctx.fillRect(2, PAD_TOP + 6, W - 4, 1);
    fr(2, PAD_TOP, 62, 6, '#2a3358'); fr(2, PAD_TOP, 62, 1, '#6a78ac'); fr(2, PAD_TOP + 1, 62, 1, '#4a5580'); fr(2, PAD_TOP + 5, 62, 1, '#1a2147');
    fr(13, PAD_TOP + 1, 22, 5, '#0b1030');
    for (let x = 14; x < 35; x += 3) fr(x, PAD_TOP + 2, 1, 4, '#141a33');
    // engine glow ramps up over the last 10 s
    const I = cl((10 - rem) / 10, 0, 1) * (remaining == null ? 0 : 1);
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
    if (remaining != null && rem <= 2.6) {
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
    const tm = textEl.querySelector('.h-tm');
    if (tm) tm.classList.toggle('red', rem <= 10);
  }

  // ------------------------------------------------------------ MDTF COUNTDOWN: A340 on the runway, rotating at T-0
  let AIR = null; const airFrames = {};
  const RWY_Y = 136, PL_X0 = 4, ROLL = 14, X_ROT = 92;
  function airFrame(gr) { const k = Math.round(gr * 8) / 8; return airFrames[k] || (airFrames[k] = ART.a340Frame(AIR, k)); }
  function mdtfcountInit() { bg.pStars = makeStars(46, 31); AIR = ART.get('a340'); bg.apron = bakeApron(); }
  // distant airport: hills, terminal, control tower and floodlight masts (baked once, behind the plane)
  function bakeApron() {
    const c = ART.mkc(W, H), x = c.getContext('2d'), r = rng(5);
    const f = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
    let hy = 124;
    for (let px = 0; px < W; px++) { hy += (r() < 0.25 ? (r() < 0.5 ? -1 : 1) : 0); hy = cl(hy, 118, 130); f(px, hy, 1, RWY_Y - hy, '#0e1538'); if (bay(px, hy) < 0.5) f(px, hy - 1, 1, 1, '#0e1538'); }
    f(160, 120, 54, 16, '#141c48'); f(160, 120, 54, 1, '#2a3358'); f(158, 119, 58, 1, '#3a4570');
    for (let px = 163; px < 212; px += 4) { f(px, 124, 3, 2, ((px * 7) % 5 < 3) ? '#ffc85a' : '#2a3358'); f(px, 129, 3, 2, ((px * 3) % 7 < 3) ? '#ffe08a' : '#222b50'); }
    f(224, 100, 4, 36, '#1a2147'); f(224, 100, 1, 36, '#2a3358'); f(220, 92, 12, 6, '#222b50'); f(219, 91, 14, 1, '#4a5580'); f(220, 98, 12, 1, '#141a33');
    for (let px = 221; px < 231; px += 3) f(px, 94, 2, 2, '#7ff0ff');
    f(225, 84, 1, 7, '#55608a'); f(225, 83, 1, 1, '#ff5a66');
    for (const mx of [140, 244]) { f(mx, 104, 1, 32, '#2a3358'); f(mx - 3, 102, 7, 2, '#3a4570'); for (let k = 0; k < 3; k++) f(mx - 3 + k * 3, 104, 1, 1, '#fff0b8'); }
    for (let px = 130; px < 250; px++) for (let y = 132; y < RWY_Y; y++) if (bay(px, y) < 0.12) f(px, y, 1, 1, '#3a3350');
    return c;
  }
  function planeState(rem) {
    if (rem == null) return { x: PL_X0, h: 0, pitch: 0, gr: 0, roll: 0, air: false, u: 0 };
    if (rem > ROLL) return { x: PL_X0, h: 0, pitch: 0, gr: 0, roll: 0, air: false, u: 0 };
    if (rem > 0) { const u = ROLL - rem, a = (X_ROT - PL_X0) * 2 / (ROLL * ROLL); return { x: PL_X0 + 0.5 * a * u * u, h: 0, pitch: 0, gr: 0, roll: a * u, air: false, u: 0 }; }
    const u = -rem, v0 = (X_ROT - PL_X0) * 2 / ROLL, a2 = 15;
    const x = X_ROT + v0 * u + 0.5 * a2 * u * u;
    const pitch = 0.2 * cl(u / 1.1, 0, 1) * (1 - 0.15 * cl((u - 2.5) / 2, 0, 1));
    const lift = cl((u - 0.65) / 3.6, 0, 1.2);
    return { x, h: 20 * Math.pow(lift, 1.5), pitch, gr: cl((u - 1.5) / 1.5, 0, 1), roll: v0 + a2 * u, air: u > 0.65, u };
  }
  function mdtfcountFrame(dt, tt, remaining) {
    stars(bg.pStars, tt);
    const rem = remaining == null ? 600 : remaining;
    ctx.drawImage(bg.apron, 0, 0);
    drawDigits(rem, { C: 5, Cs: 3, dy: 8, y: 26, mid: 127 });
    // runway
    const scroll = remaining != null && rem <= 0 ? -rem : 0;
    fr(0, RWY_Y, W, 14, '#16214d'); fr(0, RWY_Y, W, 1, '#2a3358'); fr(0, RWY_Y + 13, W, 1, '#0b1030');
    for (let x = 0; x < W; x += 1) if (bay(x, RWY_Y + 4) < 0.18) fr(x, RWY_Y + 3 + (x * 7 % 5), 1, 1, '#1d2a5c');
    for (let x = -((tt * 0) % 22); x < W; x += 22) fr(x, RWY_Y + 7, 12, 1, '#c8d3f2');
    // edge lights: chase towards the plane
    for (let x = 6, i = 0; x < W; x += 12, i++) {
      const lit = (Math.floor(tt * 6) + i) % 4 === 0;
      fr(x, RWY_Y - 1, 2, 2, lit ? '#fff0b8' : '#8a6a3a'); if (lit) { ctx.globalAlpha = 0.25; fr(x - 1, RWY_Y - 2, 4, 4, '#ffc85a'); ctx.globalAlpha = 1; }
      fr(x, RWY_Y + 14, 2, 1, lit ? '#ffc85a' : '#4a3a24');
    }
    // threshold bars + PAPI (red/white)
    for (let k = 0; k < 5; k++) fr(2 + k * 3, RWY_Y + 3, 2, 8, '#9aa7cc');
    for (let k = 0; k < 4; k++) fr(150 + k * 7, RWY_Y + 18 - 2, 3, 2, k < 2 ? '#ff5a66' : '#f4f8ff');
    // progress as a row of runway lights
    progressBar(rem, 900, 36, 143, 34, 5, 4, 2);
    // plane
    const st = planeState(remaining == null ? null : rem);
    const gx = Math.round(st.x), top = RWY_Y - 51 - Math.round(st.h);
    const spr = airFrame(st.gr);
    const tn = Math.tan(st.pitch), piv = AIR.pivotX;
    const tp = (x, y) => [Math.round(gx + x), Math.round(top + y - (x - piv) * tn)];
    // wheel dust while rolling fast, engine heat haze when spooled up
    if (remaining != null && rem <= ROLL && !st.air && st.roll > 3 && R() < dt * (6 + st.roll * 0.5)) addPuff({ x: gx + 62 + R() * 8, y: RWY_Y - 1, vx: -(4 + R() * 6) - st.roll * 0.4, vy: -(R() * 3), r0: 1, r1: 2 + (R() * 2 | 0), life: 1.1, ramp: 2, rise: -2 });
    if (remaining != null && rem <= ROLL) for (const [ex, ey] of AIR.engines.slice(0, 2)) { const [px, py] = tp(ex - 2, ey); if (R() < dt * 26) addPuff({ x: px, y: py, vx: -(14 + R() * 12), vy: (R() - 0.5) * 2, r0: 1, r1: 2, life: 0.55, ramp: 1, drag: 0.95 }); }
    // contrails from all four engines once airborne
    if (st.air) for (const [ex, ey] of AIR.engines) { if (R() < dt * 34) { const [px, py] = tp(ex - 1, ey); addPuff({ x: px, y: py, vx: -(2 + R() * 3), vy: 0.4, r0: 1, r1: 2, life: 3.4, ramp: 0, drag: 0.995 }); } }
    drawPuffs(dt);
    ctx.save();
    ART.drawPitched(ctx, spr, gx, top, st.pitch, piv);
    ctx.restore();
    // anti-collision lights
    const [bx, by] = tp(62, 25.5);
    if (Math.floor(tt * 1.5) % 2) { fr(bx, by, 1, 1, '#ff5a66'); }
    if (Math.floor(tt * 2.2) % 4 === 0) { const [sx, sy] = tp(8, 2); fr(sx, sy, 2, 1, '#ffffff'); const [wx, wy] = tp(31, 47); fr(wx, wy, 1, 1, '#ffffff'); }
    // exhaust glow: lit nacelles
    if (remaining != null && rem <= 2) { for (const [ex, ey] of AIR.engines.slice(0, 2)) { const [px, py] = tp(ex - 3, ey); ctx.globalAlpha = 0.5; fr(px - 1, py - 1, 3, 3, '#ffa04a'); ctx.globalAlpha = 1; } }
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
  function buildText(k) {
    textEl.textContent = '';
    textEl.className = 'hero-text k-' + k;
    if (k === 'awards' || k === 'mdtf') {
      const live = mk('div', 'h-live'); live.append(mk('i'), k === 'mdtf' ? 'Live on stage' : 'Live now');
      textEl.append(live);
      if (k === 'awards') textEl.append(mk('div', 'h-title', 'FSLRG Awards'), mk('div', 'h-sub', 'The ceremony is on. Cheer for the winners!'));
      else textEl.append(mk('div', 'h-sub', 'On the decks: ' + (CFG.artist || 'MDTF')));
      textEl.setAttribute('aria-label', k === 'awards' ? 'FSLRG Awards, live now' : (CFG.artist || 'MDTF') + ', live on stage');
    } else if (k === 'countdown') {
      textEl.append(mk('div', 'h-kick', 'Mission control · Awards'), mk('div', 'h-tm', 'T-minus'), mk('div', 'h-title', 'to the FSLRG Awards'));
      const ul = mk('ul', 'h-check');
      for (const [label, go] of [['Trophy polished', 720], ['Spotlights armed', 480], ['Confetti loaded', 240], ['Host on stage', 60]]) {
        const li = mk('li'); li.dataset.go = go; li.append(mk('span', 'lbl', label), mk('b', null, 'WAIT')); ul.append(li);
      }
      textEl.append(ul);
    } else if (k === 'mdtfcount') {
      textEl.append(mk('div', 'h-kick', 'Showtime · ' + (CFG.artist || 'MDTF')), mk('div', 'h-tm', 'T-minus'), mk('div', 'h-title', 'until ' + (CFG.artist || 'MDTF') + ' takes the stage'));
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
    else if (drawKind === 'mdtfcount') { mdtfcountFrame(dt, heroT, remaining); const tm = textEl.querySelector('.h-tm'); if (tm) tm.classList.toggle('red', (remaining == null ? 600 : remaining) <= 10); }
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
