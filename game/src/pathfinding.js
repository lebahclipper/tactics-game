// Movement and weapon-range geometry: Dijkstra over terrain costs for the
// blue move overlay, and Manhattan rings for the red attack overlay.
'use strict';
var EB = window.EB || (window.EB = {});

EB.effectiveMaxRange = function effectiveMaxRange(stage, unit) {
  var bonus = 0;
  if ((unit.classKey === 'archer' || unit.classKey === 'mage') &&
      EB.terrainCharAt(stage, unit.col, unit.row) === 'H') bonus = 1;
  return unit.maxR + bonus;
};

EB.inWeaponRange = function inWeaponRange(stage, attacker, target) {
  var d = EB.manhattan(attacker, target);
  return d >= attacker.minR && d <= EB.effectiveMaxRange(stage, attacker);
};

// Every tile `unit` can reach this turn, with the path cost and a parent
// pointer so the UI can draw the exact route the unit will walk.
EB.reachableTiles = function reachableTiles(stage, units, unit) {
  var best = {};
  var startKey = EB.keyOf(unit.col, unit.row);
  best[startKey] = { col: unit.col, row: unit.row, cost: 0, from: null };
  var frontier = [best[startKey]];
  var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (frontier.length) {
    frontier.sort(function byCost(a, b) { return a.cost - b.cost; });
    var node = frontier.shift();
    if (best[EB.keyOf(node.col, node.row)].cost < node.cost) continue;
    for (var i = 0; i < dirs.length; i++) {
      var col = node.col + dirs[i][0];
      var row = node.row + dirs[i][1];
      if (col < 0 || row < 0 || col >= EB.COLS || row >= EB.ROWS) continue;
      var step = EB.terrainAt(stage, col, row).cost;
      if (!isFinite(step)) continue;
      var occupant = EB.unitAt(units, col, row);
      if (occupant && occupant.side !== unit.side) continue; // cannot pass through foes
      var cost = node.cost + step;
      if (cost > unit.mov) continue;
      var key = EB.keyOf(col, row);
      if (!best[key] || cost < best[key].cost) {
        best[key] = { col: col, row: row, cost: cost, from: node };
        frontier.push(best[key]);
      }
    }
  }
  // Allies may be passed through but nobody may stop on an occupied tile.
  Object.keys(best).forEach(function pruneOccupied(key) {
    var tile = best[key];
    var occupant = EB.unitAt(units, tile.col, tile.row);
    if (occupant && occupant !== unit) delete best[key];
  });
  return best;
};

EB.pathToTile = function pathToTile(reachable, col, row) {
  var node = reachable[EB.keyOf(col, row)];
  if (!node) return null;
  var path = [];
  while (node) { path.unshift({ col: node.col, row: node.row }); node = node.from; }
  return path;
};

// Tiles a unit could strike from a given square (used for range overlays).
EB.attackTilesFrom = function attackTilesFrom(stage, unit, col, row) {
  var ghost = { col: col, row: row, classKey: unit.classKey, minR: unit.minR, maxR: unit.maxR };
  var maxR = EB.effectiveMaxRange(stage, ghost);
  var tiles = [];
  for (var c = 0; c < EB.COLS; c++) {
    for (var r = 0; r < EB.ROWS; r++) {
      var d = Math.abs(c - col) + Math.abs(r - row);
      if (d >= unit.minR && d <= maxR) tiles.push({ col: c, row: r });
    }
  }
  return tiles;
};

EB.targetsInRange = function targetsInRange(stage, units, unit) {
  return units.filter(function isTarget(other) {
    return other.alive && other.side !== unit.side && EB.inWeaponRange(stage, unit, other);
  });
};

EB.healTargetsInRange = function healTargetsInRange(units, unit) {
  if (unit.classKey !== 'cleric') return [];
  return units.filter(function isPatient(other) {
    if (!other.alive || other.side !== unit.side || other === unit) return false;
    var d = EB.manhattan(unit, other);
    return d >= 1 && d <= 2 && other.hp < other.maxHp;
  });
};
