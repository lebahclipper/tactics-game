// Enemy brain: each foe scores every square it can reach by the damage it
// could deal from there, the cover it would stand in, and how close it gets
// to a wounded hero — then walks the best plan. Acolytes mend instead.
'use strict';
var EB = window.EB || (window.EB = {});

EB.planEnemyTurn = function planEnemyTurn(game, unit) {
  if (unit.classKey === 'acolyte') {
    var patient = EB.mostWoundedAlly(game, unit);
    if (patient) {
      var healPlan = EB.planApproach(game, unit, patient, 2);
      if (healPlan) return { kind: 'heal', path: healPlan.path, target: patient };
    }
  }
  var reachable = EB.reachableTiles(game.stage, game.units, unit);
  var heroes = EB.livingSide(game.units, 'player');
  var best = null;
  Object.keys(reachable).forEach(function scoreSquare(key) {
    var tile = reachable[key];
    var ground = EB.terrainAt(game.stage, tile.col, tile.row);
    var ghost = { col: tile.col, row: tile.row, classKey: unit.classKey,
                  minR: unit.minR, maxR: unit.maxR, atk: unit.atk, hit: unit.hit,
                  movedTiles: tile.cost, name: unit.name };
    var score = ground.defense * 2 + ground.evade * 0.08;
    var target = null;
    heroes.forEach(function weighHero(hero) {
      var dist = Math.abs(hero.col - tile.col) + Math.abs(hero.row - tile.row);
      score -= dist * 0.55;                       // drift toward the fight
      if (hero.hp <= hero.maxHp * 0.4) score -= dist * 0.5; // finish the wounded
      if (EB.inWeaponRange(game.stage, ghost, hero)) {
        var f = EB.forecastStrike(game.stage, ghost, hero, false);
        var value = f.damage * (f.hit / 100) * 3;
        if (f.damage >= hero.hp) value += 40;     // a kill is worth lunging for
        if (hero.classKey === 'cleric' || hero.classKey === 'mage') value += 6;
        if (!target || value > target.value) target = { hero: hero, value: value };
      }
    });
    if (target) score += target.value;
    if (!best || score > best.score) {
      best = { score: score, tile: tile, target: target ? target.hero : null };
    }
  });
  if (!best) return { kind: 'wait', path: [{ col: unit.col, row: unit.row }] };
  var path = EB.pathToTile(reachable, best.tile.col, best.tile.row);
  if (best.target) return { kind: 'attack', path: path, target: best.target };
  return { kind: 'advance', path: path };
};

EB.mostWoundedAlly = function mostWoundedAlly(game, unit) {
  var worst = null;
  game.units.forEach(function checkAlly(other) {
    if (!other.alive || other.side !== unit.side || other === unit) return;
    if (other.hp >= other.maxHp) return;
    if (!worst || other.hp / other.maxHp < worst.hp / worst.maxHp) worst = other;
  });
  return worst;
};

// Walk toward `goal` until within `wantRange`, for healers and stragglers.
EB.planApproach = function planApproach(game, unit, goal, wantRange) {
  var reachable = EB.reachableTiles(game.stage, game.units, unit);
  var best = null;
  Object.keys(reachable).forEach(function scoreApproach(key) {
    var tile = reachable[key];
    var dist = Math.abs(goal.col - tile.col) + Math.abs(goal.row - tile.row);
    var score = -Math.abs(dist - wantRange) * 4 - tile.cost * 0.1;
    if (dist >= 1 && dist <= wantRange) score += 30;
    if (!best || score > best.score) best = { score: score, tile: tile, dist: dist };
  });
  if (!best || best.dist > wantRange || best.dist < 1) return null;
  return { path: EB.pathToTile(reachable, best.tile.col, best.tile.row) };
};
