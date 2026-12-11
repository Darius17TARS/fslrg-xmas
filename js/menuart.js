/* FSLRG Christmas infoscreen: pixel icons for the party menu (12 x 12 art pixels each, 1 char = 1 art pixel).
   They are added to the shared sprite set (PIX.SPRITES) and drawn like every other sprite: native canvas, integer scale. */
(function () {
  'use strict';
  const PIX = window.PIX; if (!PIX) return;
  Object.assign(PIX.PAL, {
    M: '#8a5230', m: '#54301c',                       // chocolate / cinnamon
    D: '#e6b05a', d: '#b8802f',                       // golden baked
    E: '#f0cf94', e: '#c9a066',                       // crêpe
    U: '#d0508f', u: '#8a2d62',                       // punch
    A: '#e8962a', a: '#a8601a',                       // spezi / amber
    q: '#8fa0cc'                                      // muted text blue (euro sign in the small notes)
  });
  Object.assign(PIX.SPRITES, {
    // euro signs drawn as pixels: the pixel font's own euro glyph is a blob. 5 x 6 = price size, 5 x 7 = small note size
    euro6: ['..YYY', '.Y...', 'YYYY.', 'YYYY.', '.Y...', '..YYY'],
    euro6d: ['..mmm', '.m...', 'mmmm.', 'mmmm.', '.m...', '..mmm'],   // dark, for the gold Happy Hour banner
    euro7: ['..qqq', '.q...', 'qqqq.', '.q...', 'qqqq.', '.q...', '..qqq'],
    waffle: [
      '............',
      '..dddddddd..',
      '.dDDdDDdDDd.',
      '.dDWdDDdDDd.',
      '.dddddddddd.',
      '.dDDdLLdDDd.',
      '.dDDdLLdDWd.',
      '.dddddddddd.',
      '.dDDdDDdDDd.',
      '.dDDdDDdDDd.',
      '..dddddddd..',
      '............'
    ],
    crepe: [
      '.........R..',
      '..EEEEEEEpR.',
      '.EEMEEEMEEEe',
      '.EEEMEEEMEEe',
      '..EEEMEEEMEe',
      '..EMEEEMEEe.',
      '...EEMEEMEe.',
      '...EEEMEEe..',
      '....EEEMee..',
      '....EEEee...',
      '.....EEe....',
      '.....Ee.....'
    ],
    hotdog: [
      '............',
      '............',
      '..dDDDDDDd..',
      '.dDDDDDDDDd.',
      'oopoYoYoYoor',
      'ooooYoYoYooo',
      'rooooooooorr',
      '.dDDDDDDDDd.',
      '.dDDDDDDDDd.',
      '..ddddddddd.',
      '............',
      '............'
    ],
    longdrink: [
      '.......R....',
      '.......W.G..',
      '.....GR.WGG.',
      '..wwwwwwwwG.',
      '..wBBBBBBw..',
      '..wBcBBcBw..',
      '..wBBBcBBw..',
      '..wBcBBBcw..',
      '..wBBBBBBw..',
      '...wBBBBw...',
      '...wBBBBw...',
      '...wwwwww...'
    ],
    beer: [
      '............',
      '..wWWWWWw...',
      '.WWWWWWWWW..',
      '.cYYYYYYYc..',
      '.cYLYYYYYcc.',
      '.cYLYYYYYc.c',
      '.cYYYYYYYc.c',
      '.cYYYYYYYc.c',
      '.cYYYYYYYcc.',
      '.cYyYYYyYc..',
      '.cccccccc...',
      '............'
    ],
    gluehwein: [
      '............',
      '............',
      '.......M....',
      '.wwwwwwMww..',
      '.wRRRRMRRw..',
      '.wrRRRRRRwww',
      '.wrRRRRRRw.w',
      '.wrrRRRRRw.w',
      '.wrrrRRRRw.w',
      '.wwrrrrrwww.',
      '..wwwwwww...',
      '............'
    ],
    spezi: [
      '............',
      '.....YY.....',
      '.....ww.....',
      '.....ww.....',
      '....wAAw....',
      '...wAAAAw...',
      '...wWWWWw...',
      '...wWRRWw...',
      '...wWWWWw...',
      '...wAAaAw...',
      '...waAaaw...',
      '....wwww....'
    ],
    cocoa: [
      '............',
      '............',
      '...WWWW.....',
      '.WWWWWWWW...',
      '.bBBBBBBb...',
      '.BMMMMMMBbb.',
      '.BMMMMMMB.Bb',
      '.BBBBBBBB.Bb',
      '.BBBBBBBBBb.',
      '..BBBBBBb...',
      '..bbbbbbb...',
      '............'
    ],
    shot: [
      '............',
      '...G.....G..',
      '..GG.....G..',
      '..cwwwwwwc..',
      '..cYYYYYYc..',
      '..cYLYYYYc..',
      '...cYYYYc...',
      '...cYYYYc...',
      '...cccccc...',
      '...cwwwwc...',
      '............',
      '............'
    ],
    punch: [
      '............',
      '..........L.',
      '........L.y.',
      '.O.....L..y.',
      '..ccccccLcc.',
      '.cUUUUUUUUc.',
      '.cUOUUUUOUc.',
      '.cUUUUOUUUc.',
      '..cUUUUUUc..',
      '..cuUUUUuc..',
      '...cccccc...',
      '..wwwwwwww..'
    ],
    card: [
      '............',
      '............',
      '.BBBBBBBBBB.',
      '.BcccccccBB.',
      '.BBBBBBBBBB.',
      '.KKKKKKKKKK.',
      '.BYYBBBBBBB.',
      '.BYYBBpBBBB.',
      '.BBBBBBBBBB.',
      '.bbbbbbbbbb.',
      '............',
      '............'
    ],
    drop: [
      '.....c......',
      '.....c......',
      '....cBc.....',
      '....cBc.....',
      '...cBBBc....',
      '..cBWBBBc...',
      '..cBWBBBc...',
      '..cBBBBBc...',
      '..cBBBBBc...',
      '...bBBBb....',
      '....bbb.....',
      '............'
    ]
  });
  // Happy Hour mission patch (24 x 24): gold ring, red field, a cocktail glass with an orbit and two stars
  PIX.SPRITES.hhpatch = (function () {
    const N = 24, c = 11.5, g = Array.from({ length: N }, () => Array(N).fill('.'));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const r = Math.hypot(x - c, y - c);
      if (r > 11.9) continue;
      g[y][x] = r > 11 ? 'y' : r > 9.4 ? 'Y' : r > 8.6 ? 'y' : ((x - c) + (y - c) > 6 ? 'r' : 'R');
    }
    for (let x = 5; x <= 8; x++) if (g[2][x] === 'Y') g[2][x] = 'L';                 // highlight on the ring
    const put = (x, y, ch) => { if (y >= 0 && y < N && x >= 0 && x < N) g[y][x] = ch; };
    // orbit (behind the glass)
    const orb = [[4, 13], [5, 14], [6, 14], [7, 15], [8, 15], [15, 8], [16, 8], [17, 9], [18, 9], [19, 10]];
    orb.forEach(([x, y]) => put(x, y, 'c'));
    // martini glass
    for (let x = 6; x <= 17; x++) put(x, 6, 'W');
    for (let j = 1; j <= 5; j++) { const y = 6 + j, x0 = 6 + j, x1 = 17 - j; put(x0, y, 'W'); put(x1, y, 'W'); for (let x = x0 + 1; x < x1; x++) put(x, y, j < 3 ? 'L' : 'Y'); }
    for (let y = 12; y <= 15; y++) { put(11, y, 'W'); put(12, y, 'w'); }
    for (let x = 8; x <= 15; x++) put(x, 16, x < 12 ? 'W' : 'w');
    put(14, 7, 'G'); put(15, 5, 'g'); put(16, 4, 'g');                              // olive on a pick
    // stars
    put(5, 8, 'L'); put(4, 8, 'Y'); put(6, 8, 'Y'); put(5, 7, 'Y'); put(5, 9, 'Y');
    put(18, 15, 'L'); put(17, 15, 'Y'); put(19, 15, 'Y'); put(18, 14, 'Y'); put(18, 16, 'Y');
    return g.map((r) => r.join(''));
  })();
})();
