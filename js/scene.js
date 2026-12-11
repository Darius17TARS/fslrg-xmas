/* FSLRG Weihnachts-Infoscreen — the pixel sky.
   Everything is drawn on a low-res canvas (1 canvas px = 1 art px) that CSS scales
   up by an integer factor with nearest-neighbour filtering.
   Coordinates in "stage art units": the 1920x1080 stage is 480x270 art px. */
(function () {
  'use strict';
  const PIX = window.PIX;

  // deterministic RNG so the sky looks the same after every reload
  function rng(seed) { let s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

  const SKY = ['#03050c', '#050816', '#070b1e', '#0a1029', '#0d1534', '#111b41', '#16234f'].map(hex);

  const BULBS = [
    ['#4a1622', '#a52a3b', '#ff5a66', '#ffd0d3'],   // red
    ['#4d3819', '#bf8629', '#ffcf66', '#fff3cf'],   // gold
    ['#133629', '#25895a', '#4fe39a', '#d6ffe8'],   // green
    ['#182a4f', '#3768b0', '#7ab8ff', '#e3f1ff']    // blue
  ];
  // Happy Hour: the string turns gold / red / amber and chases faster
  const HH_BULBS = [
    ['#4a1622', '#a52a3b', '#ff5a66', '#ffd0d3'],   // red
    ['#4d3819', '#bf8629', '#ffcf66', '#fff3cf'],   // gold
    ['#4a2a10', '#c4621e', '#ff9a3a', '#ffe0b8'],   // amber
    ['#4d3819', '#d9a032', '#ffe08a', '#fffbe8']    // pale gold
  ];
  const CONFETTI = ['#ffc85a', '#ff5a66', '#fff3cf', '#ff9a3a', '#ffe08a', '#e8434f'];

  function Scene(canvas) {
    this.c = canvas;
    this.x = canvas.getContext('2d', { alpha: false });
    this.bg = document.createElement('canvas');
    this.t = 0;
    this.events = { nextRocket: 25, nextSleigh: 9, nextShoot: 6 };
    this.timing = { sleigh: [95, 60], rocket: [170, 90] };
    this.mode = 'normal'; this.disco = 0; this.hh = false; this.hhK = 0; this.confetti = null;
    this.rocket = null; this.sleigh = null; this.shoot = null;
    this.smoke = []; for (let i = 0; i < 90; i++) this.smoke.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 1, r: 1 });
    this.spark = []; for (let i = 0; i < 70; i++) this.spark.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 1, c: 0 });
  }

  Scene.prototype.resize = function (g) {
    // g: { W, H, x0, y0, k }  canvas size in art px + stage origin/scale in art px
    this.g = g;
    const W = g.W, H = g.H;
    this.c.width = W; this.c.height = H;
    this.bg.width = W; this.bg.height = H;
    const sx = (ax) => g.x0 + ax * g.k, sy = (ay) => g.y0 + ay * g.k;
    this.sx = sx; this.sy = sy;

    // Earth: big night-side limb at the bottom left (echoes the FSLRG logo)
    this.earth = this.noEarth ? { cx: -99999, cy: -99999, r: 1 } : { cx: sx(96), cy: sy(270 - 26) + 400 * g.k, r: 400 * g.k };
    // launch pad in the gutter between the columns
    this.pad = { x: Math.round(sx(200)) };
    this.pad.y = Math.round(this.earthY(this.pad.x));

    this.bakeBackground();
    this.makeStars();
    this.makeSnow();
    this.makeCityLights();
    this.makeLights();
  };

  Scene.prototype.earthY = function (x) { // surface y at column x (top limb)
    const e = this.earth, dx = x - e.cx;
    if (Math.abs(dx) >= e.r) return Infinity;
    return e.cy - Math.sqrt(e.r * e.r - dx * dx);
  };

  Scene.prototype.bakeBackground = function () {
    const W = this.g.W, H = this.g.H, e = this.earth;
    const ctx = this.bg.getContext('2d');
    const img = ctx.createImageData(W, H), d = img.data;
    const R = rng(7);
    // milky way band: a soft diagonal
    const mwA = { x: this.sx(-40), y: this.sy(250) }, mwB = { x: this.sx(520), y: this.sy(-30) };
    const mdx = mwB.x - mwA.x, mdy = mwB.y - mwA.y, mlen = Math.hypot(mdx, mdy);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const ex = x - e.cx, ey = y - e.cy, ed = Math.sqrt(ex * ex + ey * ey);
        let col;
        if (ed < e.r) {
          col = this.earthPixel(x, y, ex / e.r, ey / e.r, ed);
        } else {
          let f = 0.25 + 3.2 * Math.pow(y / H, 1.6);
          const halo = Math.max(0, 1 - (ed - e.r) / (34 * this.g.k));
          f += halo * halo * 2.6;
          const md = Math.abs((x - mwA.x) * mdy - (y - mwA.y) * mdx) / mlen;
          const band = Math.max(0, 1 - md / (46 * this.g.k));
          f += band * band * 0.9 * (0.7 + 0.3 * Math.sin(x * 0.07 + y * 0.05));
          f = Math.min(SKY.length - 1.001, Math.max(0, f));
          const b = Math.floor(f), fr = f - b;
          const k = fr * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? b + 1 : b;
          col = SKY[k];
          // atmosphere rim
          const rim = ed - e.r;
          if (rim < 1) col = [124, 196, 255];
          else if (rim < 2) col = [70, 140, 235];
          else if (rim < 4 && ((x + y) & 1) === 0) col = [40, 92, 190];
          else if (rim < 7 && (x & 1) === 0 && (y & 1) === 0) col = [30, 62, 140];
        }
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      }
    }
    // faint static stars
    const n = Math.round(W * H / 150);
    const starCols = [[42, 53, 102], [58, 74, 128], [86, 102, 158], [120, 110, 150]];
    for (let s = 0; s < n; s++) {
      const x = Math.floor(R() * W), y = Math.floor(R() * H);
      const ex = x - e.cx, ey = y - e.cy;
      if (ex * ex + ey * ey < (e.r + 8) * (e.r + 8)) continue;
      const c = starCols[Math.floor(R() * starCols.length)];
      const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
    }
    ctx.putImageData(img, 0, 0);

    // orbit rings (dotted) with beads, like the logo
    ctx.fillStyle = '#1f2c62';
    const rings = [16, 34];
    for (const dr of rings) {
      const rr = e.r + dr * this.g.k;
      const steps = Math.ceil(rr * Math.PI);
      for (let s = 0; s < steps; s++) {
        const a = Math.PI + (s / steps) * Math.PI;
        const x = Math.round(e.cx + Math.cos(a) * rr), y = Math.round(e.cy + Math.sin(a) * rr);
        if (x < 0 || x >= W || y < 0 || y >= H) continue;
        if (s % 4 === 0) ctx.fillRect(x, y, 1, 1);
      }
    }
    // graticule on the Earth (geodesy!)
    this.drawGraticule(ctx);
  };

  Scene.prototype.earthPixel = function (x, y, nx, ny, ed) {
    // orthographic sphere, tilted; simple value-noise continents on the night side
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    const lat = Math.asin(Math.max(-1, Math.min(1, -ny * 0.5 + nz * 0.866)));
    const lon = Math.atan2(nx, nz * 0.5 + ny * 0.866) + 0.6;
    const n = this.noise(lon * 3.1, lat * 3.1) * 0.65 + this.noise(lon * 7.3 + 9, lat * 7.3) * 0.35;
    const land = n > 0.55;
    const limb = (this.earth.r - ed) / this.g.k; // depth below the limb
    let c;
    if (land) c = (limb < 3) ? [36, 74, 140] : [17, 38, 74];
    else c = (limb < 3) ? [28, 58, 120] : [9, 22, 50];
    if (limb < 1.2) c = [92, 160, 240];
    // gentle shading: dither darker deeper inside
    if (limb > 14 && ((x + y) & 1) === 0) c = [c[0] * 0.8 | 0, c[1] * 0.8 | 0, c[2] * 0.85 | 0];
    this._land = land;
    return c;
  };

  Scene.prototype.noise = function (x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const h = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177; n = n ^ (n >>> 16); return (n >>> 0) / 4294967296; };
    const s = (t) => t * t * (3 - 2 * t);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    const u = s(xf), v = s(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };

  Scene.prototype.drawGraticule = function (ctx) {
    const e = this.earth, W = this.g.W, H = this.g.H;
    ctx.fillStyle = '#1d3d78';
    const tilt = 1.047; // view tilt (rad)
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const plot = (lat, lon) => {
      const X = Math.cos(lat) * Math.sin(lon), Y = Math.sin(lat), Z = Math.cos(lat) * Math.cos(lon);
      const yv = Y * ct - Z * st, zv = Y * st + Z * ct;
      if (zv < 0.04) return;
      const px = Math.round(e.cx + X * e.r), py = Math.round(e.cy - yv * e.r);
      if (px < 0 || px >= W || py < 0 || py >= H) return;
      if (Math.hypot(px - e.cx, py - e.cy) > e.r - 3) return;
      ctx.fillRect(px, py, 1, 1);
    };
    const seen = new Set();
    const dot = (lat, lon) => plot(lat, lon);
    for (let la = -60; la <= 80; la += 20) {
      const lat = la * Math.PI / 180;
      for (let s = 0; s < 3000; s += 1) { if (s % 3) continue; dot(lat, s / 3000 * Math.PI * 2); }
    }
    for (let lo = 0; lo < 360; lo += 20) {
      const lon = lo * Math.PI / 180 + 0.3;
      for (let s = 0; s < 1500; s += 1) { if (s % 3) continue; dot(-Math.PI / 2 + s / 1500 * Math.PI, lon); }
    }
    seen.clear();
  };

  Scene.prototype.makeStars = function () {
    const R = rng(42), W = this.g.W, H = this.g.H, e = this.earth;
    this.stars = [];
    const n = Math.round(W * H / 900);
    for (let i = 0; i < n; i++) {
      const x = Math.floor(R() * W), y = Math.floor(R() * H * 0.95);
      if (Math.hypot(x - e.cx, y - e.cy) < e.r + 10) continue;
      this.stars.push({ x, y, ph: R() * 6.28, sp: 0.4 + R() * 1.4, big: R() < 0.09, warm: R() < 0.25 });
    }
  };

  Scene.prototype.makeCityLights = function () {
    const R = rng(1225), e = this.earth, W = this.g.W, H = this.g.H;
    this.city = [];
    let tries = 0;
    while (this.city.length < 70 && tries++ < 4000) {
      const x = Math.floor(R() * W), y = Math.floor(H - 1 - R() * 40);
      const ex = (x - e.cx) / e.r, ey = (y - e.cy) / e.r, ed = Math.hypot(ex, ey);
      const depth = (1 - ed) * e.r;
      if (depth < 3 || depth > 40 || y >= H) continue;
      // cluster: lights mostly near a few "metro" centres
      const cl = this.noise(x * 0.09, y * 0.09);
      if (cl < 0.5) continue;
      this.city.push({ x, y, ph: R() * 6.28, sp: 0.5 + R() * 2, hot: R() < 0.3 });
    }
  };

  Scene.prototype.makeSnow = function () {
    const R = rng(2412), W = this.g.W, H = this.g.H, area = W * H / (480 * 270);
    this.snow = [];
    const layers = [ // count, speed, colour, size
      [130, 4, '#4a5888', 1], [80, 9, '#a9b9e0', 1], [26, 15, '#f4f8ff', 2]
    ];
    layers.forEach((L, li) => {
      for (let i = 0; i < Math.round(L[0] * area); i++) {
        this.snow.push({ x: R() * W, y: R() * H, vy: L[1] * (0.75 + R() * 0.5), amp: 2 + R() * 4, ph: R() * 6.28, f: 0.3 + R() * 0.6, l: li, c: L[2], s: L[3] });
      }
    });
  };

  Scene.prototype.makeLights = function () {
    const W = this.g.W;
    const seg = Math.max(60, Math.round(96 * this.g.k));
    this.wire = new Int16Array(W);
    const top = 2, sag = Math.round(7 * this.g.k);
    const off = Math.round((W % seg) / 2) - seg;
    for (let x = 0; x < W; x++) {
      const u = (((x - off) % seg) + seg) % seg / seg;  // 0..1 in segment
      this.wire[x] = Math.round(top + sag * 4 * u * (1 - u));
    }
    this.bulbs = [];
    const gap = Math.round(12 * this.g.k);
    let i = 0;
    for (let x = Math.round(gap / 2) - 1; x < W - 2; x += gap) {
      this.bulbs.push({ x, y: this.wire[x + 1] + 1, c: i % 4, i, ph: (i * 2.399) % 6.28 });
      i++;
    }
  };

  // ------------------------------------------------------------------ events
  Scene.prototype.launchRocket = function () { this.rocket = { t: 0, y: this.pad.y - 18, vy: 0 }; this.padEmptySince = null; };
  Scene.prototype.flySleigh = function () {
    const dir = Math.random() < 0.5 ? 1 : -1;
    this.sleigh = { dir, x: dir > 0 ? -40 : this.g.W + 10, y: Math.round(this.sy(16)), t: 0 };
  };

  Scene.prototype.puff = function (x, y, vx, vy, life, r) {
    for (const p of this.smoke) if (!p.on) { p.on = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.age = 0; p.life = life; p.r = r; return; }
  };
  Scene.prototype.sparkle = function (x, y, vx, vy, life, c) {
    for (const p of this.spark) if (!p.on) { p.on = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.age = 0; p.life = life; p.c = c; return; }
  };

  Scene.prototype.drawPad = function (t) {
    const x = this.x, px = this.pad.x, py = this.pad.y;
    // launch tower (lattice) to the right of the rocket
    const tx = px + 6, top = py - 22;
    x.fillStyle = '#3a4570';
    x.fillRect(tx, top, 1, py - top); x.fillRect(tx + 2, top, 1, py - top);
    x.fillStyle = '#2a3358';
    for (let y = top + 1; y < py; y += 2) x.fillRect(tx + 1, y, 1, 1);
    // service arm
    x.fillStyle = '#3a4570'; x.fillRect(px + 3, top + 6, 3, 1);
    // warning light
    x.fillStyle = (Math.floor(t * 1.2) % 2) ? '#ff5a66' : '#5a1a2a';
    x.fillRect(tx + 1, top - 1, 1, 1);
    // pad
    x.fillStyle = '#2a3358'; x.fillRect(px - 7, py, 17, 1);
    x.fillStyle = '#4a5580'; x.fillRect(px - 6, py - 1, 15, 1);
  };

  // ------------------------------------------------------------------ frame
  Scene.prototype.frame = function (dt) {
    if (!this.g) return;
    dt = Math.min(dt, 0.1);
    const t = (this.t += dt), x = this.x, W = this.g.W, H = this.g.H, ev = this.events;
    x.drawImage(this.bg, 0, 0);

    // twinkling stars
    for (const s of this.stars) {
      const b = 0.5 + 0.5 * Math.sin(t * s.sp + s.ph);
      if (b < 0.25) continue;
      x.fillStyle = b > 0.8 ? (s.warm ? '#ffe9c2' : '#f2f6ff') : b > 0.5 ? (s.warm ? '#b49a74' : '#93a3cf') : '#4b5888';
      x.fillRect(s.x, s.y, 1, 1);
      if (s.big && b > 0.82) {
        x.fillStyle = s.warm ? '#8a6f4a' : '#5a6ba0';
        x.fillRect(s.x - 1, s.y, 1, 1); x.fillRect(s.x + 1, s.y, 1, 1); x.fillRect(s.x, s.y - 1, 1, 1); x.fillRect(s.x, s.y + 1, 1, 1);
      }
    }
    // city lights on the night side
    for (const c of this.city) {
      const b = 0.5 + 0.5 * Math.sin(t * c.sp + c.ph);
      x.fillStyle = c.hot ? (b > 0.5 ? '#ffe2a0' : '#c98a3a') : (b > 0.3 ? '#d99a48' : '#8a5a2a');
      x.fillRect(c.x, c.y, 1, 1);
    }

    // shooting star
    if (t > ev.nextShoot && !this.shoot) {
      this.shoot = { x: this.sx(40 + Math.random() * 400), y: this.sy(4 + Math.random() * 22), t: 0, dx: Math.random() < 0.5 ? -1 : 1 };
      ev.nextShoot = t + 14 + Math.random() * 22;
    }
    if (this.shoot) {
      const s = this.shoot; s.t += dt;
      const len = 7, p = s.t * 90;
      for (let i = 0; i < len; i++) {
        const q = p - i * 1.6; if (q < 0) continue;
        const px = Math.round(s.x + q * s.dx), py = Math.round(s.y + q * 0.45);
        x.fillStyle = i === 0 ? '#ffffff' : i < 3 ? '#bfe3ff' : '#4b6aa8';
        x.fillRect(px, py, 1, 1);
      }
      if (s.t > 0.7) this.shoot = null;
    }

    // bauble-sputnik on the outer orbit
    {
      const e = this.earth, rr = e.r + 25 * this.g.k;
      const period = 150, ph = (t / period) % 1;
      const a = Math.PI * 1.32 + ph * Math.PI * 0.5;
      const bx = Math.round(e.cx + Math.cos(a) * rr), by = Math.round(e.cy + Math.sin(a) * rr);
      if (bx > -10 && bx < W + 10 && by < H + 10) {
        // trailing antennas
        x.fillStyle = '#8a95b5';
        for (let i = 1; i <= 7; i++) {
          x.fillRect(bx - 1 - i, by + 3 + Math.round(i * 0.45), 1, 1);
          x.fillRect(bx - 1 - i, by + 6 + Math.round(i * 0.25), 1, 1);
        }
        x.drawImage(PIX.get('bauble'), bx - 3, by - 1);
        if (Math.sin(t * 3) > 0.6) { x.fillStyle = '#ffffff'; x.fillRect(bx - 2, by + 2, 1, 1); }
      }
    }

    // rocket launch from the pad in the gutter
    if (t > ev.nextRocket && !this.rocket && this.padReady !== false) { this.launchRocket(); ev.nextRocket = t + this.timing.rocket[0] + Math.random() * this.timing.rocket[1]; }
    this.drawPad(t);
    if (this.rocket) {
      const r = this.rocket; r.t += dt;
      const ignite = 2.2;
      let shake = 0;
      if (r.t < ignite) {
        if (Math.random() < dt * 30) this.puff(this.pad.x + (Math.random() * 10 - 5), this.pad.y - 1, (Math.random() - 0.5) * 10, -2 - Math.random() * 3, 2.5 + Math.random(), 1);
        shake = r.t > 1.2 ? (Math.floor(t * 30) % 2) : 0;
      } else {
        r.vy += 7 * dt * (1 + (r.t - ignite) * 0.18);
        r.y -= r.vy * dt;
        if (Math.random() < dt * 40) this.puff(this.pad.x + (Math.random() * 2 - 1), r.y + 21, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, 3 + Math.random() * 2, 0);
      }
      const rx = this.pad.x - 4 + shake, ry = Math.round(r.y);
      if (r.t >= ignite - 0.6) {
        const fr = ['flame1', 'flame2', 'flame3'][Math.floor(t * 14) % 3];
        x.drawImage(PIX.get(fr), rx, ry + 17);
      }
      x.drawImage(PIX.get('rocket'), rx, ry);
      if (ry < -40) { this.rocket = null; this.padReady = false; this.rollout = t + 40; }
    }
    if (this.padReady === false && t > this.rollout) this.padReady = true;
    if (!this.rocket && this.padReady !== false) x.drawImage(PIX.get('rocket'), this.pad.x - 4, this.pad.y - 18);
    // smoke
    const smokeCols = ['#eef2ff', '#b7c1df', '#7a86a8', '#465072', '#283152'];
    for (const p of this.smoke) {
      if (!p.on) continue;
      p.age += dt; if (p.age > p.life) { p.on = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985; p.vy *= 0.985;
      const k = p.age / p.life;
      const rad = Math.min(4, p.r + Math.floor(k * 4));
      x.fillStyle = smokeCols[Math.min(4, Math.floor(k * 5))];
      const px = Math.round(p.x), py = Math.round(p.y);
      if (rad <= 1) x.fillRect(px, py, 1, 1);
      else { x.fillRect(px - rad + 1, py - rad + 2, rad * 2 - 2, rad * 2 - 4 > 0 ? rad * 2 - 4 : 1); x.fillRect(px - rad + 2, py - rad + 1, rad * 2 - 4 > 0 ? rad * 2 - 4 : 1, rad * 2 - 2); }
    }

    // snow (far + mid behind the sleigh)
    this.drawSnow(dt, t, 0); this.drawSnow(dt, t, 1);

    // Santa's orbital sleigh
    if (t > ev.nextSleigh && !this.sleigh) { this.flySleigh(); ev.nextSleigh = t + this.timing.sleigh[0] + Math.random() * this.timing.sleigh[1]; }
    if (this.sleigh) {
      const s = this.sleigh; s.t += dt;
      s.x += s.dir * 26 * dt;
      const sy = s.y + Math.round(Math.sin(s.t * 2.2) * 1.5);
      const sx = Math.round(s.x), flip = s.dir < 0;
      const fl = PIX.get(Math.floor(t * 12) % 2 ? 'sleighFlameA' : 'sleighFlameB', flip);
      if (!flip) x.drawImage(fl, sx - 3, sy + 8); else x.drawImage(fl, sx + 30, sy + 8);
      x.drawImage(PIX.get('sleigh', flip), sx, sy);
      if (Math.random() < dt * 22) {
        const tx = flip ? sx + 33 : sx - 3;
        this.sparkle(tx, sy + 9 + (Math.random() * 3 - 1), -s.dir * (4 + Math.random() * 6), 2 + Math.random() * 4, 1.2 + Math.random() * 1.4, Math.random() < 0.6 ? 0 : 1);
      }
      if ((s.dir > 0 && s.x > W + 40) || (s.dir < 0 && s.x < -50)) this.sleigh = null;
    }
    for (const p of this.spark) {
      if (!p.on) continue;
      p.age += dt; if (p.age > p.life) { p.on = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      const k = p.age / p.life;
      x.fillStyle = p.c ? (k < 0.4 ? '#ffffff' : k < 0.75 ? '#bfe3ff' : '#4b6aa8') : (k < 0.4 ? '#fff0b8' : k < 0.75 ? '#ffc85a' : '#8a5a2a');
      x.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }

    // Happy Hour: gold "afterburner" rim on the Earth and tumbling gold / red confetti
    this.hhK = Math.max(0, Math.min(1, this.hhK + (this.hh ? dt : -dt) / 1.2));
    if (this.hhK > 0) this.drawHappyHour(dt, t);

    // fairy lights
    this.drawLights(t);

    this.drawDisco(dt, t);

    // near snow in front of everything on the canvas
    this.drawSnow(dt, t, 2);
  };

  // DJ mode: a mirror ball drops from the fairy-light wire and throws light flecks
  Scene.prototype.drawDisco = function (dt, t) {
    const want = this.mode === 'dj';
    this.disco = Math.max(0, Math.min(1, this.disco + (want ? dt : -dt) / 1.6));
    if (this.disco <= 0) return;
    const x = this.x, k = this.disco, ease = 1 - Math.pow(1 - k, 3);
    const bx = Math.round(this.sx(150)), by0 = Math.round(this.sy(5)), by = Math.round(by0 - 14 + (14 + 13) * ease);
    // flecks first (behind the ball)
    const cols = ['#e8434f', '#ffc85a', '#3fbf7f', '#64a0e0', '#f4f8ff', '#c05cff'];
    x.globalAlpha = 0.55 * ease;
    for (let i = 0; i < 34; i++) {
      const a = i * 2.399 + t * (0.35 + (i % 5) * 0.05) * (i % 2 ? 1 : -1), rad = 12 + ((i * 37) % 96) * this.g.k;
      const px = Math.round(bx + Math.cos(a) * rad * 1.5), py = Math.round(by + 5 + Math.sin(a) * rad * 0.8);
      if (px < 0 || px >= this.g.W || py < 0 || py >= this.g.H) continue;
      x.fillStyle = cols[i % cols.length];
      x.fillRect(px, py, 1, 1);
      if (i % 4 === 0) { x.fillRect(px - 1, py, 1, 1); x.fillRect(px + 1, py, 1, 1); x.fillRect(px, py - 1, 1, 1); x.fillRect(px, py + 1, 1, 1); }
    }
    x.globalAlpha = 1;
    x.fillStyle = '#5b668f'; x.fillRect(bx, by0, 1, by - by0);
    x.drawImage(PIX.get('disco'), bx - 5, by);
    // a rotating glint on the ball
    const g = Math.floor(t * 6) % 9;
    x.fillStyle = '#ffffff'; x.fillRect(bx - 4 + g, by + 2 + (g * 5) % 7, 1, 1); x.fillRect(bx - 3 + (g * 3) % 9, by + 1 + (g * 2) % 8, 1, 1);
  };

  Scene.prototype.drawSnow = function (dt, t, layer) {
    const x = this.x, W = this.g.W, H = this.g.H;
    const wind = Math.sin(t * 0.05) * 3 + 1.5;
    let col = null;
    for (const f of this.snow) {
      if (f.l !== layer) continue;
      f.y += f.vy * dt;
      f.x += (Math.sin(t * f.f + f.ph) * f.amp * 0.5 + wind * (0.4 + layer * 0.3)) * dt;
      if (f.y > H + 2) { f.y = -2; f.x = Math.random() * W; }
      if (f.x > W + 2) f.x -= W + 4; else if (f.x < -2) f.x += W + 4;
      const px = Math.round(f.x), py = Math.round(f.y);
      if (col !== f.c) { x.fillStyle = f.c; col = f.c; }
      if (f.s === 1) x.fillRect(px, py, 1, 1);
      else { x.fillRect(px, py - 1, 1, 3); x.fillRect(px - 1, py, 3, 1); }
    }
    if (layer === 2) {
      // bright cores for the big flakes
      x.fillStyle = '#ffffff';
      for (const f of this.snow) if (f.l === 2) x.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
    }
  };

  Scene.prototype.drawHappyHour = function (dt, t) {
    const x = this.x, W = this.g.W, H = this.g.H, k = this.hhK;
    // rim glow along the Earth's limb: two dithered bands that shimmer outwards
    const e = this.earth;
    if (e.r > 1) {
      for (let px = 0; px < W; px++) {
        const y = this.earthY(px); if (!isFinite(y)) continue;
        const yi = Math.round(y), w = (px + Math.floor(t * 8)) % 6;
        x.globalAlpha = 0.55 * k; x.fillStyle = '#ffc85a'; x.fillRect(px, yi - 1, 1, 1);
        if (w < 3) { x.globalAlpha = 0.35 * k; x.fillStyle = '#ff9a3a'; x.fillRect(px, yi - 2, 1, 1); }
        if (w === 0 && (px >> 1) % 2) { x.globalAlpha = 0.25 * k; x.fillStyle = '#e8434f'; x.fillRect(px, yi - 3 - ((px * 7 + Math.floor(t * 3)) % 3), 1, 1); }
      }
      x.globalAlpha = 1;
    }
    // confetti
    if (!this.confetti) {
      let sd = 7; const R = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296;
      const n = Math.round(70 * W * H / (480 * 270));
      this.confetti = [];
      for (let i = 0; i < n; i++) this.confetti.push({ x: R() * W, y: R() * H, vy: 7 + R() * 9, ph: R() * 6.28, f: 0.6 + R() * 1.2, amp: 3 + R() * 5, c: CONFETTI[i % CONFETTI.length], sp: 2 + R() * 4 });
    }
    x.globalAlpha = k;
    for (const p of this.confetti) {
      p.y += p.vy * dt; p.x += Math.sin(t * p.f + p.ph) * p.amp * dt;
      if (p.y > H + 2) { p.y = -2; p.x = (p.x * 7.13 + 31) % W; }
      if (p.x < -2) p.x += W + 4; else if (p.x > W + 2) p.x -= W + 4;
      const px = Math.round(p.x), py = Math.round(p.y), fl = Math.floor(t * p.sp + p.ph) % 4;   // tumbling: wide, dot, tall, dot
      x.fillStyle = p.c;
      if (fl === 0) x.fillRect(px, py, 2, 1); else if (fl === 2) x.fillRect(px, py, 1, 2); else x.fillRect(px, py, 1, 1);
    }
    x.globalAlpha = 1;
  };

  Scene.prototype.drawLights = function (t) {
    const x = this.x, W = this.g.W, w = this.wire;
    // wire
    x.fillStyle = '#26305a';
    for (let i = 0; i < W; i++) {
      const y0 = w[i], y1 = i + 1 < W ? w[i + 1] : y0;
      x.fillRect(i, Math.min(y0, y1), 1, Math.abs(y1 - y0) + 1);
    }
    // patterns blend over a 48 s cycle: chase -> twinkle -> alternate
    const hh = this.hhK > 0.5, PAL = hh ? HH_BULBS : BULBS;
    const cyc = (t / 16) % 3, mode = hh ? 0 : Math.floor(cyc), mix = hh ? 1 : Math.min(1, (cyc - mode) * 4);
    const pat = (m, b) => {
      if (m === 0) return 0.5 + 0.5 * Math.cos((b.i / (hh ? 5 : 7) - t * (hh ? 1.1 : 0.55)) * Math.PI * 2);
      if (m === 1) return 0.5 + 0.5 * Math.sin(t * (1.3 + (b.ph % 1.3)) + b.ph * 3);
      return (b.c % 2 === Math.floor(t / 1.6) % 2) ? 0.95 : 0.25;
    };
    for (const b of this.bulbs) {
      const prev = pat((mode + 2) % 3, b), cur = pat(mode, b);
      const v = prev + (cur - prev) * mix;
      const C = PAL[b.c];
      const bx = b.x, by = b.y;
      // glow halo when lit
      if (v > 0.62) {
        x.globalAlpha = v > 0.85 ? 0.30 : 0.16;
        x.fillStyle = C[2];
        x.fillRect(bx - 2, by + 1, 7, 4); x.fillRect(bx - 1, by, 5, 6); x.fillRect(bx, by - 1, 3, 8);
        x.globalAlpha = 1;
      }
      // cap
      x.fillStyle = '#5b668f'; x.fillRect(bx + 1, by, 1, 1);
      x.fillStyle = '#3a4468'; x.fillRect(bx, by, 1, 1); x.fillRect(bx + 2, by, 1, 1);
      // bulb
      const lvl = v > 0.85 ? 2 : v > 0.55 ? 1 : 0;
      x.fillStyle = C[lvl];
      x.fillRect(bx, by + 1, 3, 2); x.fillRect(bx + 1, by + 3, 1, 1);
      x.fillStyle = lvl === 2 ? C[3] : C[Math.min(3, lvl + 1)];
      x.fillRect(bx, by + 1, 1, 1);
    }
  };

  window.Scene = Scene;
})();
