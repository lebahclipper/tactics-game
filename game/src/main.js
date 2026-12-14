// Ember Banner game flow: stage setup, the player/enemy phase loop,
// animated movement, combat resolution, win/lose checks and the staged
// screenshot scenes (?shot=cover|battle|boss|victory).
'use strict';
var EB = window.EB || (window.EB = {});

EB.createGame = function createGame(seed) {
  var game = {
    seed: seed,
    rng: EB.makeRng(seed),
    screen: 'title',
    stageIndex: 0,
    stage: EB.STAGES[0],
    units: [],
    turn: 1,
    totalTurns: 0,
    phase: 'player',
    selected: null,
    mode: 'idle', // idle | selected | moved | animating
    reachable: null,
    threatTiles: null,
    hoverTile: null,
    hoverUnit: null,
    cursorTile: { col: 1, row: 4 },
    forecast: null,
    capture: 0,
    logLines: [],
    floats: [],
    particles: [],
    banner: null,
    helpOpen: false,
    buttons: [],
    time: 0,
    enemyQueue: [],
    log: function logLine(text) {
      game.logLines.push(text);
      if (game.logLines.length > 40) game.logLines.shift();
      var status = document.getElementById('status');
      if (status) status.textContent = text;
    }
  };
  EB.setupStage(game, 0);
  return game;
};

EB.setupStage = function setupStage(game, stageIndex) {
  game.stageIndex = stageIndex;
  game.stage = EB.STAGES[stageIndex];
  game.units = EB.buildArmies(game.stage);
  game.turn = 1;
  game.phase = 'player';
  game.selected = null;
  game.mode = 'idle';
  game.reachable = null;
  game.threatTiles = null;
  game.forecast = null;
  game.capture = 0;
  game.floats = [];
  game.particles = [];
  game.log(game.stage.name + ' — ' + game.stage.objective);
};

EB.startBattle = function startBattle(game) {
  game.screen = 'battle';
  game.banner = { text: 'YOUR PHASE', sub: game.stage.name + ' · Turn 1', until: game.time + 1400 };
  EB.Audio.turn();
};

EB.selectUnit = function selectUnit(game, unit) {
  game.selected = unit;
  game.mode = 'selected';
  game.reachable = EB.reachableTiles(game.stage, game.units, unit);
  // Threat ring: everywhere this unit could strike after any legal move.
  var seen = {};
  game.threatTiles = [];
  Object.keys(game.reachable).forEach(function addThreat(key) {
    var tile = game.reachable[key];
    EB.attackTilesFrom(game.stage, unit, tile.col, tile.row).forEach(function markThreat(t) {
      var k = EB.keyOf(t.col, t.row);
      if (!seen[k]) { seen[k] = true; game.threatTiles.push(t); }
    });
  });
  EB.updateForecast(game);
  EB.Audio.select();
};

EB.deselect = function deselect(game) {
  game.selected = null;
  game.mode = 'idle';
  game.reachable = null;
  game.threatTiles = null;
  game.forecast = null;
};

EB.updateForecast = function updateForecast(game) {
  game.forecast = null;
  if (!game.selected || !game.hoverUnit) return;
  var foe = game.hoverUnit;
  if (foe.side === 'enemy' && EB.inWeaponRange(game.stage, game.selected, foe)) {
    game.forecast = {
      attacker: game.selected,
      defender: foe,
      exchange: EB.forecastExchange(game.stage, game.selected, foe)
    };
  }
};

// Walk a unit along a path with a little hop per tile, then run `done`.
EB.animateMove = function animateMove(game, unit, path, done) {
  if (!path || path.length <= 1) {
    unit.movedTiles = 0;
    if (done) done();
    return;
  }
  game.mode = 'animating';
  unit.movedTiles = path.length - 1;
  var step = 1;
  EB.Audio.move();
  function hop() {
    if (step >= path.length) {
      unit.col = path[path.length - 1].col;
      unit.row = path[path.length - 1].row;
      var end = EB.tileCenter(unit.col, unit.row);
      unit.drawX = end.x; unit.drawY = end.y;
      if (done) done();
      return;
    }
    var from = EB.tileCenter(path[step - 1].col, path[step - 1].row);
    var to = EB.tileCenter(path[step].col, path[step].row);
    var started = performance.now();
    function frame(now) {
      var t = Math.min(1, (now - started) / 130);
      unit.drawX = from.x + (to.x - from.x) * t;
      unit.drawY = from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 9;
      if (t < 1) requestAnimationFrame(frame);
      else { step++; hop(); }
    }
    requestAnimationFrame(frame);
  }
  hop();
};

EB.spawnEventFx = function spawnEventFx(game, events) {
  events.forEach(function fxFor(event, i) {
    var c = EB.tileCenter(event.unit.col, event.unit.row);
    var colors = { hit: '#ffd977', crit: '#ff9a3c', miss: '#cfd8e8', heal: '#8fe8a8', splash: '#ffb37a', fall: '#ff8a7a' };
    game.floats.push({
      text: event.text, x: c.x, y: c.y - 56 - i * 6,
      life: 1.6, size: event.kind === 'crit' || event.kind === 'fall' ? 24 : 19,
      color: colors[event.kind] || '#ffffff'
    });
    var burst = event.kind === 'heal' ? '#8fe8a8' : event.kind === 'miss' ? '#cfd8e8' : '#ffb37a';
    for (var p = 0; p < 14; p++) {
      var angle = game.rng.next() * Math.PI * 2;
      var speed = 30 + game.rng.next() * 90;
      game.particles.push({
        x: c.x, y: c.y - 8,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 50,
        life: 0.7 + game.rng.next() * 0.5,
        size: 2 + game.rng.next() * 3.5, color: burst
      });
    }
  });
};

EB.playStrikeSound = function playStrikeSound(attacker, events) {
  var missed = events.some(function isMiss(e) { return e.kind === 'miss'; });
  if (attacker.classKey === 'mage' || attacker.classKey === 'hexer') EB.Audio.magic();
  else if (attacker.classKey === 'archer' || attacker.classKey === 'skirmisher') EB.Audio.bow();
  else EB.Audio.sword();
  if (missed) setTimeout(function missSound() { EB.Audio.miss(); }, 120);
  else setTimeout(function hurtSound() { EB.Audio.hurt(); }, 120);
};

// A hero attacks (or the cleric heals); then their turn is spent.
EB.heroActOn = function heroActOn(game, target) {
  var hero = game.selected;
  if (!hero || game.mode === 'animating') return;
  if (hero.classKey === 'cleric' && target.side === 'player') {
    EB.spawnEventFx(game, EB.healUnit(game, hero, target, 12));
    EB.Audio.heal();
  } else {
    var result = EB.resolveExchange(game, hero, target);
    EB.spawnEventFx(game, result.events);
    EB.playStrikeSound(hero, result.events);
  }
  hero.acted = true;
  EB.deselect(game);
  EB.checkStageEnd(game);
  EB.maybeAutoEndPhase(game);
};

EB.heroWait = function heroWait(game) {
  if (!game.selected) return;
  game.log(game.selected.name + ' holds position on ' +
    EB.terrainAt(game.stage, game.selected.col, game.selected.row).name + '.');
  game.selected.acted = true;
  EB.deselect(game);
  EB.maybeAutoEndPhase(game);
};

EB.maybeAutoEndPhase = function maybeAutoEndPhase(game) {
  if (game.screen !== 'battle' || game.phase !== 'player') return;
  var ready = EB.livingSide(game.units, 'player')
    .some(function canStillAct(u) { return !u.acted; });
  if (!ready) setTimeout(function autoEnd() { EB.endPlayerPhase(game); }, 450);
};

EB.endPlayerPhase = function endPlayerPhase(game) {
  if (game.screen !== 'battle' || game.phase !== 'player') return;
  EB.deselect(game);
  // Fortress capture: a hero standing on it at phase end banks a hold turn.
  var holder = EB.livingSide(game.units, 'player').filter(function onFortress(u) {
    return EB.terrainCharAt(game.stage, u.col, u.row) === 'B';
  })[0];
  if (holder) {
    game.capture++;
    game.log(holder.name + ' holds the fortress (' + game.capture + '/2).');
    if (game.capture >= 2) { EB.winStage(game, 'The fortress is yours!'); return; }
  } else if (game.capture > 0) {
    game.capture = 0;
    game.log('The fortress stands empty — the hold is broken.');
  }
  game.phase = 'enemy';
  game.banner = { text: 'ENEMY PHASE', sub: 'The Bannerfall host moves…', until: game.time + 1300 };
  EB.Audio.turn();
  game.enemyQueue = EB.livingSide(game.units, 'enemy')
    .slice().sort(function bySpeed(a, b) { return b.speed - a.speed; });
  setTimeout(function firstEnemy() { EB.runNextEnemy(game); }, 950);
};

EB.runNextEnemy = function runNextEnemy(game) {
  if (game.screen !== 'battle') return;
  var unit = null;
  while (game.enemyQueue.length) {
    var candidate = game.enemyQueue.shift();
    if (candidate.alive) { unit = candidate; break; }
  }
  if (!unit) { EB.startPlayerPhase(game); return; }
  var plan = EB.planEnemyTurn(game, unit);
  EB.animateMove(game, unit, plan.path, function afterEnemyMove() {
    if (plan.kind === 'attack' && plan.target.alive &&
        EB.inWeaponRange(game.stage, unit, plan.target)) {
      var result = EB.resolveExchange(game, unit, plan.target);
      EB.spawnEventFx(game, result.events);
      EB.playStrikeSound(unit, result.events);
    } else if (plan.kind === 'heal' && plan.target.alive) {
      EB.spawnEventFx(game, EB.healUnit(game, unit, plan.target, 10));
      EB.Audio.heal();
    } else {
      game.log(unit.name + ' advances.');
    }
    unit.acted = true;
    if (EB.checkStageEnd(game)) return;
    setTimeout(function nextEnemy() { EB.runNextEnemy(game); }, 520);
  });
};

EB.startPlayerPhase = function startPlayerPhase(game) {
  game.turn++;
  game.totalTurns++;
  game.phase = 'player';
  game.units.forEach(function refreshUnit(unit) {
    unit.acted = false;
    unit.movedTiles = 0;
    if (!unit.alive) return;
    var ch = EB.terrainCharAt(game.stage, unit.col, unit.row);
    var heal = ch === 'B' ? 5 : ch === 'V' ? 4 : 0;
    if (heal && unit.hp < unit.maxHp) {
      unit.hp = Math.min(unit.maxHp, unit.hp + heal);
      game.log(unit.name + ' recovers ' + heal + ' HP at the ' +
        EB.terrainAt(game.stage, unit.col, unit.row).name + '.');
    }
  });
  game.banner = { text: 'YOUR PHASE', sub: game.stage.name + ' · Turn ' + game.turn, until: game.time + 1300 };
  EB.Audio.turn();
  game.log('— Turn ' + game.turn + ': your phase. —');
};

EB.checkStageEnd = function checkStageEnd(game) {
  if (game.screen !== 'battle') return true;
  if (EB.livingSide(game.units, 'player').length === 0) {
    game.screen = 'defeat';
    EB.Audio.defeat();
    game.log('All heroes have fallen.');
    return true;
  }
  var foes = EB.livingSide(game.units, 'enemy');
  var warlordDown = game.stageIndex === 2 &&
    !game.units.some(function warlordAlive(u) { return u.classKey === 'warlord' && u.alive; });
  if (foes.length === 0 || warlordDown) {
    EB.winStage(game, warlordDown && foes.length ? 'Warlord Vex has fallen!' : 'Every foe is routed!');
    return true;
  }
  return false;
};

EB.winStage = function winStage(game, reason) {
  game.log(reason);
  EB.Audio.victory();
  game.screen = game.stageIndex >= EB.STAGES.length - 1 ? 'victory' : 'stageclear';
};

EB.advanceFromEndScreen = function advanceFromEndScreen(game) {
  if (game.screen === 'stageclear') {
    // Heroes carry their wounds into the next stage, partly mended.
    var wounds = {};
    game.units.forEach(function recordWound(u) {
      if (u.side === 'player') wounds[u.classKey] = u.alive ? Math.min(u.maxHp, u.hp + 10) : 12;
    });
    EB.setupStage(game, game.stageIndex + 1);
    game.units.forEach(function applyWound(u) {
      if (u.side === 'player' && wounds[u.classKey]) u.hp = wounds[u.classKey];
    });
    EB.startBattle(game);
  } else if (game.screen === 'victory') {
    game.totalTurns = 0;
    EB.setupStage(game, 0);
    EB.startBattle(game);
  } else if (game.screen === 'defeat') {
    EB.setupStage(game, game.stageIndex);
    EB.startBattle(game);
  }
};

// ---- Staged screenshot scenes ----------------------------------------------
// Each ?shot= scene is a real mid-battle state of the game's own systems:
// units repositioned, wounds taken, a hero selected with move/attack
// overlays and a live damage forecast on the panel.
EB.placeUnit = function placeUnit(game, classKey, side, col, row, hp) {
  var unit = game.units.filter(function match(u) {
    return u.classKey === classKey && u.side === side && u.alive;
  })[0];
  if (!unit) return null;
  unit.col = col; unit.row = row;
  if (hp) unit.hp = hp;
  var c = EB.tileCenter(col, row);
  unit.drawX = c.x; unit.drawY = c.y;
  return unit;
};

EB.stageShotScene = function stageShotScene(game, shot) {
  game.screen = 'battle';
  game.phase = 'player';
  if (shot === 'cover') {
    EB.setupStage(game, 0);
    game.turn = 3;
    EB.placeUnit(game, 'knight', 'player', 6, 4, 24);
    EB.placeUnit(game, 'mage', 'player', 4, 6, 15);
    EB.placeUnit(game, 'cleric', 'player', 3, 5, 21);
    EB.placeUnit(game, 'lancer', 'player', 6, 5, 26);
    EB.placeUnit(game, 'raider', 'enemy', 8, 2, 16);
    EB.placeUnit(game, 'brute', 'enemy', 9, 4, 30);
    EB.placeUnit(game, 'skirmisher', 'enemy', 9, 6, 19);
    EB.placeUnit(game, 'hexer', 'enemy', 10, 1, 18);
    EB.placeUnit(game, 'acolyte', 'enemy', 10, 4, 19);
    var archer = EB.placeUnit(game, 'archer', 'player', 5, 2, 20);
    game.logLines = [
      'Ser Brann holds the ford against the raiders.',
      'Cato charges across the bridge!',
      'Wren sights the raider across the river…'
    ];
    game.hoverTile = { col: 8, row: 2 };
    game.hoverUnit = EB.unitAt(game.units, 8, 2);
    EB.selectUnit(game, archer);
  } else if (shot === 'battle') {
    EB.setupStage(game, 1);
    game.turn = 4;
    EB.placeUnit(game, 'knight', 'player', 5, 4, 19);
    EB.placeUnit(game, 'archer', 'player', 4, 2, 14);
    EB.placeUnit(game, 'cleric', 'player', 4, 5, 21);
    EB.placeUnit(game, 'lancer', 'player', 6, 6, 22);
    EB.placeUnit(game, 'skirmisher', 'enemy', 7, 3, 12);
    EB.placeUnit(game, 'brute', 'enemy', 8, 4, 27);
    EB.placeUnit(game, 'hexer', 'enemy', 9, 3, 18);
    EB.placeUnit(game, 'raider', 'enemy', 8, 6, 22);
    EB.placeUnit(game, 'acolyte', 'enemy', 10, 5, 19);
    var mage = EB.placeUnit(game, 'mage', 'player', 6, 4, 16);
    game.logLines = [
      'Ambush in the pinewood! Forest cover saves Wren.',
      'Sister Maud mends Ser Brann for 12 HP.',
      'Ilya gathers embers — splash will catch both foes.'
    ];
    game.hoverTile = { col: 7, row: 3 };
    game.hoverUnit = EB.unitAt(game.units, 7, 3);
    EB.selectUnit(game, mage);
  } else if (shot === 'boss') {
    EB.setupStage(game, 2);
    game.turn = 6;
    EB.placeUnit(game, 'knight', 'player', 7, 4, 17);
    EB.placeUnit(game, 'archer', 'player', 5, 3, 20);
    EB.placeUnit(game, 'mage', 'player', 5, 6, 13);
    EB.placeUnit(game, 'cleric', 'player', 6, 6, 21);
    EB.placeUnit(game, 'brute', 'enemy', 9, 5, 24);
    EB.placeUnit(game, 'hexer', 'enemy', 10, 6, 18);
    EB.placeUnit(game, 'skirmisher', 'enemy', 8, 2, 19);
    EB.placeUnit(game, 'acolyte', 'enemy', 11, 4, 19);
    EB.placeUnit(game, 'warlord', 'enemy', 9, 3, 31);
    var lancer = EB.placeUnit(game, 'lancer', 'player', 8, 3, 21);
    lancer.movedTiles = 5;
    game.logLines = [
      'Warlord Vex rides out of Bannerfall Keep!',
      'Cato charges 5 tiles — lance couched, +4 damage.',
      'One strike could end the war…'
    ];
    game.hoverTile = { col: 9, row: 3 };
    game.hoverUnit = EB.unitAt(game.units, 9, 3);
    EB.selectUnit(game, lancer);
    game.mode = 'moved';
  } else if (shot === 'victory') {
    EB.setupStage(game, 2);
    game.turn = 8;
    game.totalTurns = 17;
    EB.placeUnit(game, 'knight', 'player', 8, 4, 14);
    EB.placeUnit(game, 'archer', 'player', 7, 3, 16);
    EB.placeUnit(game, 'mage', 'player', 7, 6, 11);
    EB.placeUnit(game, 'cleric', 'player', 8, 6, 19);
    EB.placeUnit(game, 'lancer', 'player', 9, 4, 18);
    game.units.forEach(function clearFoes(u) {
      if (u.side === 'enemy') { u.alive = false; u.hp = 0; }
    });
    game.logLines = [
      'Cato\'s lance finds Vex — critical hit!',
      'Warlord Vex has fallen!',
      'The Bannerfall host scatters. The war is won.'
    ];
    game.screen = 'victory';
    game.hoverTile = { col: 9, row: 4 };
  }
  game.banner = null;
};

// ---- Boot + frame loop -------------------------------------------------------
EB.boot = function bootGame() {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var game = EB.createGame(EB.seedFromUrl());
  var shot = EB.shotFromUrl();
  if (shot) EB.stageShotScene(game, shot);
  EB.attachInput(canvas, game);
  function resize() {
    var scale = Math.min(window.innerWidth / EB.VIEW_W, window.innerHeight / EB.VIEW_H);
    canvas.style.width = Math.floor(EB.VIEW_W * scale) + 'px';
    canvas.style.height = Math.floor(EB.VIEW_H * scale) + 'px';
    canvas.style.left = Math.floor((window.innerWidth - EB.VIEW_W * scale) / 2) + 'px';
    canvas.style.top = Math.floor((window.innerHeight - EB.VIEW_H * scale) / 2) + 'px';
    canvas.style.position = 'fixed';
  }
  window.addEventListener('resize', resize);
  resize();
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.time = now;
    game.floats.forEach(function ageFloat(f) { f.y -= 34 * dt; f.life -= dt * 0.75; });
    game.floats = game.floats.filter(function floatAlive(f) { return f.life > 0; });
    game.particles.forEach(function ageParticle(p) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt;
    });
    game.particles = game.particles.filter(function particleAlive(p) { return p.life > 0; });
    game.units.forEach(function decayFlash(u) { if (u.flash > 0) u.flash -= dt * 2.4; });
    EB.render(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', EB.boot);
} else {
  EB.boot();
}
