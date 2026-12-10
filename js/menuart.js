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
})();
