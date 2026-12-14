// Mouse and keyboard control: click a hero, click a blue tile to move,
// click a red foe (or green ally for the cleric) to act. Full keyboard
// play with a tile cursor, Tab to cycle heroes and E to end the phase.
'use strict';
var EB = window.EB || (window.EB = {});

EB.attachInput = function attachInput(canvas, game) {
  function toGameCoords(event) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * EB.VIEW_W / rect.width,
      y: (event.clientY - rect.top) * EB.VIEW_H / rect.height
    };
  }
  canvas.addEventListener('mousemove', function onMouseMove(event) {
    var p = toGameCoords(event);
    var tile = EB.tileFromPixel(p.x, p.y);
    game.hoverTile = tile;
    game.hoverUnit = tile ? EB.unitAt(game.units, tile.col, tile.row) : null;
    if (tile) game.cursorTile = tile;
    EB.updateForecast(game);
  });
  canvas.addEventListener('click', function onClick(event) {
    EB.Audio.unlocked = true;
    EB.Audio.ensure();
    var p = toGameCoords(event);
    var button = game.buttons.filter(function hitButton(b) {
      return b.enabled && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
    })[0];
    if (button) { EB.pressButton(game, button.id); return; }
    if (game.helpOpen) { game.helpOpen = false; return; }
    var tile = EB.tileFromPixel(p.x, p.y);
    if (tile) EB.activateTile(game, tile.col, tile.row);
  });
  canvas.addEventListener('contextmenu', function onRightClick(event) {
    event.preventDefault();
    if (game.mode === 'selected') EB.deselect(game);
  });
  window.addEventListener('keydown', function onKeyDown(event) {
    EB.Audio.unlocked = true;
    EB.Audio.ensure();
    var key = event.key.toLowerCase();
    if (key === 'h') { game.helpOpen = !game.helpOpen; return; }
    if (key === 'm') { EB.Audio.muted = !EB.Audio.muted; return; }
    if (game.helpOpen && (key === 'escape' || key === 'enter')) { game.helpOpen = false; return; }
    if (game.screen === 'title' && (key === 'enter' || key === ' ')) { EB.startBattle(game); return; }
    if ((game.screen === 'stageclear' || game.screen === 'victory' || game.screen === 'defeat') &&
        (key === 'enter' || key === ' ')) { EB.advanceFromEndScreen(game); return; }
    if (game.screen !== 'battle') return;
    var cursor = game.cursorTile || { col: 1, row: 4 };
    var moves = {
      arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
      arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1]
    };
    if (moves[key]) {
      event.preventDefault();
      cursor = {
        col: EB.clamp(cursor.col + moves[key][0], 0, EB.COLS - 1),
        row: EB.clamp(cursor.row + moves[key][1], 0, EB.ROWS - 1)
      };
      game.cursorTile = cursor;
      game.hoverTile = cursor;
      game.hoverUnit = EB.unitAt(game.units, cursor.col, cursor.row);
      EB.updateForecast(game);
    } else if (key === 'enter') {
      EB.activateTile(game, cursor.col, cursor.row);
    } else if (key === ' ') {
      event.preventDefault();
      if (game.selected) EB.heroWait(game);
      else EB.activateTile(game, cursor.col, cursor.row);
    } else if (key === 'tab') {
      event.preventDefault();
      EB.cycleHero(game);
    } else if (key === 'e') {
      EB.endPlayerPhase(game);
    } else if (key === 'escape') {
      if (game.mode === 'selected') EB.deselect(game);
    } else if (key === 'r') {
      EB.setupStage(game, game.stageIndex);
      EB.startBattle(game);
    }
  });
};

EB.pressButton = function pressButton(game, id) {
  if (id === 'start') EB.startBattle(game);
  else if (id === 'advance') EB.advanceFromEndScreen(game);
  else if (id === 'endturn') EB.endPlayerPhase(game);
  else if (id === 'wait') EB.heroWait(game);
  else if (id === 'help') game.helpOpen = !game.helpOpen;
};

EB.cycleHero = function cycleHero(game) {
  if (game.phase !== 'player' || game.mode === 'animating') return;
  var ready = EB.livingSide(game.units, 'player')
    .filter(function canAct(u) { return !u.acted; });
  if (!ready.length) return;
  var index = game.selected ? ready.indexOf(game.selected) : -1;
  var next = ready[(index + 1) % ready.length];
  game.cursorTile = { col: next.col, row: next.row };
  game.hoverTile = game.cursorTile;
  EB.selectUnit(game, next);
};

// One tile activation drives the whole select → move → act chain.
EB.activateTile = function activateTile(game, col, row) {
  if (game.screen !== 'battle' || game.phase !== 'player' || game.mode === 'animating') return;
  var occupant = EB.unitAt(game.units, col, row);
  var selected = game.selected;
  if (selected && occupant && occupant !== selected) {
    var canStrike = occupant.side === 'enemy' &&
      EB.inWeaponRange(game.stage, selected, occupant);
    var canHeal = selected.classKey === 'cleric' && occupant.side === 'player' &&
      EB.healTargetsInRange(game.units, selected).indexOf(occupant) >= 0;
    if (canStrike || canHeal) { EB.heroActOn(game, occupant); return; }
  }
  if (occupant && occupant.side === 'player' && !occupant.acted) {
    if (selected === occupant && game.mode === 'moved') { EB.heroWait(game); return; }
    if (game.mode !== 'moved') EB.selectUnit(game, occupant);
    return;
  }
  if (selected && game.mode === 'selected' && game.reachable) {
    var path = EB.pathToTile(game.reachable, col, row);
    if (path) {
      var hero = selected;
      EB.animateMove(game, hero, path, function afterHeroMove() {
        hero.col = col; hero.row = row;
        var c = EB.tileCenter(col, row);
        hero.drawX = c.x; hero.drawY = c.y;
        game.selected = hero;
        game.mode = 'moved';
        game.reachable = null;
        game.threatTiles = null;
        game.log(hero.name + ' moves to ' + EB.terrainAt(game.stage, col, row).name +
          '. Pick a red foe, or Wait.');
        EB.updateForecast(game);
        var hasAction = EB.targetsInRange(game.stage, game.units, hero).length > 0 ||
          EB.healTargetsInRange(game.units, hero).length > 0;
        if (!hasAction) {
          setTimeout(function autoWait() {
            if (game.selected === hero && game.mode === 'moved') EB.heroWait(game);
          }, 500);
        }
      });
      return;
    }
  }
  if (game.mode === 'selected') EB.deselect(game);
};
