// Unit classes: five banner heroes against six kinds of foe, each with a
// distinct silhouette, weapon reach and a role the others cannot fill.
'use strict';
var EB = window.EB || (window.EB = {});

EB.CLASSES = {
  knight:   { label: 'Knight',   hp: 30, atk: 11, def: 6, mov: 4, minR: 1, maxR: 1, hit: 92, speed: 5,
              ability: 'Shieldwall: takes 2 less damage from counterattacks.' },
  archer:   { label: 'Archer',   hp: 20, atk: 10, def: 3, mov: 4, minR: 2, maxR: 3, hit: 90, speed: 8,
              ability: 'Longbow: range 2-3, +1 range from a hill. Cannot counter up close.' },
  mage:     { label: 'Mage',     hp: 18, atk: 13, def: 2, mov: 4, minR: 1, maxR: 2, hit: 86, speed: 6,
              ability: 'Ember burst: splash damage to enemies beside the target.' },
  cleric:   { label: 'Cleric',   hp: 21, atk: 7,  def: 4, mov: 4, minR: 1, maxR: 2, hit: 88, speed: 7,
              ability: 'Mend: heal an ally in range 1-2 for 12 HP instead of attacking.' },
  lancer:   { label: 'Lancer',   hp: 26, atk: 12, def: 4, mov: 7, minR: 1, maxR: 1, hit: 90, speed: 10,
              ability: 'Charge: +4 damage after moving 4 or more tiles.' },
  raider:   { label: 'Raider',   hp: 22, atk: 10, def: 3, mov: 5, minR: 1, maxR: 1, hit: 88, speed: 7,
              ability: 'Fast spearman who hunts wounded heroes.' },
  brute:    { label: 'Brute',    hp: 36, atk: 13, def: 5, mov: 3, minR: 1, maxR: 1, hit: 82, speed: 3,
              ability: 'Slow wall of muscle with a huge axe.' },
  skirmisher:{ label: 'Skirmisher', hp: 19, atk: 9, def: 3, mov: 5, minR: 1, maxR: 2, hit: 90, speed: 9,
              ability: 'Throws knives at range 1-2, then slips away.' },
  hexer:    { label: 'Hexer',    hp: 18, atk: 12, def: 2, mov: 4, minR: 1, maxR: 2, hit: 85, speed: 6,
              ability: 'Dark magic that ignores half of armour.' },
  acolyte:  { label: 'Acolyte',  hp: 19, atk: 6,  def: 3, mov: 4, minR: 1, maxR: 2, hit: 85, speed: 6,
              ability: 'Heals the most wounded ally each turn.' },
  warlord:  { label: 'Warlord',  hp: 48, atk: 15, def: 7, mov: 4, minR: 1, maxR: 1, hit: 90, speed: 6,
              ability: 'BOSS — Vex of Bannerfall. His fall ends the war.' }
};

EB.HERO_NAMES = ['Ser Brann', 'Wren', 'Ilya', 'Sister Maud', 'Cato'];
EB.HERO_CLASSES = ['knight', 'archer', 'mage', 'cleric', 'lancer'];
EB.FOE_NAMES = {
  raider: 'Raider', brute: 'Brute', skirmisher: 'Skirmisher',
  hexer: 'Hexer', acolyte: 'Acolyte', warlord: 'Vex, Warlord'
};

var nextUnitId = 1;
EB.makeUnit = function makeUnit(classKey, side, name, col, row) {
  var spec = EB.CLASSES[classKey];
  return {
    id: nextUnitId++,
    classKey: classKey,
    label: spec.label,
    ability: spec.ability,
    side: side,
    name: name,
    col: col, row: row,
    drawX: 0, drawY: 0,
    hp: spec.hp, maxHp: spec.hp,
    atk: spec.atk, def: spec.def, mov: spec.mov,
    minR: spec.minR, maxR: spec.maxR, hit: spec.hit, speed: spec.speed,
    acted: false, alive: true, movedTiles: 0, flash: 0, bobSeed: nextUnitId * 1.37
  };
};

EB.buildArmies = function buildArmies(stage) {
  var units = [];
  stage.playerStart.forEach(function placeHero(pos, i) {
    units.push(EB.makeUnit(EB.HERO_CLASSES[i], 'player', EB.HERO_NAMES[i], pos[0], pos[1]));
  });
  var counts = {};
  stage.enemyStart.forEach(function placeFoe(entry) {
    var classKey = entry[0];
    counts[classKey] = (counts[classKey] || 0) + 1;
    var name = EB.FOE_NAMES[classKey];
    if (classKey !== 'warlord' && counts[classKey] > 1) name += ' ' + counts[classKey];
    units.push(EB.makeUnit(classKey, 'enemy', name, entry[1], entry[2]));
  });
  units.forEach(function snapToTile(unit) {
    var c = EB.tileCenter(unit.col, unit.row);
    unit.drawX = c.x; unit.drawY = c.y;
  });
  return units;
};

EB.unitAt = function unitAt(units, col, row) {
  for (var i = 0; i < units.length; i++) {
    var u = units[i];
    if (u.alive && u.col === col && u.row === row) return u;
  }
  return null;
};

EB.livingSide = function livingSide(units, side) {
  return units.filter(function isLiving(u) { return u.alive && u.side === side; });
};
