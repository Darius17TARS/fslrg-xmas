/* FSLRG Weihnachts-Infoscreen — hand-authored pixel sprites.
   Each sprite: rows of characters, one char = one art pixel, '.' = transparent.
   Palette keys are shared (see PAL). */
(function () {
  'use strict';
  const PAL = {
    W: '#f4f8ff', w: '#b8c4e0', v: '#7b88ad',          // whites / steel
    R: '#e8434f', r: '#9e2236', p: '#ff7b84',          // reds (p = highlight)
    G: '#3fbf7f', g: '#1e7a52', h: '#7ee0a8',          // greens
    Y: '#ffc85a', y: '#c78a2c', L: '#fff0b8',          // golds
    O: '#ff8a3a', o: '#d9452f',                        // flame
    B: '#64a0e0', b: '#2d5a9e', c: '#bfe3ff',          // blues
    S: '#f5b98f', s: '#c98663',                        // skin
    K: '#141a33', k: '#2a3358',                        // ink
    T: '#2f8fa3', t: '#1d6576', n: '#55608a'           // bus teal, nozzle grey
  };

  const SPRITES = {
    // Launch vehicle, nose up. 9 x 18
    rocket: [
      '....W....',
      '...WWw...',
      '...WWw...',
      '..RRRrr..',
      '..WWWww..',
      '..WWWww..',
      '..WcBww..',
      '..WBbww..',
      '..WWWww..',
      '..WWWww..',
      '..RpRrr..',
      '..WWWww..',
      '..WWWww..',
      '.RWWWwwr.',
      'RpWWWwwrr',
      'RRWWWwwrr',
      'Rr.vvn.rr',
      'r..nnn..r'
    ],
    flame1: [
      '...LYL...',
      '...YOY...',
      '....O....',
      '....o....'
    ],
    flame2: [
      '...LLL...',
      '...YYY...',
      '...OYO...',
      '....O....',
      '....o....'
    ],
    flame3: [
      '...LYL...',
      '...YYY...',
      '....O....',
      '...o.o...'
    ],

    // Santa's orbital sleigh, flying to the right. 30 x 14
    sleigh: [
      '...............RRr............',
      '.............WRRRRr...........',
      '.......Y......WWWWWW..........',
      '......gGG.....kSSKSS..........',
      '.....gGhGG....WWWWWWS.........',
      '.....gGGGG...RWWWWWRR.........',
      '.yY..gGGGG..RRRWWWRRRSS....y..',
      '.YYYYYYYYYYYYYYYYYYYYYYYYYYY..',
      'nvRRRRRRRRRRRRRRRRRRRRRRRRRRY.',
      'nvRpRRRRRRRYYRRRRRRRRRRRRRRrY.',
      'nvRRRRRRRRRRRRRRRRRRRRRRRRRr..',
      '..rrrrrrrrrrrrrrrrrrrrrrrrr.Y.',
      '....y.......y.........y.....Y.',
      '..yYYYYYYYYYYYYYYYYYYYYYYYYY..'
    ],
    sleighFlameA: ['LYO', 'YOo', 'LYO'],
    sleighFlameB: ['YOo', 'LYO', 'YO.'],

    // Christmas-bauble Sputnik (body only; antennas are drawn procedurally). 7 x 9
    bauble: [
      '...Y...',
      '..yYy..',
      '.RRRRr.',
      'RpWRRrr',
      'RpRRRrr',
      'RRRRRrr',
      'RRRRrrr',
      '.rRrrr.',
      '..rrr..'
    ],

    // Bus, side view, facing right. 22 x 11
    bus: [
      '..TTTTTTTTTTTTTTTTTT..',
      '.TccTccTccTccTccTcccT.',
      '.TcBTcBTcBTcBTcBTcBBT.',
      '.TBBTBBTBBTBBTBBTBBBT.',
      '.TTTTTTTTTTTTTTTTTTTTY',
      '.TttttttttttttttttttTY',
      '.TTTTTTTTTTTTTTTTTTTT.',
      '.tTTkkTTTTTTTTTTkkTTt.',
      '..ttkvkttttttttkvktt..',
      '....kvk........kvk....',
      '.....k..........k.....'
    ],

    // Holly sprig for panel corners. 15 x 9
    holly: [
      '..gg.......gg..',
      '.gGGg.....gGGg.',
      'gGhGGg...gGGhGg',
      '.gGGGGg.gGGGGg.',
      '..ggGGGRGGGgg..',
      '...gGgRpRgGg...',
      '..gG..RRr..Gg..',
      '.......r.......',
      '...............'
    ],

    // Awards trophy, 21 x 20
    trophy: [
      '...LYYYYYYYYYYYYYy...',
      '.YYYLYYYYYYYYYYYyYYY.',
      '.Y.YLYYYYYLYYYYyyY.Y.',
      '.Y.YLYYYYLLLYYYyyY.Y.',
      '.YY.LYYYYYLYYYYyy.YY.',
      '.....LYYYYYYYYyy.....',
      '......LYYYYYYyy......',
      '.......LYYYYyy.......',
      '........LYYyy........',
      '.........LYy.........',
      '.........LYy.........',
      '.........LYy.........',
      '........LYYyy........',
      '......LYYYYYYyy......',
      '....yYYYYYYYYYYYy....',
      '...yyyyyyyyyyyyyyy...',
      '....wWWWWWWWWWWWv....',
      '....wWvvvvvvvvvWv....',
      '....wWvwwwwwwwvWv....',
      '....vvvvvvvvvvvvv....'
    ],
    // Disco ball, 11 x 11
    disco: [
      '...vwWwv...',
      '..vWcwWBv..',
      '.vwBwWvwWv.',
      'vWwvWcwBvwv',
      'wBvWwBvWcWw',
      'WvwBcWwvBwW',
      'wWvwWvBwWvw',
      'vwBvwWcvwBv',
      '.vWwBwWwcv.',
      '..vBwvWwv..',
      '...vvwvv...'
    ],
    // Ringed planet icon, 9 x 7
    planet: [
      '...bBb...',
      '.bBcBBBb.',
      'bBcBBBBBb',
      'wWWWWWWWw',
      'bBBBBBBbb',
      '.bBBBBbb.',
      '..bbbbb..'
    ],
    // Mini A340 for the control page (generated below), nose right. 26 x 10
    plane: (function () {
      const W = 28, H = 11, g = Array.from({ length: H }, () => Array(W).fill('.'));
      const h = (y, x0, x1, c) => { for (let x = x0; x <= x1; x++) g[y][x] = c; };
      h(0, 1, 2, 'R'); h(1, 1, 3, 'R'); h(2, 2, 4, 'R'); h(3, 2, 5, 'R');            // tail fin (red)
      h(2, 14, 16, 'v'); h(3, 12, 17, 'v');                                          // far wing
      h(4, 2, 25, 'W'); h(5, 2, 27, 'W'); h(6, 3, 26, 'w'); h(7, 5, 24, 'v');       // fuselage: light top, belly shade
      h(5, 4, 22, 'R');                                                              // cheat line
      g[4][24] = 'B'; g[4][25] = 'b'; g[5][27] = 'w'; g[6][27] = '.'; g[5][26] = 'W';  // cockpit + nose
      h(7, 12, 19, 'W'); h(8, 9, 16, 'W'); h(9, 6, 13, 'w'); g[9][6] = 'R'; g[9][7] = 'R'; // near wing sweeping back
      h(8, 17, 20, 'W'); g[8][21] = 'k'; h(9, 17, 20, 'w');                          // inboard engine
      h(10, 10, 13, 'W'); g[10][14] = 'k'; h(10, 9, 9, 'w');                         // outboard engine
      return g.map((r) => r.join(''));
    })(),
    // Headphones icon (MDTF is the artist on the decks). 11 x 8
    headphones: [
      '...WWWWW...',
      '..W.....W..',
      '.W.......W.',
      'W.........W',
      'W.........W',
      'RR.......RR',
      'RpR.....RpR',
      'RRR.....RRR'
    ],
    // Little snowflake / sparkle
    sparkle: [
      '..W..',
      '..c..',
      'WcWcW',
      '..c..',
      '..W..'
    ],
    star5: [
      '...Y...',
      '..YLY..',
      'YYLLLYY',
      '.yYLYy.',
      '.yY.Yy.'
    ]
  };

  // Bitmap digits for the big clock: 6 x 10 cells.
  const DIGITS = {
    '0': ['.####.', '#....#', '#....#', '#....#', '#....#', '#....#', '#....#', '#....#', '#....#', '.####.'],
    '1': ['...#..', '..##..', '.#.#..', '...#..', '...#..', '...#..', '...#..', '...#..', '...#..', '.#####'],
    '2': ['.####.', '#....#', '.....#', '.....#', '....#.', '...#..', '..#...', '.#....', '#.....', '######'],
    '3': ['.####.', '#....#', '.....#', '.....#', '..###.', '.....#', '.....#', '.....#', '#....#', '.####.'],
    '4': ['....#.', '...##.', '..#.#.', '.#..#.', '#...#.', '######', '....#.', '....#.', '....#.', '....#.'],
    '5': ['######', '#.....', '#.....', '#####.', '.....#', '.....#', '.....#', '.....#', '#....#', '.####.'],
    '6': ['.####.', '#....#', '#.....', '#.....', '#####.', '#....#', '#....#', '#....#', '#....#', '.####.'],
    '7': ['######', '.....#', '.....#', '....#.', '....#.', '...#..', '...#..', '..#...', '..#...', '..#...'],
    '8': ['.####.', '#....#', '#....#', '#....#', '.####.', '#....#', '#....#', '#....#', '#....#', '.####.'],
    '9': ['.####.', '#....#', '#....#', '#....#', '#....#', '.#####', '.....#', '.....#', '#....#', '.####.']
  };

  // Pre-render a sprite to an offscreen canvas (optionally mirrored).
  function bake(rows, flip) {
    const h = rows.length, w = rows[0].length;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const ch = rows[j][flip ? w - 1 - i : i];
        if (ch === '.' || ch === ' ') continue;
        x.fillStyle = PAL[ch] || '#ff00ff';
        x.fillRect(i, j, 1, 1);
      }
    }
    return c;
  }

  const baked = {};
  function get(name, flip) {
    const key = name + (flip ? ':f' : '');
    if (!baked[key]) baked[key] = bake(SPRITES[name], flip);
    return baked[key];
  }

  // DOM helper: sprite as a crisp canvas, scaled by an integer factor in stage px.
  function element(name, scale, cls) {
    const src = get(name, false);
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0);
    c.className = 'px-sprite' + (cls ? ' ' + cls : '');
    c.style.width = src.width * scale + 'px';
    c.style.height = src.height * scale + 'px';
    return c;
  }

  window.PIX = { PAL, SPRITES, DIGITS, get, element };
})();
