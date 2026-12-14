// Terrain rules and the three campaign maps of Ember Banner.
// Each map is 12x9 characters; the legend below gives every tile a cost,
// a defence bonus and a plain-English effect the HUD can quote.
'use strict';
var EB = window.EB || (window.EB = {});

EB.TERRAIN = {
  '.': { name: 'Meadow',    cost: 1,        defense: 0, evade: 0,  effect: 'Open ground.' },
  'R': { name: 'Old Road',  cost: 1,        defense: 0, evade: 0,  effect: 'Fast, but no cover.' },
  'F': { name: 'Pinewood',  cost: 2,        defense: 2, evade: 15, effect: '+2 DEF, +15% evade. Costs 2 to enter.' },
  'H': { name: 'High Hill', cost: 2,        defense: 1, evade: 5,  effect: '+1 DEF. Archers & mages gain +1 range.' },
  'V': { name: 'Village',   cost: 1,        defense: 1, evade: 0,  effect: '+1 DEF. Heals 4 HP each turn.' },
  'B': { name: 'Fortress',  cost: 1,        defense: 3, evade: 10, effect: '+3 DEF, heals 5. Hold it 2 turns to win.' },
  '=': { name: 'Bridge',    cost: 1,        defense: 0, evade: 0,  effect: 'The only way across the river.' },
  '~': { name: 'River',     cost: Infinity, defense: 0, evade: 0,  effect: 'Impassable. Find the bridge.' },
  'M': { name: 'Crag',      cost: Infinity, defense: 0, evade: 0,  effect: 'Impassable rock.' }
};

EB.terrainAt = function terrainAt(stage, col, row) {
  var ch = stage.map[row].charAt(col);
  return EB.TERRAIN[ch] || EB.TERRAIN['.'];
};

EB.terrainCharAt = function terrainCharAt(stage, col, row) {
  return stage.map[row].charAt(col);
};

EB.STAGES = [
  {
    name: 'Stage 1 — The River Ford',
    objective: 'Rout the raiders, or hold the fortress for 2 turns.',
    map: [
      '..F....~~.F.',
      '.F..H..~~..B',
      '....F..==...',
      '.V...F.~~.F.',
      '..H....~~...',
      '....F..==.H.',
      '.F.....~~...',
      '...H.F.~~.V.',
      '..F....~~.F.'
    ],
    playerStart: [[1, 4], [0, 2], [0, 6], [1, 7], [2, 4]],
    enemyStart: [
      ['raider', 9, 3], ['brute', 10, 5], ['skirmisher', 8, 6],
      ['hexer', 10, 2], ['raider', 9, 7], ['acolyte', 11, 4]
    ]
  },
  {
    name: 'Stage 2 — Pinewood Ambush',
    objective: 'Clear the pinewood. Forest cover beats raw strength.',
    map: [
      'F.F..M...F.F',
      '.F.F....F...',
      '..H.FF...H..',
      'F...F..V..F.',
      '.F....FF....',
      '...FF....F..',
      '.H..F..F..H.',
      'F....V...F..',
      '..F.F...F.B.'
    ],
    playerStart: [[1, 4], [0, 3], [0, 5], [1, 6], [2, 4]],
    enemyStart: [
      ['skirmisher', 8, 2], ['brute', 9, 4], ['hexer', 10, 3],
      ['raider', 8, 6], ['skirmisher', 10, 6], ['acolyte', 11, 5],
      ['brute', 9, 7]
    ]
  },
  {
    name: 'Stage 3 — Bannerfall Keep',
    objective: 'Defeat Warlord Vex, or seize his keep and hold it.',
    map: [
      '..F..M....F.',
      '.H....~~..B.',
      '....F.~~....',
      '.V....==..F.',
      '..F...~~.H..',
      '....H.~~....',
      '.F....==..V.',
      '...F..~~....',
      '..H...~~.F..'
    ],
    playerStart: [[1, 4], [0, 2], [0, 6], [1, 7], [2, 3]],
    enemyStart: [
      ['warlord', 10, 3], ['brute', 9, 5], ['hexer', 10, 6],
      ['skirmisher', 8, 2], ['raider', 9, 7], ['acolyte', 11, 4],
      ['brute', 8, 4], ['skirmisher', 10, 1]
    ]
  }
];
