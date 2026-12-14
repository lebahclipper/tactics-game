// Combat maths: a forecast the player reads before committing, then the
// strike itself — hit roll, criticals, terrain defence, counterattack,
// mage splash and the lancer's charge bonus.
'use strict';
var EB = window.EB || (window.EB = {});

EB.forecastStrike = function forecastStrike(stage, attacker, defender, isCounter) {
  var ground = EB.terrainAt(stage, defender.col, defender.row);
  var armour = defender.def + ground.defense;
  if (attacker.classKey === 'hexer') armour = Math.floor(armour / 2);
  var charge = (attacker.classKey === 'lancer' && attacker.movedTiles >= 4 && !isCounter) ? 4 : 0;
  var damage = Math.max(1, attacker.atk + charge - armour);
  if (isCounter) damage = Math.max(1, Math.floor(damage * 0.75));
  if (defender.classKey === 'knight' && isCounter) damage = Math.max(1, damage - 2);
  var hit = EB.clamp(attacker.hit - ground.evade, 35, 99);
  return { damage: damage, hit: hit, crit: 10, charge: charge, ground: ground };
};

EB.forecastExchange = function forecastExchange(stage, attacker, defender) {
  var strike = EB.forecastStrike(stage, attacker, defender, false);
  var counter = null;
  if (EB.inWeaponRange(stage, defender, attacker)) {
    counter = EB.forecastStrike(stage, defender, attacker, true);
  }
  return { strike: strike, counter: counter };
};

// Resolves one swing. Returns a report the renderer turns into floating
// text and particles; `events` collects splash victims for the mage.
EB.resolveStrike = function resolveStrike(game, attacker, defender, isCounter, events) {
  var f = EB.forecastStrike(game.stage, attacker, defender, isCounter);
  var report = { attacker: attacker, defender: defender, hit: false, crit: false, damage: 0, killed: false };
  if (!game.rng.chance(f.hit)) {
    events.push({ kind: 'miss', unit: defender, text: 'MISS — ' + f.ground.name + ' cover!' });
    game.log(attacker.name + ' misses ' + defender.name + ' (' + f.hit + '% to hit, ' + f.ground.name + ' cover).');
    return report;
  }
  var damage = f.damage;
  report.hit = true;
  if (game.rng.chance(f.crit)) { damage = Math.floor(damage * 1.6); report.crit = true; }
  report.damage = damage;
  defender.hp -= damage;
  defender.flash = 1;
  events.push({ kind: report.crit ? 'crit' : 'hit', unit: defender, text: (report.crit ? 'CRIT ' : '') + '-' + damage });
  game.log(attacker.name + (isCounter ? ' counters ' : ' hits ') + defender.name + ' for ' + damage + (report.crit ? ' (critical!)' : '') + '.');
  if (attacker.classKey === 'mage' && !isCounter) {
    game.units.forEach(function splashVictim(other) {
      if (!other.alive || other === defender || other.side === attacker.side) return;
      if (EB.manhattan(other, defender) !== 1) return;
      var splash = Math.max(1, Math.floor(damage / 2));
      other.hp -= splash; other.flash = 1;
      events.push({ kind: 'splash', unit: other, text: 'splash -' + splash });
      game.log('Ember splash scorches ' + other.name + ' for ' + splash + '.');
      if (other.hp <= 0) EB.fellUnit(game, other, events);
    });
  }
  if (defender.hp <= 0) { report.killed = true; EB.fellUnit(game, defender, events); }
  return report;
};

EB.fellUnit = function fellUnit(game, unit, events) {
  unit.hp = 0;
  unit.alive = false;
  events.push({ kind: 'fall', unit: unit, text: unit.name + ' falls!' });
  game.log(unit.name + ' has fallen.');
};

EB.resolveExchange = function resolveExchange(game, attacker, defender) {
  var events = [];
  var first = EB.resolveStrike(game, attacker, defender, false, events);
  if (defender.alive && EB.inWeaponRange(game.stage, defender, attacker)) {
    EB.resolveStrike(game, defender, attacker, true, events);
  }
  return { events: events, first: first };
};

EB.healUnit = function healUnit(game, healer, patient, amount) {
  var healed = Math.min(amount, patient.maxHp - patient.hp);
  patient.hp += healed;
  game.log(healer.name + ' mends ' + patient.name + ' for ' + healed + ' HP.');
  return [{ kind: 'heal', unit: patient, text: '+' + healed + ' HP' }];
};
