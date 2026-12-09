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
    // FSLRG roundel
    const ry0 = 51;
    for (let y = ry0 - 7; y <= ry0 + 7; y++) for (let x = CX - 7; x <= CX + 7; x++) {
      const dx = x - CX, dy = y - ry0, d = Math.hypot(dx, dy);
      if (d <= 3.4) { const l = clamp(Math.floor((dx + dy + 4) / 2.6), 0, 4); g.set(x, y, RD[Math.min(5, l + 1)]); }
      else if (d <= 4.7) g.set(x, y, WH[dx < -1 ? 0 : dx < 2 ? 1 : 3]);
      else if (d <= 5.7 && cyl(dx / 9) !== 6) g.set(x, y, NV[2]);
    }
    const FF = ['###', '#..', '##.', '#..', '#..'];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (FF[j][i] === '#') { g.set(CX - 1 + i + 1, ry0 - 2 + j + 1, RD[5]); }
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (FF[j][i] === '#') { g.set(CX - 1 + i, ry0 - 2 + j, '#ffffff'); }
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


  // ============================================================ A340 (124 x 56), nose to the right, flies left -> right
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
  function nacelle(g, x0, x1, yc, hF, hR, dark) {
    for (let x = x0; x <= x1; x++) {
      const u = (x - x0) / (x1 - x0), h = lerp(hR, hF, Math.min(1, u * 1.6)), top = yc - h / 2, bot = yc + h / 2;
      for (let y = Math.ceil(top - 0.5); y < Math.round(bot); y++) {
        const t = (y + 0.5 - top) / h;
        let c = x < x0 + 3 ? ST[Math.min(5, Math.floor(t * 4) + 1)] : tone5(t);
        if (dark) c = ST[Math.min(5, Math.floor(t * 3) + 2)];
        g.set(x, y, c);
      }
    }
    // intake: dark mouth with a red lip
    const hh = hF;
    for (let y = Math.round(yc - hh / 2) + 1; y < Math.round(yc + hh / 2) - 1; y++) { g.set(x1, y, dark ? NV[3] : NV[1]); g.set(x1 - 1, y, dark ? ST[4] : '#e8434f'); }
    if (!dark) { g.set(x1 - 1, Math.round(yc - hh / 2) + 1, '#ff7b84'); g.set(x1, Math.round(yc - hh / 2) + 1, ST[2]); }
  }
  function a340Base() {
    const W = 124, H = 56, g = new Grid(W, H);
    const cy = (x) => 30 + Math.max(0, (x - 100) / 21.5) * 0.9;
    const fus = (x) => {
      if (x < 2 || x > 121) return null;
      let top, bot;
      if (x > 100) { const u = (x - 100) / 21.5, hh = 4.6 * Math.sqrt(Math.max(0, 1 - u * u)); top = cy(x) - hh; bot = cy(x) + hh * 0.95; }
      else { top = 25.5 + Math.max(0, (18 - x)) * 0.1; bot = 34.5 - Math.max(0, (26 - x)) * 0.34; }
      return [top, bot];
    };
    // far wing + far engines (behind, in shadow)
    fillPoly(g, [[68, 27], [46, 19], [38, 20.2], [52, 27]], (x, y) => { g.set(x, y, y < 21 ? ST[1] : ST[2 + (x < 46 ? 1 : 0)]); });
    nacelle(g, 56, 72, 24, 4.5, 3, true);
    nacelle(g, 40, 53, 20.5, 4, 3, true);
    // tail fin
    fillPoly(g, [[29, 26], [17, 2.5], [6.5, 2.5], [5, 26]], (x, y) => {
      const lx = 29 - (26 - y) * (12 / 23.5);       // leading edge x at this row
      const k = lx - x, tt = (y - 3) / 23;
      let t = k < 1 ? 0 : tt < 0.35 ? 1 : tt < 0.75 ? 2 : 3;
      if (x < 8) t = Math.min(5, t + 1);
      g.set(x, y, RD[t]);
    });
    for (let y = 5; y < 26; y++) { const x = 8 + Math.round((y - 5) * 0.1); if (g.get(x, y)) g.set(x, y, RD[4]); }
    for (let y = 8; y <= 20; y++) for (let x = 10; x <= 20; x++) { const d = Math.hypot(x - 15, y - 14); if (d <= 5.2 && d > 4.1 && g.get(x, y)) g.set(x, y, '#ffffff'); }
    const FF = ['###', '#..', '##.', '#..', '#..'];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (FF[j][i] === '#') g.set(14 + i, 12 + j, '#ffffff');
    g.set(8, 2, '#ffffff'); g.set(9, 2, WH[1]);
    // fuselage
    for (let x = 2; x <= 121; x++) {
      const e = fus(x); if (!e) continue;
      const top = e[0], bot = e[1], h = bot - top;
      for (let y = Math.ceil(top - 0.5); y < Math.round(bot); y++) {
        const t = (y + 0.5 - top) / h;
        let c = tone5(t);
        if (t > 0.78) c = t > 0.9 ? '#2d4a86' : '#4a6aa6';       // blue belly band
        g.set(x, y, c);
      }
    }
    // cheat line + windows + doors
    for (let x = 14; x <= 104; x++) {
      const e = fus(x); if (!e) continue;
      const ytop = Math.ceil(e[0] - 0.5);
      if (x >= 22 && x <= 100) { g.set(x, ytop + 4, RD[1]); g.set(x, ytop + 5, RD[3]); }
      if (x >= 32 && x <= 98 && x % 2 === 0 && !(x >= 44 && x <= 47) && !(x >= 88 && x <= 91)) g.set(x, ytop + 2, '#2d5a9e');
    }
    for (const dx of [44, 88]) for (let j = 1; j <= 5; j++) { const e = fus(dx); const yt = Math.ceil(e[0] - 0.5); g.set(dx, yt + j, WH[3]); g.set(dx + 3, yt + j, WH[3]); }
    // cockpit
    for (const [x, y, c] of [[109, 27, '#1f3f78'], [110, 27, '#64a0e0'], [111, 27, '#1f3f78'], [112, 28, '#1f3f78'], [113, 28, '#64a0e0'], [114, 28, '#1f3f78'], [115, 29, '#1f3f78'], [116, 29, '#2d5a9e']]) g.set(x, y, c);
    g.set(110, 26, '#ffffff');
    // horizontal stabilizer (near)
    fillPoly(g, [[24, 31], [12, 31.5], [3, 39], [12, 38.5]], (x, y) => { const k = (24 - (y - 31) * 1.7) - x; g.set(x, y, k < 1.2 ? WH[1] : x < 8 ? WH[4] : WH[3]); });
    // near wing: leading edge highlight, flap lines, winglet
    fillPoly(g, [[69, 31], [41, 45.5], [29.5, 46.5], [47, 32]], (x, y) => {
      const lx = 69 - (y - 31) * (28 / 14.5), k = lx - x;
      let c = k < 1.2 ? WH[0] : k < 3 ? WH[1] : k < 12 ? WH[2] : WH[3];
      if (y > 43) c = k < 1.2 ? WH[1] : WH[3];
      g.set(x, y, c);
    });
    fillPoly(g, [[29.5, 47], [34.5, 46], [33.5, 38], [30, 39.5]], (x, y) => g.set(x, y, y < 42 ? RD[1] : x < 31 ? RD[2] : RD[3]));
    g.set(33, 38, '#ffffff');
    // near engines + pylons live on a front layer so the landing gear can sit behind them
    const gf = new Grid(W, H);
    for (let y = 33; y <= 36; y++) { gf.set(66, y, ST[3]); gf.set(67, y, ST[4]); }
    nacelle(gf, 57, 76, 38.5, 6.5, 4.5, false);
    for (let y = 41; y <= 44; y++) { gf.set(47, y, ST[3]); gf.set(48, y, ST[4]); }
    nacelle(gf, 38, 56, 46, 6, 4.2, false);
    // gold-ish dither on belly/nose shadows for volume
    return {
      canvas: g.render(), front: gf.render(), W, H,
      pivotX: 64, belly: 34.5,
      engines: [[57, 38.5], [38, 46], [56, 24], [40, 20.5]],
      nose: [121, 31],
      gear: { nose: [106, 33], mains: [[62, 34], [70, 34]] }
    };
  }
  // gear overlay for retraction amount gr (0 = down, 1 = up); returns a canvas the size of the base
  function a340Frame(base, gr) {
    const c = mkc(base.W, base.H), x = c.getContext('2d');
    x.drawImage(base.canvas, 0, 0);
    if (gr >= 0.97) { x.drawImage(base.front, 0, 0); return c; }
    const g = new Grid(base.W, base.H);
    const leg = (ax, ay, len, swing, wheels) => {
      const a = gr * swing, L = len * (1 - 0.35 * gr);
      const ex = ax + Math.sin(a) * L, ey = ay + Math.cos(a) * L;
      line(g, ax, ay, ex, ey, ST[1]); line(g, ax + 1, ay, ex + 1, ey, ST[2]); line(g, ax + 2, ay, ex + 2, ey, ST[4]);
      const bx = Math.cos(a), by = -Math.sin(a);
      for (const o of wheels) {
        const wx = ex + bx * o, wy = ey + by * o + 1.5;
        for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = Math.hypot(i, j); if (d <= 3.1) g.set(Math.round(wx + i), Math.round(wy + j), d < 1.2 ? '#aab6da' : d < 2.1 ? '#2a3358' : '#141a33'); }
        g.set(Math.round(wx - 2), Math.round(wy - 2), '#55608a'); g.set(Math.round(wx - 1), Math.round(wy - 3), '#55608a');
      }
    };
    leg(base.gear.mains[0][0], base.gear.mains[0][1], 10, 1.45, [-3, 3]);
    leg(base.gear.mains[1][0], base.gear.mains[1][1], 10, 1.45, [-3, 3]);
    leg(base.gear.nose[0], base.gear.nose[1], 8, -1.45, [0]);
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
