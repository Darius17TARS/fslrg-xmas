/* FSLRG Christmas infoscreen: high-detail pixel art for the show modes.
   Everything here is authored for the pixel grid it is shown on (1 art px = 4 stage px), never scaled up.
   Sprites are painted by small rules (profiles, 4-6 tone ramps, light from the upper left, rim light from
   the blue Earth glow, selective outlines) so they can be tuned in one place. */
(function () {
  'use strict';
  const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // pixel grid with colour strings; render() flushes it to a canvas
  function Grid(w, h) { this.w = w; this.h = h; this.a = new Array(w * h).fill(null); }
  Grid.prototype.set = function (x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.a[y * this.w + x] = c; };
  Grid.prototype.get = function (x, y) { return (x >= 0 && y >= 0 && x < this.w && y < this.h) ? this.a[y * this.w + x] : null; };
  Grid.prototype.rect = function (x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); };
  Grid.prototype.render = function () {
    const c = mkc(this.w, this.h), x = c.getContext('2d');
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const v = this.a[j * this.w + i]; if (v) { x.fillStyle = v; x.fillRect(i, j, 1, 1); } }
    return c;
  };
  function line(g, x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) { g.set(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  function profile(pts, y) { // piecewise-linear [y, value]
    if (y <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (y - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
    return pts[pts.length - 1][1];
  }

  // ------------------------------------------------------------ tone ramps (light -> dark)
  const WH = ['#ffffff', '#f4f8ff', '#d3dcf0', '#b8c4e0', '#8794b8', '#5b6890'];
  const RD = ['#ffb0a8', '#ff7b84', '#e8434f', '#c12e44', '#9e2236', '#5a1428'];
  const ST = ['#c8d3f2', '#9aa7cc', '#7b88ad', '#55608a', '#3a4570', '#222b50'];
  const NV = ['#4b5888', '#3a4570', '#2a3358', '#222b50', '#1a2147', '#141a33'];
  const GD = ['#fff6c8', '#ffe08a', '#ffc85a', '#e0a23a', '#b87a26', '#7a4e18'];
  const RIM = '#4d86c8';
  // cylinder shading: nx in [-1,1] (light from the left) -> ramp index, 6 = rim light on the shadow edge
  function cyl(nx) { return nx < -0.95 ? 2 : nx < -0.72 ? 1 : nx < -0.5 ? 0 : nx < -0.18 ? 1 : nx < 0.2 ? 2 : nx < 0.5 ? 3 : nx < 0.82 ? 4 : nx < 0.95 ? 5 : 6; }

  // ============================================================ countdown rocket (33 x 92)
  function rocket() {
    const W = 33, H = 92, CX = 16, g = new Grid(W, H);
    const hwAt = (y) => y < 22 ? 9 * Math.sqrt(1 - Math.pow(1 - (y + 0.5) / 22, 2)) : y <= 76 ? 9 : 10;
    const kind = (y) => y <= 3 ? 'red' : (y >= 22 && y <= 25) || (y >= 68 && y <= 72) ? 'red' : y >= 73 ? 'steel' : 'white';
    for (let y = 0; y <= 80; y++) {
      const r = Math.round(hwAt(y)), k = kind(y);
      for (let x = CX - r; x <= CX + r; x++) {
        const dx = x - CX, nx = r === 0 ? 0 : dx / r;
        let t = cyl(nx), col;
        const ramp = k === 'red' ? RD : k === 'steel' ? ST : WH;
        if (t === 6) col = k === 'red' ? '#8a3a8a' : RIM; else {
          // checker roll pattern
          if (y >= 61 && y <= 64 && r === 9) { const dark = (Math.floor((dx + 9) / 3) + Math.floor((y - 61) / 2)) % 2; col = dark ? NV[Math.min(5, t + 1)] : WH[t]; }
          else col = ramp[t];
        }
        if (y >= 73 && y <= 76 && r === 9) col = ST[Math.min(5, t + 1)];
        g.set(x, y, col);
      }
    }
    // dither the shadow/terminator on the white body (sparingly)
    for (let y = 8; y <= 72; y++) { const x = CX + 5; if ((x + y) % 2 === 0 && g.get(x, y) === WH[3] && !(y >= 61 && y <= 64)) g.set(x, y, WH[4]); }
    // seams + rivets
    for (const sy of [21, 26, 42, 58, 67]) {
      const r = Math.round(hwAt(sy));
      for (let x = CX - r; x <= CX + r; x++) { const dx = x - CX; if (cyl(dx / r) === 6) continue; g.set(x, sy, sy === 21 || sy === 26 ? RD[4] : WH[5 - (dx < 0 ? 1 : 0)]); }
      if (sy !== 21 && sy !== 26) for (let x = CX - 8; x <= CX - 1; x++) if (g.get(x, sy + 1) && cyl((x - CX) / 9) !== 6) g.set(x, sy + 1, WH[cyl((x - CX) / 9) > 1 ? 1 : 0]);
    }
    for (const ry of [41, 43, 57, 59]) for (const dx of [-7, -4, -1, 2, 5]) if (g.get(CX + dx, ry)) g.set(CX + dx, ry, dx < 0 ? '#ffffff' : WH[2]);
    // porthole
    const wy = 34;
    for (let y = wy - 6; y <= wy + 6; y++) for (let x = CX - 6; x <= CX + 6; x++) {
      const dx = x - CX, dy = y - wy, d = Math.hypot(dx, dy);
      if (d <= 3.3) { const tt = Math.floor(clamp((dx + dy + 4) / 2.4, 0, 4)); g.set(x, y, ['#e0f4ff', '#bfe3ff', '#64a0e0', '#2d5a9e', '#1f3f78'][tt]); }
      else if (d <= 4.6) { const l = clamp(Math.floor(((dx + dy) / 6.5 + 1) * 2.4), 0, 5); g.set(x, y, ST[l]); }
      else if (d <= 5.6) g.set(x, y, NV[2]);
    }
    g.set(CX - 2, wy - 2, '#ffffff'); g.set(CX - 1, wy - 2, '#ffffff'); g.set(CX - 2, wy - 1, '#ffffff'); g.set(CX + 1, wy + 2, '#8ec6ff');
    // FSLRG decal: "LRG" in a rounded plate (17 x 11) that wraps the 19 px body
    const ry0 = 51;
    for (let y = ry0 - 5; y <= ry0 + 5; y++) for (let x = CX - 8; x <= CX + 8; x++) {
      const dx = x - CX, dy = y - ry0, ax = Math.abs(dx), ay = Math.abs(dy);
      if (ax === 8 && ay === 5) continue;
      if (ax === 8 || ay === 5) { g.set(x, y, NV[2]); continue; }
      if (ax === 7 || ay === 4) { if (ax === 7 && ay === 4) { g.set(x, y, NV[2]); continue; } g.set(x, y, WH[dx < -3 ? 0 : dx < 3 ? 1 : 3]); continue; }
      const l = clamp(Math.floor((dx + dy + 9) / 4.8), 0, 3); g.set(x, y, RD[Math.min(5, l + 1)]);
    }
    for (const [str, col, sh] of [['LRG', '#ffffff', RD[5]]]) { let tx = CX - 5; for (const ch of str) { const f = FONT3[ch]; for (let jj = 0; jj < 5; jj++) for (let ii = 0; ii < 3; ii++) if (f[jj][ii] === '#') g.set(tx + ii + 1, ry0 - 2 + jj + 1, sh); tx += 4; } tx = CX - 5; for (const ch of str) { const f = FONT3[ch]; for (let jj = 0; jj < 5; jj++) for (let ii = 0; ii < 3; ii++) if (f[jj][ii] === '#') g.set(tx + ii, ry0 - 2 + jj, col); tx += 4; } }
    // fins (red, lit from the left; the right fin is in shadow with a rim light)
    const lead = (y) => 7 - Math.round((y - 60) * 7 / 16);
    for (const side of [-1, 1]) {
      for (let y = 60; y <= 85; y++) for (let k = 0; k < 8; k++) {
        const inner = side < 0 ? 6 : 26;                  // first column outside the body
        const x = side < 0 ? inner - k : inner + k;
        const xl = side < 0 ? lead(y) : 32 - lead(y);
        const out = side < 0 ? x < xl : x > xl;
        const bottom = 84 - (k >> 2);
        if (out || y > bottom || (y < 76 && Math.abs(x - inner) > 7)) continue;
        if (y < 61 && k > 0) continue;
        const dist = Math.abs(x - xl), edge = y === bottom;
        let t = dist === 0 ? 0 : dist <= 1 ? 1 : dist <= 4 ? 2 : 3;
        if (edge) t = 4;
        if (side > 0) t = Math.min(5, t + 2);
        let col = RD[t];
        if (side > 0 && dist === 0) col = '#8a3a8a';
        g.set(x, y, col);
      }
      // fin panel line
      for (let y = 66; y <= 80; y += 1) { const x = side < 0 ? 5 - Math.round((y - 66) * 0.15) : 27 + Math.round((y - 66) * 0.15); if (g.get(x, y)) g.set(x, y, side < 0 ? RD[3] : RD[5]); }
    }
    // engine bell
    for (let y = 81; y <= 91; y++) {
      const hw = Math.round(4 + (y - 81) * 0.3), r = hw;
      for (let x = CX - r; x <= CX + r; x++) {
        const dx = x - CX, t = cyl(dx / r);
        let col = t === 6 ? RIM : ST[t];
        if (y >= 86 && y <= 87) col = t === 6 ? '#8a5a3a' : ['#5a3d2a', '#4a3324', '#3a2d22', '#2f251d', '#241c17'][Math.min(4, t)];
        if (y >= 90) col = (Math.abs(dx) < r - 1) ? '#0f1530' : ST[Math.min(5, t + 1)];
        g.set(x, y, col);
      }
    }
    g.set(CX - 6, 82, ST[0]); g.set(CX - 5, 83, ST[0]);
    // hold-down feet
    return { canvas: g.render(), W, H, CX, bellY: 81, bellHW: 7, leftX: 7, ventY: [40, 65] };
  }

  // ============================================================ awards trophy (52 x 58)
  const FONT3 = { F: ['###', '#..', '##.', '#..', '#..'], S: ['.##', '#..', '.#.', '..#', '##.'], L: ['#..', '#..', '#..', '#..', '###'], R: ['##.', '#.#', '##.', '#.#', '#.#'], G: ['.##', '#..', '#.#', '#.#', '.##'] };
  function trophy() {
    const W = 52, H = 58, CX = 26, g = new Grid(W, H), gold = [];
    const put = (x, y, c, isGold) => { g.set(x, y, c); if (isGold) gold.push([x, y]); };
    const GT = (nx) => nx < -0.93 ? 2 : nx < -0.72 ? 1 : nx < -0.52 ? 0 : nx < -0.2 ? 1 : nx < 0.12 ? 2 : nx < 0.42 ? 3 : nx < 0.75 ? 4 : nx < 0.93 ? 5 : 6;
    const cupHW = (y) => profile([[0, 17.5], [3, 17.8], [8, 17.4], [12, 16.2], [16, 14], [20, 11], [24, 7.8], [28, 4.8]], y);
    // handles: stroked tubes, shaded as cylinders (lit from the upper left)
    for (const side of [-1, 1]) {
      const path = [[16, 5], [21, 4], [26, 7], [28, 13], [26, 19], [20, 24], [8, 27.5]].map(([x, y]) => [CX + side * x, y]);
      const samples = [];
      for (let i = 1; i < path.length; i++) { const n = 14; for (let k = 0; k <= n; k++) samples.push([lerp(path[i - 1][0], path[i][0], k / n), lerp(path[i - 1][1], path[i][1], k / n)]); }
      const best = new Map();
      for (const [sx, sy] of samples) for (let y = Math.floor(sy - 3); y <= Math.ceil(sy + 3); y++) for (let x = Math.floor(sx - 3); x <= Math.ceil(sx + 3); x++) {
        const ox = x + 0.5 - sx, oy = y + 0.5 - sy, d = Math.hypot(ox, oy); if (d > 2.4) continue;
        const key = x + ',' + y, cur = best.get(key); if (!cur || d < cur.d) best.set(key, { x, y, d, ox, oy });
      }
      for (const v of best.values()) {
        if (Math.abs(v.x + 0.5 - CX) < cupHW(clamp(v.y, 0, 28)) - 0.5) continue;
        const lit = -(v.ox * 0.75 + v.oy * 0.65) / 2.4;
        let t = lit > 0.5 ? 0 : lit > 0.15 ? 1 : lit > -0.25 ? 2 : lit > -0.6 ? 3 : 4;
        if (v.d > 2.0 && lit < -0.2) t = 5;
        if (side > 0) t = Math.min(5, t + 1);
        put(v.x, v.y, GD[t], true);
      }
    }
    // cup body
    for (let y = 0; y <= 28; y++) {
      const hw = Math.round(cupHW(y));
      for (let x = CX - hw; x <= CX + hw; x++) {
        const nx = (x - CX) / hw; let t = GT(nx);
        // bowl bottom darkens
        if (y > 20 && t < 4) t = Math.min(5, t + (y > 25 ? 2 : 1) - (nx < -0.6 ? 1 : 0));
        put(x, y, t === 6 ? '#ffe9a8' : GD[t], true);
      }
    }
    // rim (bright lip) and the dark mouth
    for (let x = CX - 17; x <= CX + 17; x++) { put(x, 0, GD[x < CX - 3 ? 0 : 1], true); }
    for (let y = 1; y <= 4; y++) {
      const e = Math.sqrt(Math.max(0, 1 - Math.pow((y - 1.6) / 2.6, 2))), hw = Math.round(15.5 * e);
      for (let x = CX - hw; x <= CX + hw; x++) put(x, y, y === 1 ? '#5a3a10' : y === 2 ? '#7a4e18' : y === 3 ? '#a8701f' : '#c78a2c', true);
    }
    for (let x = CX - 12; x <= CX + 12; x++) put(x, 4, x < CX - 4 ? GD[1] : GD[2], true);
    // vertical specular streak that follows the bowl
    for (let y = 6; y <= 24; y++) { const hw = cupHW(y), x = Math.round(CX - hw * 0.58); put(x, y, y < 11 ? '#ffffff' : GD[0], true); }
    // embossed star
    const STAR = ['....#....', '...###...', '#########', '.#######.', '..#####..', '..#####..', '.###.###.', '.##...##.'];
    for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) if (STAR[j][i] === '#') {
      const l = i > 0 && STAR[j][i - 1] === '#', r = i < 8 && STAR[j][i + 1] === '#', u = j > 0 && STAR[j - 1][i] === '#';
      put(CX - 4 + i, 8 + j, !l || !u ? GD[0] : !r ? GD[5] : GD[4], true);
    }
    // neck, knop, foot
    for (let y = 29; y <= 43; y++) {
      let hw = y <= 31 ? 4 : y <= 40 ? 3 : 3 + (y - 40) * 1.8;
      if (y >= 41) hw = 3 + Math.pow((y - 40) / 4, 1.6) * 6;
      hw = Math.round(hw);
      for (let x = CX - hw; x <= CX + hw; x++) { const t = GT((x - CX) / hw); put(x, y, t === 6 ? '#ffe9a8' : GD[Math.min(5, t + (y > 38 ? 0 : 0))], true); }
    }
    const kc = 35, kr = 5.4;
    for (let y = kc - 6; y <= kc + 6; y++) for (let x = CX - 6; x <= CX + 6; x++) {
      const dx = x - CX, dy = y - kc, d = Math.hypot(dx, dy); if (d > kr) continue;
      const lit = -(dx * 0.6 + dy * 0.65) / kr, t = lit > 0.6 ? 0 : lit > 0.25 ? 1 : lit > -0.1 ? 2 : lit > -0.45 ? 3 : lit > -0.75 ? 4 : 5;
      put(x, y, d > kr - 0.9 && dx > 1 ? '#e8b04a' : GD[t], true);
    }
    put(CX - 2, kc - 3, '#ffffff', true); put(CX - 1, kc - 3, '#ffffff', true); put(CX - 3, kc - 2, '#fff6c8', true);
    // gold plinth tier
    for (let y = 44; y <= 47; y++) for (let x = CX - 14; x <= CX + 14; x++) {
      const nx = (x - CX) / 14, t = y === 44 ? 1 : y === 45 ? 2 : y === 46 ? 3 : 5;
      put(x, y, t === 1 && nx < -0.2 ? GD[0] : GD[Math.min(5, t + (nx > 0.5 ? 1 : 0))], true);
    }
    // silver base with the plaque
    for (let y = 48; y <= 57; y++) {
      const hw = 17;
      for (let x = CX - hw; x <= CX + hw; x++) {
        const nx = (x - CX) / hw; let t = y === 48 ? 0 : cyl(nx);
        if (t === 6) t = 5;
        let c = y === 48 ? WH[nx < 0 ? 0 : 2] : WH[Math.min(5, t + 1)];
        if (y >= 56) c = ST[Math.min(5, cyl(nx) === 6 ? 5 : cyl(nx) + 1)];
        if (y === 57) c = NV[Math.min(5, cyl(nx) === 6 ? 5 : cyl(nx) + 1)];
        g.set(x, y, c);
      }
    }
    for (let y = 50; y <= 55; y++) for (let x = CX - 11; x <= CX + 11; x++) {
      const edge = x === CX - 11 || y === 50, low = x === CX + 11 || y === 55;
      g.set(x, y, edge ? GD[1] : low ? GD[5] : GD[3]);
    }
    let tx = CX - 9;
    for (const ch of 'FSLRG') { const f = FONT3[ch]; for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (f[j][i] === '#') g.set(tx + i, 51 + j, '#4a2e0e'); tx += 4; }
    // star flecks of light on the plinth
    g.set(CX - 15, 49, '#ffffff'); g.set(CX - 15, 50, WH[0]);
    return { canvas: g.render(), W, H, CX, gold };
  }

  // ============================================================ neon artist sign (letters 30 x 38, 5 px tube)
  function neonLetters() {
    const LW = 30, LH = 38, S = 5, PADN = 8;
    const defs = {
      M: [[[2.5, 35.5], [2.5, 2.5], [15, 19], [27.5, 2.5], [27.5, 35.5]]],
      D: [[[2.5, 2.5], [14, 2.5], [21, 5], [26, 11], [27.5, 19], [26, 27], [21, 33], [14, 35.5], [2.5, 35.5], [2.5, 2.5]]],
      T: [[[2.5, 2.5], [27.5, 2.5]], [[15, 2.5], [15, 35.5]]],
      F: [[[27.5, 2.5], [2.5, 2.5], [2.5, 35.5]], [[2.5, 19], [21, 19]]]
    };
    const out = {};
    const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (const ch of Object.keys(defs)) {
      const w = LW + PADN * 2, h = LH + PADN * 2, m = new Uint8Array(w * h);
      for (const path of defs[ch]) for (let i = 1; i < path.length; i++) {
        const [x0, y0] = path[i - 1], [x1, y1] = path[i], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3);
        for (let s = 0; s <= n; s++) {
          const cx = PADN + lerp(x0, x1, s / n), cy = PADN + lerp(y0, y1, s / n);
          for (let y = Math.floor(cy - 3); y <= Math.ceil(cy + 3); y++) for (let x = Math.floor(cx - 3); x <= Math.ceil(cx + 3); x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= S / 2 + 0.1) m[y * w + x] = 1;
        }
      }
      // inside distance (4-neighbour) and outside distance for the glow
      const din = new Int16Array(w * h).fill(99), dout = new Int16Array(w * h).fill(99);
      const bfs = (src, dist) => { const q = []; for (let i = 0; i < w * h; i++) if (src(i)) { dist[i] = 0; q.push(i); } for (let qi = 0; qi < q.length; qi++) { const i = q[qi], x = i % w, y = (i / w) | 0; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + ax, ny = y + ay; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const j = ny * w + nx; if (dist[j] > dist[i] + 1) { dist[j] = dist[i] + 1; q.push(j); } } } };
      bfs((i) => !m[i], din); bfs((i) => m[i], dout);
      const on = mkc(w, h), off = mkc(w, h), glow = mkc(w, h);
      const ox = on.getContext('2d'), fx = off.getContext('2d'), gx = glow.getContext('2d');
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (m[i]) {
          const d = din[i];
          ox.fillStyle = d <= 1 ? '#3fd9f2' : d === 2 ? '#7ff0ff' : '#ffffff'; ox.fillRect(x, y, 1, 1);
          fx.fillStyle = d <= 1 ? '#1b2650' : d === 2 ? '#26356a' : '#34457c'; fx.fillRect(x, y, 1, 1);
        } else {
          const d = dout[i];
          if (d <= 8) {
            const a = Math.pow(1 - (d - 1) / 8, 1.8) * 0.5, thr = B4[(y & 3) * 4 + (x & 3)] / 16;
            if (d <= 2 || a > thr * 0.5 + 0.02) { gx.fillStyle = d <= 2 ? 'rgba(192,92,255,0.5)' : d <= 4 ? 'rgba(192,92,255,0.26)' : 'rgba(150,80,240,0.14)'; gx.fillRect(x, y, 1, 1); }
          }
        }
      }
      out[ch] = { on, off, glow, w, h };
    }
    return { LW, LH, PAD: PADN, letters: out };
  }


  // ============================================================ A340-300 (152 x 58), nose to the right, flies left -> right
  // View: from slightly above and the side, so the near wing sweeps down-left with both near engines under it and the far wing
  // peeks out above the fuselage. Proportions follow the real aircraft (1 px ~ 0.4 m): length 59 m = 148 px, fuselage diameter
  // 5.6 m = 14 px, fin 7.4 m = 18 px above the fuselage, wing sweep 30 deg with winglets, engines at ~38 % and ~73 % of the half span.
  function fillPoly(g, pts, fn) {
    let y0 = Infinity, y1 = -Infinity;
    for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const yy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) fn(x, y);
    }
  }
  const tone5 = (t) => t < 0.14 ? WH[0] : t < 0.42 ? WH[1] : t < 0.64 ? WH[2] : t < 0.84 ? WH[3] : WH[4];
  const FONT3B = Object.assign({}, FONT3_BASE(), { A: ['.#.', '#.#', '###', '#.#', '#.#'], E: ['###', '#..', '##.', '#..', '###'], D: ['##.', '#.#', '#.#', '#.#', '##.'] });
  function FONT3_BASE() { return { F: ['###', '#..', '##.', '#..', '#..'], S: ['.##', '#..', '.#.', '..#', '##.'], L: ['#..', '#..', '#..', '#..', '###'], R: ['##.', '#.#', '##.', '#.#', '#.#'], G: ['.##', '#..', '#.#', '#.#', '.##'] }; }
  function text3(g, str, x0, y0, col, shadow) {
    let x = x0;
    for (const ch of str) {
      const rows = FONT3B[ch];
      for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (rows[j][i] === '#') { if (shadow) g.set(x + i + 1, y0 + j + 1, shadow); }
      for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (rows[j][i] === '#') g.set(x + i, y0 + j, col);
      x += 4;
    }
  }
  // turbofan nacelle, intake at x = xr (facing right), centre line cy: fan cowl 9 px, core cowl 8 px, exhaust plug 2 px
  function nacelle(g, xr, cy, dark) {
    const ramp = dark ? [ST[3], ST[3], ST[4], ST[4], ST[5], ST[5], ST[5]] : [WH[0], WH[1], WH[1], WH[2], WH[3], WH[4], RIM];
    const core = dark ? [ST[4], ST[4], ST[5], ST[5]] : [ST[1], ST[2], ST[3], ST[4]];
    const row = (arr, i, n) => arr[Math.min(arr.length - 1, Math.floor(i / n * arr.length))];
    const y0 = Math.round(cy - 3.5);
    for (let x = xr - 9; x <= xr; x++) for (let j = 0; j < 7; j++) {
      const inset = (x === xr - 9 || x === xr) && (j === 0 || j === 6);       // rounded corners
      if (inset) continue;
      g.set(x, y0 + j, row(ramp, j, 7));
    }
    // red lip ring + dark intake mouth
    for (let j = 1; j < 6; j++) { g.set(xr, y0 + j, dark ? NV[3] : NV[1]); g.set(xr - 1, y0 + j, dark ? RD[4] : (j === 1 ? RD[1] : RD[2])); }
    if (!dark) { g.set(xr - 1, y0 + 5, RD[4]); g.set(xr - 3, y0 + 1, '#ffffff'); }
    const yc0 = Math.round(cy - 2.5);
    for (let x = xr - 17; x < xr - 9; x++) for (let j = 0; j < 5; j++) g.set(x, yc0 + j, row(core, j, 5));
    for (let j = 0; j < 5; j++) if ((j + yc0) % 2 === 0 && !dark) g.set(xr - 13, yc0 + j, ST[0]);
    for (let x = xr - 19; x < xr - 17; x++) for (let j = 1; j < 4; j++) g.set(x, yc0 + j, dark ? NV[4] : NV[2]);
  }
  function a340Base() {
    const W = 152, H = 58, g = new Grid(W, H), gf = new Grid(W, H);
    const NOSE = 149;
    const fus = (x) => {
      if (x < 2 || x > NOSE) return null;
      let top, bot;
      if (x <= 30) { const u = (30 - x) / 28; top = 19 + u * 3.4; bot = 32 - Math.pow(u, 0.85) * 7.4; }
      else if (x < 122) { top = 19; bot = 32; }
      else { const u = (x - 122) / (NOSE - 122), hh = 6.5 * Math.pow(1 - Math.pow(u, 2.2), 0.55), c = 25.5 + u * u * 3.2; top = c - hh; bot = c + hh; }
      return [top, bot];
    };
    // ---- far side (behind the fuselage): wing, winglet, engines, stabiliser
    fillPoly(g, [[92, 26], [49.5, 8.5], [44, 8], [67, 24.5]], (x, y) => { const k = (92 - (y - 26) * 42.5 / 17.5) - x; g.set(x, y, k < 1.5 ? ST[1] : k < 14 ? ST[2] : ST[3]); });
    fillPoly(g, [[49.5, 8.5], [44.5, 8], [42.5, 1.5], [46.5, 1]], (x, y) => g.set(x, y, y < 7 ? RD[3] : RD[4]));
    nacelle(g, 90, 19, true); nacelle(g, 74, 12, true);
    fillPoly(g, [[25, 24.5], [14, 24], [4.5, 18.5], [10.5, 19]], (x, y) => g.set(x, y, ST[2]));
    // ---- tail fin (red, tall, with the FSLRG tail logo)
    fillPoly(g, [[41, 21.5], [15, 21.5], [18.5, 1], [26.5, 1]], (x, y) => {
      const le = 41 - (21.5 - y) * 14.5 / 20.5, te = 15 + (21.5 - y) * 3 / 20.5, k = le - x, rud = x - te;
      let t = y < 7 ? 1 : y < 14 ? 2 : 3;
      if (k < 1.1) t = 0; else if (k < 2.2) t = Math.max(0, t - 1);
      if (rud < 1) t = Math.min(5, t + 2); else if (rud > 4 && rud < 5) t = Math.min(5, t + 1);
      g.set(x, y, RD[t]);
    });
    g.set(26, 1, '#ffffff'); g.set(25, 1, RD[0]);
    text3(g, 'LRG', 19, 9, '#ffffff', RD[5]);
    // ---- fuselage
    for (let x = 2; x <= NOSE; x++) {
      const e = fus(x); if (!e) continue;
      const top = e[0], bot = e[1], h = bot - top;
      for (let y = Math.ceil(top - 0.5); y < Math.round(bot); y++) {
        const t = (y + 0.5 - top) / h;
        let c = tone5(t);
        if (y === Math.round(bot) - 1 && x > 8 && x < 146) c = '#5b7ab0';        // cool rim on the belly edge
        g.set(x, y, c);
      }
    }
    // wing-body fairing bulging under the root
    for (let x = 58; x <= 106; x++) { const k = Math.sin(Math.PI * (x - 58) / 48), n = Math.round(2.4 * Math.pow(k, 0.7)); for (let j = 0; j < n; j++) g.set(x, 32 + j, j === n - 1 ? WH[5] : j === 0 ? WH[4] : WH[3]); }
    // red cheat line (curves up into the tail), window row, doors
    for (let x = 30; x <= 122; x++) {
      const e = fus(x); if (!e) continue;
      const yt = Math.ceil(e[0] - 0.5);
      g.set(x, yt + 8, RD[1]); g.set(x, yt + 9, RD[3]);
      const door = [117, 98, 56, 36].some((d) => x >= d - 1 && x <= d + 2);
      if (!door && x >= 40 && x <= 118 && x % 3 === 0) { g.set(x, yt + 3, '#2d5a9e'); g.set(x, yt + 4, '#1f3f78'); }
    }
    for (const d of [117, 98, 56, 36]) { const yt = 19; for (let j = 2; j <= 9; j++) { g.set(d - 1, yt + j, WH[4]); g.set(d + 2, yt + j, WH[4]); } g.set(d, yt + 2, WH[4]); g.set(d + 1, yt + 2, WH[4]); g.set(d, yt + 9, WH[4]); g.set(d + 1, yt + 9, WH[4]); g.set(d, yt + 3, WH[1]); g.set(d, yt + 4, WH[1]); }
    // tail cone: red band, APU outlet
    for (let x = 4; x <= 15; x++) { const e = fus(x); if (!e) continue; for (let y = Math.ceil(e[0] - 0.5) + 2; y < Math.round(e[1]); y++) g.set(x, y, y === Math.round(e[1]) - 1 ? RD[4] : RD[x < 9 ? 3 : 2]); }
    g.set(2, 24, ST[3]); g.set(2, 25, ST[4]); g.set(3, 24, ST[2]);
    // nose: radome, cockpit windows (6-pane A330/A340 shape), pitot
    for (let x = 143; x <= NOSE; x++) { const e = fus(x); if (!e) continue; for (let y = Math.ceil(e[0] - 0.5); y < Math.round(e[1]); y++) g.set(x, y, WH[(y - Math.ceil(e[0] - 0.5)) < 2 ? 2 : 4]); }
    const topAt = (x) => Math.ceil(fus(x)[0] - 0.5);
    const panes = [[130, 131, 2, 3], [132, 134, 2, 4], [135, 138, 2, 4], [139, 142, 3, 4]];
    for (const [x0, x1, y0, y1] of panes) for (let x = x0; x <= x1; x++) for (let j = y0; j <= y1; j++) { const yy = topAt(x) + j; g.set(x, yy, j === y0 ? '#e0f4ff' : j === y1 ? '#1f3f78' : '#64a0e0'); }
    for (const px of [134.5, 138.5]) { const x = Math.round(px) ; for (let j = 2; j <= 4; j++) g.set(x, topAt(x) + j, '#141a33'); }
    for (let j = 1; j <= 5; j++) g.set(129, topAt(129) + j, WH[4]);
    g.set(NOSE, 29, ST[4]); g.set(NOSE + 0, 28, ST[2]);
    // ---- near horizontal stabiliser (swept, low on the tail)
    fillPoly(g, [[26, 27], [14, 28], [3.5, 34.5], [10, 33.6]], (x, y) => { const k = (26 - (y - 27) * 3) - x; g.set(x, y, k < 1.4 ? WH[0] : x < 8 ? WH[4] : WH[2 + (y > 31 ? 1 : 0)]); });
    // ---- near wing: swept 30 deg, leading edge highlight, slat and flap lines, tip winglet
    const LE = (y) => 92 - (y - 29.5) * 42.5 / 19;
    fillPoly(g, [[92, 29.5], [49.5, 48.5], [44, 49.2], [67, 31.5]], (x, y) => {
      const k = LE(y) - x, ch = LE(y) - (67 - (y - 31.5) * 23 / 17.7);
      let c = k < 1.2 ? WH[0] : k < 2.6 ? WH[1] : k < ch * 0.55 ? WH[2] : WH[3];
      if (Math.abs(k - 4.5) < 0.4) c = WH[3];
      if (k > ch - 2.5) c = WH[4];
      g.set(x, y, c);
    });
    fillPoly(g, [[50, 48.7], [44, 49.3], [41.5, 41], [46, 40.5]], (x, y) => g.set(x, y, y < 44 ? RD[1] : y < 47 ? RD[2] : RD[3]));
    g.set(46, 40, '#ffffff'); g.set(45, 41, RD[0]);
    // ---- near engines + pylons on the front layer (gear sits behind them)
    for (const [px, y0, y1] of [[82, 34, 36], [66, 41, 43]]) for (let y = y0; y <= y1; y++) { gf.set(px, y, ST[3]); gf.set(px + 1, y, ST[3]); gf.set(px + 2, y, ST[4]); }
    nacelle(gf, 90, 39.5, false);
    nacelle(gf, 74, 46.5, false);
    return {
      canvas: g.render(), front: gf.render(), W, H,
      pivotX: 110, ground: 45,
      engines: [[72, 39.5], [56, 46.5], [72, 19], [56, 12]],     // exhaust ends: near inner, near outer, far inner, far outer
      nose: [NOSE, 28],
      gear: { nose: [131, 31.5], wing: [110, 33.5], centre: [95, 33.5] },
      beacons: { top: [86, 19], belly: [100, 32], tail: [2, 23.5], wingtip: [44, 48.5] }
    };
  }
  // gear overlay for retraction amount gr (0 = down, 1 = up).
  // Scale: 1 px ~ 0.45 m. A340 main wheels are ~1.4 m (a 5 px tyre incl. outline), the wing gear is a 4-wheel bogie
  // (two axles), the centre gear a 2-wheel axle, the nose gear twin wheels. Seen from the side a bogie = two wheels in a row.
  // Retraction: the struts swing up toward the belly (main / centre gear backwards, nose gear forwards) and the wheels ride
  // on the strut end, then the bay doors close.
  const GK = { out: '#0a0e26', tyre: '#1c2348', hub: '#aeb9de', hubHi: '#e6ecff', strut: '#c9d3f0', strutSh: '#7683b3', beam: '#8e9bc8', door: '#9aa7cc', doorEdge: '#55608a' };
  function tyre(g, cx, cy, far) {
    const X = Math.round(cx), Y = Math.round(cy);
    const o = far ? '#0a0e26' : GK.out, t = far ? '#141a3a' : GK.tyre, h = far ? '#3a4570' : GK.hub;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      if (Math.abs(i) === 2 && Math.abs(j) === 2) continue;
      let c = t;
      if (Math.abs(i) === 2 || Math.abs(j) === 2) c = o;
      if (i === 0 && j === 0) c = h;
      g.set(X + i, Y + j, c);
    }
    if (!far) g.set(X - 1, Y - 1, GK.hubHi);
  }
  function a340Frame(base, gr) {
    const c = mkc(base.W, base.H), x = c.getContext('2d');
    x.drawImage(base.canvas, 0, 0);
    const g = new Grid(base.W, base.H);
    const G = base.ground;                                   // ground row: bottom outline pixel of every tyre
    const ease = (u) => u * u * (3 - 2 * u);
    const up = ease(Math.min(1, gr / 0.82));                 // struts fold
    const door = ease(Math.max(0, (gr - 0.62) / 0.38));       // doors close afterwards
    const gone = gr > 0.9;
    // straight strut from (ax, ay) to (ex, ey), 2 px wide
    const strut = (ax, ay, ex, ey) => {
      const n = Math.ceil(Math.max(Math.abs(ex - ax), Math.abs(ey - ay)) * 1.5) + 1;
      for (let k = 0; k <= n; k++) {
        const u = k / n, px = Math.round(ax + (ex - ax) * u), py = Math.round(ay + (ey - ay) * u);
        g.set(px, py, GK.strut); g.set(px + 1, py, GK.strutSh);
      }
    };
    // one leg. kind: 'bogie' | 'pair'.  dir: -1 folds toward the tail, +1 toward the nose
    const leg = (ax, ay, kind, dir, rake) => {
      const ang = dir * up * 1.45 + (rake || 0);
      const L0 = (G - 6) - ay;                               // belly -> bogie pivot / axle, gear down
      const L = L0 * (1 - 0.45 * up);                        // oleo compresses / leg shortens while folding in
      const ex = ax - Math.sin(ang) * L, ey = ay + Math.cos(ang) * L;
      strut(ax, ay, ex, ey);
      if (kind === 'bogie') {
        // bogie beam: horizontal when down, tilts as the leg folds (rear end up)
        const dx = 3.4, tilt = up * 0.5;
        const bx = Math.cos(tilt) * dx, by = Math.sin(tilt) * dx;
        const rx = ex - bx, ry = ey + 1 - by * dir * -1 * 0 - by;   // rear axle (tail side)
        const fx = ex + bx, fy = ey + 1 + by;                        // front axle
        const n = Math.ceil(dx * 2.2);
        for (let k = 0; k <= n; k++) { const u = k / n; g.set(Math.round(rx + (fx - rx) * u), Math.round(ry + (fy - ry) * u), GK.beam); }
        tyre(g, rx - 1, ry + 2, true); tyre(g, fx - 1, fy + 2, true);       // far-side wheels
        tyre(g, rx, ry + 3, false); tyre(g, fx, fy + 3, false);
      } else {
        tyre(g, ex - 1.2, ey + 3, true);                                    // far wheel of the pair
        tyre(g, ex + 0.5, ey + 4, false);
      }
    };
    if (!gone) {
      leg(base.gear.wing[0], base.gear.wing[1], 'bogie', -1, 0);
      leg(base.gear.centre[0], base.gear.centre[1], 'pair', -1, 0);
      leg(base.gear.nose[0], base.gear.nose[1], 'pair', 1, -0.1);
    }
    // ---------- doors on the belly
    const doorPair = (cx, halfW, y) => {
      if (door < 0.5) return;                                // open doors are hidden behind the gear / in shadow
      for (let k = -halfW; k <= halfW; k++) g.set(cx + k, y, (k === 0) ? GK.doorEdge : GK.door);
    };
    doorPair(base.gear.wing[0], 6, 34);
    doorPair(base.gear.centre[0], 3, 34);
    doorPair(base.gear.nose[0], 3, 32);
    x.drawImage(g.render(), 0, 0);
    x.drawImage(base.front, 0, 0);
    return c;
  }
  // draw a sprite sheared by a pitch angle (column shifting keeps the pixel grid crisp)
  function drawPitched(ctx, spr, dx, dy, pitch, pivotX) {
    const t = Math.tan(pitch);
    for (let i = 0; i < spr.width; i++) ctx.drawImage(spr, i, 0, 1, spr.height, Math.round(dx + i), Math.round(dy - (i - pivotX) * t), 1, spr.height);
  }

  // ============================================================ sleeping bus for the "no more departures" screen (46 x 27)
  function busBig() {
    const W = 46, H = 27, g = new Grid(W, H);
    const TL = ['#a8ecf6', '#5fc6d8', '#2f8fa3', '#1d6576', '#134650'];
    // body silhouette with rounded corners and a raked front
    const inBody = (x, y) => {
      if (x < 1 || x > 44 || y < 2 || y > 20) return false;
      if ((x === 1 || x === 44) && (y === 2 || y === 20)) return false;
      if (x === 44 && y < 5) return false;
      if (x >= 43 && y < 3) return false;
      return true;
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inBody(x, y)) {
      let c = y === 2 ? TL[0] : y <= 3 ? TL[1] : y <= 12 ? TL[2] : y === 13 ? TL[3] : y <= 17 ? TL[2] : y === 18 ? TL[1] : y === 19 ? TL[3] : TL[4];
      if (y >= 14 && y <= 17 && x > 3 && x < 42) c = y === 14 ? TL[1] : TL[2];
      if (x === 44 || (x === 1 && y > 2)) c = TL[3];
      g.set(x, y, c);
    }
    // roof pod
    g.rect(15, 0, 16, 2, '#9aa7cc'); g.rect(15, 1, 16, 1, '#7b88ad'); g.rect(16, 0, 14, 1, '#c8d3f2');
    // windows
    const wins = [[3, 8], [11, 8], [19, 8], [33, 8], [40, 4]];
    for (const [wx, ww] of wins) for (let y = 4; y <= 11; y++) for (let x = wx; x < wx + ww && x <= 43; x++) {
      if (wx === 40 && y < 5) continue;
      const t = (y - 4) / 7; g.set(x, y, t < 0.25 ? '#e0f4ff' : t < 0.55 ? '#bfe3ff' : t < 0.8 ? '#64a0e0' : '#2d5a9e');
    }
    for (const [wx] of wins) { g.set(wx + 1, 5, '#ffffff'); g.set(wx + 2, 6, '#ffffff'); g.set(wx + 3, 7, '#e0f4ff'); }
    // door (two leaves)
    for (let y = 4; y <= 17; y++) { g.set(28, y, TL[4]); g.set(29, y, y < 12 ? '#9fd8ee' : TL[2]); g.set(30, y, y < 12 ? '#7fb8dc' : TL[2]); g.set(31, y, TL[4]); }
    g.set(29, 4, '#e0f4ff'); g.set(30, 4, '#bfe3ff');
    // destination board + lights
    g.rect(35, 3, 6, 1, '#1a2147'); for (const x of [36, 38, 39]) g.set(x, 3, '#ffc85a');
    g.rect(43, 15, 2, 2, '#ffe9a8'); g.set(44, 15, '#ffffff'); g.rect(1, 14, 1, 2, '#e8434f');
    // wheels and arches
    for (const wx of [10, 35]) {
      for (let y = 15; y <= 22; y++) for (let x = wx - 5; x <= wx + 5; x++) { const d = Math.hypot(x - wx, y - 20.5); if (d <= 5.2 && d > 0 && y <= 20 + 1) g.set(x, y, '#0f1530'); }
      for (let y = 17; y <= 26; y++) for (let x = wx - 4; x <= wx + 4; x++) {
        const d = Math.hypot(x - wx, y - 21.5);
        if (d <= 4.4) g.set(x, y, d <= 1.7 ? '#9aa7cc' : d <= 2.6 ? '#3a4570' : '#141a33');
      }
      g.set(wx - 1, 20, '#e0e8ff');
    }
    return { canvas: g.render(), W, H };
  }

  const cache = {};
  window.ART = {
    Grid, line, profile, lerp, clamp, mkc, WH, RD, ST, NV, GD, cyl,
    a340Base, a340Frame, drawPitched, fillPoly,
    get(name) { return cache[name] || (cache[name] = ({ rocket, trophy, neonLetters, busBig, a340: a340Base })[name]()); }
  };
})();
