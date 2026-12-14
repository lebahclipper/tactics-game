// All drawing for Ember Banner: textured terrain tiles, distinct unit
// silhouettes per class, move/attack overlays that never hide the board,
// the turn-order strip, unit cards, damage forecast and battle log.
'use strict';
var EB = window.EB || (window.EB = {});

EB.roundRect = function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

EB.wrapText = function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  var words = String(text).split(' ');
  var line = '';
  var lines = 0;
  for (var i = 0; i < words.length; i++) {
    var trial = line ? line + ' ' + words[i] : words[i];
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (maxLines && lines >= maxLines) return lines;
      line = words[i];
    } else line = trial;
  }
  if (line) { ctx.fillText(line, x, y + lines * lineHeight); lines++; }
  return lines;
};

EB.render = function renderGame(ctx, game) {
  game.buttons = [];
  var bg = ctx.createLinearGradient(0, 0, 0, EB.VIEW_H);
  bg.addColorStop(0, '#2b2118');
  bg.addColorStop(1, '#171208');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, EB.VIEW_W, EB.VIEW_H);
  EB.drawTopBar(ctx, game);
  EB.drawBoard(ctx, game);
  EB.drawSidePanel(ctx, game);
  EB.drawBottomBar(ctx, game);
  EB.drawFloats(ctx, game);
  if (game.banner && game.time < game.banner.until) EB.drawPhaseBanner(ctx, game);
  if (game.screen === 'title') EB.drawTitleScreen(ctx, game);
  if (game.screen === 'stageclear' || game.screen === 'victory' || game.screen === 'defeat') {
    EB.drawEndScreen(ctx, game);
  }
  if (game.helpOpen) EB.drawHelpOverlay(ctx, game);
};

EB.drawTopBar = function drawTopBar(ctx, game) {
  ctx.fillStyle = '#1d1712';
  ctx.fillRect(0, 0, EB.VIEW_W, 80);
  ctx.fillStyle = EB.PALETTE.gold;
  ctx.fillRect(0, 80, EB.VIEW_W, 3);
  // Banner emblem + title
  ctx.fillStyle = '#a52a2a';
  ctx.beginPath();
  ctx.moveTo(28, 14); ctx.lineTo(58, 14); ctx.lineTo(58, 52); ctx.lineTo(43, 42); ctx.lineTo(28, 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = EB.PALETTE.goldBright;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('E', 43, 38);
  ctx.textAlign = 'left';
  ctx.fillStyle = EB.PALETTE.parchment;
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('EMBER BANNER', 70, 38);
  ctx.font = '13px Arial, sans-serif';
  ctx.fillStyle = EB.PALETTE.parchmentDim;
  ctx.fillText(game.stage.name + '   ·   Turn ' + game.turn, 70, 60);
  EB.drawTurnOrder(ctx, game);
  // Phase pill
  var playerPhase = game.phase === 'player';
  ctx.fillStyle = playerPhase ? '#1c4f86' : '#7e2229';
  EB.roundRect(ctx, 1052, 16, 204, 48, 10); ctx.fill();
  ctx.strokeStyle = EB.PALETTE.gold; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(playerPhase ? 'YOUR PHASE' : 'ENEMY PHASE', 1154, 47);
  ctx.textAlign = 'left';
};

// Initiative strip: hero portraits in acting order, then the enemy host.
EB.drawTurnOrder = function drawTurnOrder(ctx, game) {
  var x = 430;
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillStyle = EB.PALETTE.parchmentDim;
  ctx.fillText('TURN ORDER', x, 22);
  var heroes = EB.livingSide(game.units, 'player')
    .slice().sort(function bySpeed(a, b) { return b.speed - a.speed; });
  heroes.forEach(function drawHeroChip(unit, i) {
    var cx = x + 20 + i * 46;
    var cy = 50;
    ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fillStyle = unit.acted ? '#4a4238' : EB.PALETTE.player;
    ctx.fill();
    ctx.strokeStyle = game.selected === unit ? EB.PALETTE.goldBright : '#0e2c4d';
    ctx.lineWidth = game.selected === unit ? 3 : 2; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(unit.name.replace('Ser ', '').replace('Sister ', '').charAt(0), cx, cy + 5);
    if (unit.acted) {
      ctx.strokeStyle = '#ffd977'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx + 8, cy + 10); ctx.lineTo(cx + 13, cy + 15); ctx.lineTo(cx + 21, cy + 2); ctx.stroke();
    }
    ctx.textAlign = 'left';
  });
  var foeCount = EB.livingSide(game.units, 'enemy').length;
  var fx = x + 20 + heroes.length * 46 + 26;
  ctx.fillStyle = EB.PALETTE.parchmentDim;
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.fillText('➜', fx - 24, 56);
  ctx.beginPath(); ctx.arc(fx + 8, 50, 18, 0, Math.PI * 2);
  ctx.fillStyle = EB.PALETTE.enemy; ctx.fill();
  ctx.strokeStyle = '#4d0f14'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(foeCount), fx + 8, 55);
  ctx.textAlign = 'left';
  ctx.font = '11px Arial, sans-serif';
  ctx.fillStyle = EB.PALETTE.parchmentDim;
  ctx.fillText('foes', fx + 30, 54);
};

EB.drawBoard = function drawBoard(ctx, game) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(EB.BOARD_X - 6, EB.BOARD_Y - 6, EB.COLS * EB.TILE + 12, EB.ROWS * EB.TILE + 12);
  ctx.restore();
  for (var row = 0; row < EB.ROWS; row++) {
    for (var col = 0; col < EB.COLS; col++) {
      EB.drawTerrainTile(ctx, game, col, row);
    }
  }
  EB.drawHighlights(ctx, game);
  // Units sorted by row so southern units overlap northern ones.
  var sorted = game.units.filter(function alive(u) { return u.alive; })
    .slice().sort(function byRow(a, b) { return a.drawY - b.drawY; });
  sorted.forEach(function drawOne(unit) { EB.drawUnit(ctx, game, unit); });
  EB.drawParticles(ctx, game);
  ctx.strokeStyle = EB.PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(EB.BOARD_X - 6, EB.BOARD_Y - 6, EB.COLS * EB.TILE + 12, EB.ROWS * EB.TILE + 12);
};

EB.drawTerrainTile = function drawTerrainTile(ctx, game, col, row) {
  var x = EB.BOARD_X + col * EB.TILE;
  var y = EB.BOARD_Y + row * EB.TILE;
  var ch = EB.terrainCharAt(game.stage, col, row);
  var checker = (col + row) % 2 === 0;
  var base = {
    '.': checker ? '#7fa653' : '#74994b',
    'R': checker ? '#c2a06b' : '#b8945e',
    'F': checker ? '#5d8a4a' : '#548040',
    'H': checker ? '#a8a06a' : '#9c945f',
    'V': checker ? '#8fae57' : '#84a350',
    'B': '#9a958c',
    '=': '#8a6a44',
    '~': checker ? '#3d7ea6' : '#37759c',
    'M': '#6f6a72'
  }[ch] || '#7fa653';
  ctx.fillStyle = base;
  ctx.fillRect(x, y, EB.TILE, EB.TILE);
  // Deterministic speckle so the meadow is not flat colour.
  for (var i = 0; i < 5; i++) {
    var hx = EB.tileHash(col, row, i * 3 + 1);
    var hy = EB.tileHash(col, row, i * 3 + 2);
    ctx.fillStyle = ch === '~' ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.10)';
    if (ch === '~') ctx.fillRect(x + 6 + hx * 44, y + 8 + hy * 48, 12, 2);
    else ctx.fillRect(x + 5 + hx * 52, y + 5 + hy * 52, 3, 3);
  }
  if (ch === 'F') EB.drawPinewood(ctx, col, row, x, y);
  else if (ch === 'H') EB.drawHill(ctx, x, y);
  else if (ch === 'M') EB.drawCrag(ctx, x, y);
  else if (ch === 'V') EB.drawVillage(ctx, x, y);
  else if (ch === 'B') EB.drawFortress(ctx, x, y);
  else if (ch === '=') EB.drawBridge(ctx, x, y);
  else if (ch === 'R') {
    ctx.strokeStyle = 'rgba(90,64,32,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y + 20); ctx.lineTo(x + EB.TILE, y + 20);
    ctx.moveTo(x, y + 44); ctx.lineTo(x + EB.TILE, y + 44); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(30,24,14,0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, EB.TILE - 1, EB.TILE - 1);
};

EB.drawPinewood = function drawPinewood(ctx, col, row, x, y) {
  var spots = [[18, 44], [42, 38], [30, 52]];
  spots.forEach(function drawPine(spot, i) {
    var s = 0.85 + EB.tileHash(col, row, i + 9) * 0.4;
    var px = x + spot[0], py = y + spot[1];
    ctx.fillStyle = '#5a4028';
    ctx.fillRect(px - 2, py - 6, 4, 8);
    ctx.fillStyle = i % 2 ? '#2e5d33' : '#356b3a';
    for (var tier = 0; tier < 3; tier++) {
      var w = (22 - tier * 5) * s;
      var ty = py - 8 - tier * 11 * s;
      ctx.beginPath();
      ctx.moveTo(px - w / 2, ty);
      ctx.lineTo(px + w / 2, ty);
      ctx.lineTo(px, ty - 16 * s);
      ctx.closePath(); ctx.fill();
    }
  });
};

EB.drawHill = function drawHill(ctx, x, y) {
  ctx.fillStyle = '#8d8552';
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 56); ctx.lineTo(x + 32, y + 14); ctx.lineTo(x + 60, y + 56);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b5ad7c';
  ctx.beginPath();
  ctx.moveTo(x + 32, y + 14); ctx.lineTo(x + 44, y + 34); ctx.lineTo(x + 32, y + 40); ctx.lineTo(x + 22, y + 32);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,62,30,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 12, y + 50); ctx.quadraticCurveTo(x + 32, y + 40, x + 52, y + 50); ctx.stroke();
};

EB.drawCrag = function drawCrag(ctx, x, y) {
  ctx.fillStyle = '#57525e';
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 60); ctx.lineTo(x + 20, y + 18); ctx.lineTo(x + 34, y + 34);
  ctx.lineTo(x + 46, y + 10); ctx.lineTo(x + 62, y + 60);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8e6f0';
  ctx.beginPath();
  ctx.moveTo(x + 46, y + 10); ctx.lineTo(x + 52, y + 22); ctx.lineTo(x + 46, y + 27); ctx.lineTo(x + 40, y + 21);
  ctx.closePath(); ctx.fill();
};

EB.drawVillage = function drawVillage(ctx, x, y) {
  ctx.fillStyle = '#e6d3a8';
  ctx.fillRect(x + 14, y + 30, 36, 26);
  ctx.fillStyle = '#a5522f';
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 32); ctx.lineTo(x + 32, y + 14); ctx.lineTo(x + 54, y + 32);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(x + 27, y + 40, 10, 16);
  ctx.fillStyle = '#ffe9a3';
  ctx.fillRect(x + 18, y + 36, 7, 7);
  ctx.fillRect(x + 40, y + 36, 7, 7);
};

EB.drawFortress = function drawFortress(ctx, x, y) {
  ctx.fillStyle = '#7d786f';
  ctx.fillRect(x + 8, y + 22, 48, 38);
  ctx.fillStyle = '#8f8a80';
  for (var i = 0; i < 4; i++) ctx.fillRect(x + 8 + i * 13, y + 12, 9, 14);
  ctx.fillStyle = '#4a443c';
  ctx.beginPath();
  ctx.moveTo(x + 24, y + 60); ctx.lineTo(x + 24, y + 40);
  ctx.quadraticCurveTo(x + 32, y + 30, x + 40, y + 40);
  ctx.lineTo(x + 40, y + 60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a52a2a';
  ctx.fillRect(x + 30, y + 2, 3, 14);
  ctx.beginPath();
  ctx.moveTo(x + 33, y + 2); ctx.lineTo(x + 50, y + 6); ctx.lineTo(x + 33, y + 11);
  ctx.closePath(); ctx.fill();
};

EB.drawBridge = function drawBridge(ctx, x, y) {
  ctx.fillStyle = '#3d7ea6';
  ctx.fillRect(x, y, EB.TILE, EB.TILE);
  ctx.fillStyle = '#9a7448';
  ctx.fillRect(x, y + 10, EB.TILE, 44);
  ctx.strokeStyle = '#6e5230'; ctx.lineWidth = 2;
  for (var i = 0; i <= 4; i++) {
    ctx.beginPath(); ctx.moveTo(x + i * 16, y + 10); ctx.lineTo(x + i * 16, y + 54); ctx.stroke();
  }
  ctx.fillStyle = '#7a5a36';
  ctx.fillRect(x, y + 8, EB.TILE, 5);
  ctx.fillRect(x, y + 51, EB.TILE, 5);
};

EB.drawHighlights = function drawHighlights(ctx, game) {
  var pulse = 0.5 + 0.5 * Math.sin(game.time / 280);
  if (game.selected && game.mode === 'selected' && game.reachable) {
    Object.keys(game.reachable).forEach(function paintMove(key) {
      var t = game.reachable[key];
      ctx.fillStyle = EB.PALETTE.moveBlue;
      ctx.fillRect(EB.BOARD_X + t.col * EB.TILE + 2, EB.BOARD_Y + t.row * EB.TILE + 2, EB.TILE - 4, EB.TILE - 4);
      ctx.strokeStyle = 'rgba(190,225,255,0.8)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(EB.BOARD_X + t.col * EB.TILE + 2.5, EB.BOARD_Y + t.row * EB.TILE + 2.5, EB.TILE - 5, EB.TILE - 5);
    });
    // Red ring: every tile the selected unit could strike after moving.
    if (game.threatTiles) {
      game.threatTiles.forEach(function paintThreat(t) {
        ctx.fillStyle = 'rgba(255,82,82,0.16)';
        ctx.fillRect(EB.BOARD_X + t.col * EB.TILE + 6, EB.BOARD_Y + t.row * EB.TILE + 6, EB.TILE - 12, EB.TILE - 12);
      });
    }
  }
  if (game.selected && (game.mode === 'selected' || game.mode === 'moved')) {
    EB.targetsInRange(game.stage, game.units, game.selected).forEach(function paintTarget(foe) {
      var x = EB.BOARD_X + foe.col * EB.TILE;
      var y = EB.BOARD_Y + foe.row * EB.TILE;
      ctx.fillStyle = EB.PALETTE.attackRed;
      ctx.fillRect(x + 2, y + 2, EB.TILE - 4, EB.TILE - 4);
      ctx.strokeStyle = '#ffdddd'; ctx.lineWidth = 2.5;
      var c = 14;
      [[x + 3, y + 3, 1, 1], [x + EB.TILE - 3, y + 3, -1, 1],
       [x + 3, y + EB.TILE - 3, 1, -1], [x + EB.TILE - 3, y + EB.TILE - 3, -1, -1]].forEach(function corner(p) {
        ctx.beginPath();
        ctx.moveTo(p[0] + p[2] * c, p[1]); ctx.lineTo(p[0], p[1]); ctx.lineTo(p[0], p[1] + p[3] * c);
        ctx.stroke();
      });
    });
    EB.healTargetsInRange(game.units, game.selected).forEach(function paintHeal(ally) {
      ctx.fillStyle = EB.PALETTE.healGreen;
      ctx.fillRect(EB.BOARD_X + ally.col * EB.TILE + 2, EB.BOARD_Y + ally.row * EB.TILE + 2, EB.TILE - 4, EB.TILE - 4);
    });
    // Route preview to the hovered destination.
    if (game.mode === 'selected' && game.hoverTile && game.reachable) {
      var path = EB.pathToTile(game.reachable, game.hoverTile.col, game.hoverTile.row);
      if (path && path.length > 1) {
        ctx.strokeStyle = 'rgba(255,246,200,' + (0.65 + pulse * 0.35) + ')';
        ctx.lineWidth = 5; ctx.lineJoin = 'round';
        ctx.beginPath();
        path.forEach(function routePoint(p, i) {
          var c = EB.tileCenter(p.col, p.row);
          if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
        });
        ctx.stroke();
      }
    }
  }
  if (game.hoverTile && game.screen === 'battle') {
    ctx.strokeStyle = EB.PALETTE.cursor;
    ctx.lineWidth = 3;
    ctx.strokeRect(EB.BOARD_X + game.hoverTile.col * EB.TILE + 2,
                   EB.BOARD_Y + game.hoverTile.row * EB.TILE + 2, EB.TILE - 4, EB.TILE - 4);
  }
  if (game.cursorTile && game.screen === 'battle') {
    ctx.strokeStyle = 'rgba(255,233,163,0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.strokeRect(EB.BOARD_X + game.cursorTile.col * EB.TILE + 5,
                   EB.BOARD_Y + game.cursorTile.row * EB.TILE + 5, EB.TILE - 10, EB.TILE - 10);
    ctx.setLineDash([]);
  }
};

// ---- Unit sprites: one readable silhouette per class -----------------------
EB.UNIT_COLORS = {
  knight:   { body: '#3f6fb5', trim: '#d7e6f7', skin: '#f0c297' },
  archer:   { body: '#3f7d4e', trim: '#cfe8c8', skin: '#e8b184' },
  mage:     { body: '#6b4fa1', trim: '#ffd977', skin: '#f0c297' },
  cleric:   { body: '#e8e2d2', trim: '#c9a227', skin: '#d99e6f' },
  lancer:   { body: '#2f7fd0', trim: '#ffe9a3', skin: '#f0c297' },
  raider:   { body: '#8a4a2b', trim: '#d8b48a', skin: '#c98a5a' },
  brute:    { body: '#6e3b3b', trim: '#b8b0a4', skin: '#d99e6f' },
  skirmisher:{ body: '#4a4a55', trim: '#c73e3e', skin: '#e8b184' },
  hexer:    { body: '#3d2b52', trim: '#b48ce8', skin: '#cfd8c2' },
  acolyte:  { body: '#5a4a3a', trim: '#e8b64c', skin: '#e8b184' },
  warlord:  { body: '#2b2b33', trim: '#e8b64c', skin: '#d99e6f' }
};

EB.drawUnit = function drawUnit(ctx, game, unit) {
  var bob = Math.sin(game.time / 420 + unit.bobSeed) * 1.6;
  var cx = unit.drawX;
  var cy = unit.drawY + bob;
  var scale = unit.classKey === 'warlord' ? 1.22 : (unit.classKey === 'brute' ? 1.12 : 1);
  var colors = EB.UNIT_COLORS[unit.classKey];
  var dim = unit.acted && unit.side === 'player' && game.phase === 'player';
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  if (dim) ctx.globalAlpha = 0.55;
  // Ground shadow + side ring
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(0, 24, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = unit.side === 'player' ? '#7fc2ff' : '#ff8a7a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 24, 20, 7, 0, 0, Math.PI * 2); ctx.stroke();
  if (game.selected === unit) {
    ctx.strokeStyle = EB.PALETTE.goldBright; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 24, 25 + Math.sin(game.time / 200) * 2, 9, 0, 0, Math.PI * 2); ctx.stroke();
  }
  EB.drawUnitBody(ctx, unit, colors);
  if (unit.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, unit.flash);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = dim ? 0.55 : 1;
  }
  ctx.restore();
  // Name plate + HP bar
  var w = 56;
  ctx.fillStyle = 'rgba(20,14,8,0.72)';
  EB.roundRect(ctx, cx - w / 2, cy - 46, w, 24, 5); ctx.fill();
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 10.5px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(unit.name.replace('Sister ', ''), cx, cy - 35);
  ctx.fillStyle = '#3a1512';
  ctx.fillRect(cx - w / 2 + 4, cy - 30, w - 8, 5);
  var frac = EB.clamp(unit.hp / unit.maxHp, 0, 1);
  ctx.fillStyle = frac > 0.5 ? '#62d96b' : (frac > 0.25 ? '#e8b64c' : '#e05252');
  ctx.fillRect(cx - w / 2 + 4, cy - 30, (w - 8) * frac, 5);
  ctx.font = 'bold 9px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(unit.hp + '/' + unit.maxHp, cx, cy - 19);
  ctx.textAlign = 'left';
};

EB.drawUnitBody = function drawUnitBody(ctx, unit, colors) {
  var facing = unit.side === 'player' ? 1 : -1;
  ctx.lineJoin = 'round';
  if (unit.classKey === 'lancer') EB.drawHorse(ctx, colors, facing);
  if (unit.classKey === 'warlord') { // cape
    ctx.fillStyle = '#7e2229';
    ctx.beginPath();
    ctx.moveTo(-14, -12); ctx.lineTo(-26, 24); ctx.lineTo(10, 24); ctx.lineTo(8, -12);
    ctx.closePath(); ctx.fill();
  }
  // Legs and torso
  var torsoTop = unit.classKey === 'lancer' ? -22 : -12;
  ctx.fillStyle = '#3a3230';
  if (unit.classKey !== 'lancer') {
    ctx.fillRect(-10, 8, 8, 15);
    ctx.fillRect(3, 8, 8, 15);
  }
  ctx.fillStyle = colors.body;
  EB.roundRect(ctx, -13, torsoTop, 26, 24, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = colors.trim;
  ctx.fillRect(-13, torsoTop + 15, 26, 4); // belt / sash
  // Head
  var headY = torsoTop - 11;
  ctx.fillStyle = colors.skin;
  ctx.beginPath(); ctx.arc(0, headY, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#241a12';
  ctx.fillRect(facing * 3 - 1.5, headY - 2, 3, 3); // eye
  EB.drawUnitGear(ctx, unit, colors, facing, headY, torsoTop);
};

EB.drawHorse = function drawHorse(ctx, colors, facing) {
  ctx.fillStyle = '#7a5230';
  ctx.beginPath(); ctx.ellipse(0, 10, 24, 11, 0, 0, Math.PI * 2); ctx.fill(); // barrel
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#8a5f38';
  ctx.beginPath(); // neck + head
  ctx.moveTo(facing * 14, 4); ctx.lineTo(facing * 28, -12); ctx.lineTo(facing * 36, -6);
  ctx.lineTo(facing * 24, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a3220'; // mane + tail
  ctx.fillRect(facing * 16 - 3, -14, 6, 16);
  ctx.beginPath();
  ctx.moveTo(-facing * 22, 2); ctx.lineTo(-facing * 30, 20); ctx.lineTo(-facing * 18, 18);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5f4126'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  [[-16, 26], [-8, 27], [10, 27], [18, 25]].forEach(function leg(p) {
    ctx.beginPath(); ctx.moveTo(p[0], 16); ctx.lineTo(p[0], p[1]); ctx.stroke();
  });
  ctx.fillStyle = colors.body; // saddle blanket
  ctx.fillRect(-12, 0, 24, 12);
};

EB.drawUnitGear = function drawUnitGear(ctx, unit, colors, facing, headY, torsoTop) {
  ctx.lineCap = 'round';
  switch (unit.classKey) {
    case 'knight':
      ctx.fillStyle = '#c8d2dc'; // helm + plume
      ctx.beginPath(); ctx.arc(0, headY - 2, 11, Math.PI, 0); ctx.fill();
      ctx.fillRect(-11, headY - 3, 22, 4);
      ctx.fillStyle = '#2f7fd0';
      ctx.beginPath(); ctx.moveTo(-3, headY - 12); ctx.quadraticCurveTo(-14, headY - 18, -16, headY - 6);
      ctx.quadraticCurveTo(-8, headY - 9, -3, headY - 7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3f6fb5'; // shield with banner mark
      ctx.beginPath();
      ctx.moveTo(-facing * 22, torsoTop); ctx.lineTo(-facing * 8, torsoTop);
      ctx.lineTo(-facing * 8, torsoTop + 16); ctx.quadraticCurveTo(-facing * 15, torsoTop + 24, -facing * 22, torsoTop + 16);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#d7e6f7'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ffd977';
      ctx.fillRect(-facing * 16 - 1.5, torsoTop + 4, 3, 11);
      EB.drawSword(ctx, facing, torsoTop);
      break;
    case 'archer':
      ctx.fillStyle = '#2e5d33'; // hood
      ctx.beginPath(); ctx.arc(0, headY - 1, 11.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-11, headY); ctx.lineTo(0, headY - 17); ctx.lineTo(11, headY); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8a5f38'; ctx.lineWidth = 3.5; // bow
      ctx.beginPath(); ctx.arc(facing * 16, torsoTop + 8, 17, -1.25, 1.25, facing < 0); ctx.stroke();
      ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(facing * 16 + Math.cos(-1.25) * 17 * facing, torsoTop + 8 - 16);
      ctx.lineTo(facing * 16 + Math.cos(1.25) * 17 * facing, torsoTop + 8 + 16);
      ctx.stroke();
      ctx.fillStyle = '#6e5230'; // quiver
      ctx.save(); ctx.translate(-facing * 14, torsoTop + 4); ctx.rotate(facing * 0.5);
      ctx.fillRect(-3, -8, 7, 18); ctx.restore();
      break;
    case 'mage':
      ctx.fillStyle = '#4a3577'; // tall hat
      ctx.beginPath(); ctx.moveTo(-13, headY - 6); ctx.lineTo(3, headY - 34); ctx.lineTo(12, headY - 6);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(-15, headY - 8, 30, 4);
      ctx.fillStyle = '#ffd977';
      ctx.beginPath(); ctx.arc(3, headY - 34, 3.5, 0, Math.PI * 2); ctx.fill();
      EB.drawStaff(ctx, facing, torsoTop, '#ff9a3c');
      break;
    case 'cleric':
      ctx.fillStyle = '#f3e2bb'; // hood veil
      ctx.beginPath(); ctx.arc(0, headY - 2, 11.5, Math.PI, 0); ctx.fill();
      ctx.fillRect(-11.5, headY - 3, 5, 16);
      ctx.fillRect(6.5, headY - 3, 5, 16);
      ctx.fillStyle = '#c9a227'; // sun cross on chest
      ctx.fillRect(-2, torsoTop + 4, 4, 13);
      ctx.fillRect(-6, torsoTop + 8, 12, 4);
      EB.drawStaff(ctx, facing, torsoTop, '#8fe8a8');
      break;
    case 'lancer':
      ctx.fillStyle = '#c8d2dc';
      ctx.beginPath(); ctx.arc(0, headY - 2, 10.5, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#8a5f38'; ctx.lineWidth = 4; // couched lance
      ctx.beginPath(); ctx.moveTo(facing * 8, torsoTop + 12); ctx.lineTo(facing * 38, torsoTop + 2); ctx.stroke();
      ctx.fillStyle = '#d7e6f7';
      ctx.beginPath();
      ctx.moveTo(facing * 38, torsoTop - 2); ctx.lineTo(facing * 48, torsoTop + 2); ctx.lineTo(facing * 38, torsoTop + 6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a52a2a'; // pennant
      ctx.beginPath();
      ctx.moveTo(facing * 30, torsoTop + 4); ctx.lineTo(facing * 18, torsoTop + 10); ctx.lineTo(facing * 30, torsoTop + 12);
      ctx.closePath(); ctx.fill();
      break;
    case 'raider':
      ctx.fillStyle = '#5a4028'; ctx.fillRect(-10, headY - 9, 20, 6); // headband
      ctx.strokeStyle = '#8a5f38'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(facing * 12, torsoTop + 20); ctx.lineTo(facing * 20, torsoTop - 18); ctx.stroke();
      ctx.fillStyle = '#c8d2dc';
      ctx.beginPath();
      ctx.moveTo(facing * 20, torsoTop - 26); ctx.lineTo(facing * 24, torsoTop - 16); ctx.lineTo(facing * 16, torsoTop - 16);
      ctx.closePath(); ctx.fill();
      break;
    case 'brute':
      ctx.fillStyle = '#4a4a55'; // horned helm
      ctx.beginPath(); ctx.arc(0, headY - 2, 11, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-10, headY - 6); ctx.quadraticCurveTo(-20, headY - 12, -19, headY - 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, headY - 6); ctx.quadraticCurveTo(20, headY - 12, 19, headY - 20); ctx.stroke();
      ctx.strokeStyle = '#6e5230'; ctx.lineWidth = 4.5; // great axe
      ctx.beginPath(); ctx.moveTo(facing * 14, torsoTop + 22); ctx.lineTo(facing * 24, torsoTop - 16); ctx.stroke();
      ctx.fillStyle = '#b8c2cc';
      ctx.beginPath();
      ctx.moveTo(facing * 24, torsoTop - 22);
      ctx.quadraticCurveTo(facing * 40, torsoTop - 12, facing * 26, torsoTop);
      ctx.closePath(); ctx.fill();
      break;
    case 'skirmisher':
      ctx.fillStyle = '#33333d';
      ctx.beginPath(); ctx.arc(0, headY - 1, 11, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#c73e3e'; ctx.fillRect(-11, headY - 4, 22, 4);
      EB.drawSword(ctx, facing, torsoTop);
      ctx.strokeStyle = '#c8d2dc'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-facing * 12, torsoTop + 10); ctx.lineTo(-facing * 22, torsoTop + 20); ctx.stroke();
      break;
    case 'hexer':
      ctx.strokeStyle = '#2b2b33'; ctx.lineWidth = 4; // curved horns
      ctx.beginPath(); ctx.moveTo(-8, headY - 8); ctx.quadraticCurveTo(-18, headY - 16, -14, headY - 26); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, headY - 8); ctx.quadraticCurveTo(18, headY - 16, 14, headY - 26); ctx.stroke();
      EB.drawStaff(ctx, facing, torsoTop, '#b48ce8');
      break;
    case 'acolyte':
      ctx.fillStyle = '#3a3230';
      ctx.beginPath(); ctx.arc(0, headY - 1, 11, Math.PI, 0); ctx.fill();
      EB.drawStaff(ctx, facing, torsoTop, '#e8b64c');
      break;
    case 'warlord':
      ctx.fillStyle = '#e8b64c'; // spiked crown
      ctx.beginPath();
      ctx.moveTo(-11, headY - 6);
      [-11, -6, 0, 6, 11].forEach(function spike(dx, i) {
        ctx.lineTo(dx, headY - (i % 2 ? 13 : 19));
        ctx.lineTo(dx + 3, headY - 7);
      });
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c73e3e';
      ctx.beginPath(); ctx.arc(0, headY - 9, 3, 0, Math.PI * 2); ctx.fill();
      EB.drawSword(ctx, facing, torsoTop);
      ctx.fillStyle = '#2b2b33'; // tower shield
      ctx.fillRect(-facing * 24 - (facing < 0 ? 0 : 0), torsoTop - 2, facing * 14, 30);
      ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 2;
      ctx.strokeRect(-facing * 24, torsoTop - 2, facing * 14, 30);
      break;
  }
};

EB.drawSword = function drawSword(ctx, facing, torsoTop) {
  ctx.strokeStyle = '#d7e6f7'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(facing * 12, torsoTop + 14);
  ctx.lineTo(facing * 26, torsoTop - 12);
  ctx.stroke();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(facing * 9, torsoTop + 10); ctx.lineTo(facing * 16, torsoTop + 16);
  ctx.stroke();
};

EB.drawStaff = function drawStaff(ctx, facing, torsoTop, orbColor) {
  ctx.strokeStyle = '#6e5230'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(facing * 15, torsoTop + 24);
  ctx.lineTo(facing * 19, torsoTop - 20);
  ctx.stroke();
  var glow = ctx.createRadialGradient(facing * 19, torsoTop - 25, 1, facing * 19, torsoTop - 25, 13);
  glow.addColorStop(0, orbColor);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(facing * 19, torsoTop - 25, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = orbColor;
  ctx.beginPath(); ctx.arc(facing * 19, torsoTop - 25, 5.5, 0, Math.PI * 2); ctx.fill();
};

EB.drawParticles = function drawParticles(ctx, game) {
  game.particles.forEach(function drawParticle(p) {
    ctx.globalAlpha = EB.clamp(p.life, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;
};

EB.drawFloats = function drawFloats(ctx, game) {
  game.floats.forEach(function drawFloat(f) {
    ctx.globalAlpha = EB.clamp(f.life, 0, 1);
    ctx.font = 'bold ' + f.size + 'px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20,12,4,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  });
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
};

EB.drawPhaseBanner = function drawPhaseBanner(ctx, game) {
  var remain = (game.banner.until - game.time) / 1400;
  var alpha = EB.clamp(Math.min(remain * 3, (1 - remain) * 6 + 0.2), 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha * 0.92;
  ctx.fillStyle = '#1d1712';
  ctx.fillRect(EB.BOARD_X, 330, EB.COLS * EB.TILE, 96);
  ctx.fillStyle = EB.PALETTE.gold;
  ctx.fillRect(EB.BOARD_X, 330, EB.COLS * EB.TILE, 3);
  ctx.fillRect(EB.BOARD_X, 423, EB.COLS * EB.TILE, 3);
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(game.banner.text, EB.BOARD_X + EB.COLS * EB.TILE / 2, 382);
  ctx.font = '16px Arial, sans-serif';
  ctx.fillStyle = EB.PALETTE.parchmentDim;
  ctx.fillText(game.banner.sub || '', EB.BOARD_X + EB.COLS * EB.TILE / 2, 408);
  ctx.restore();
  ctx.textAlign = 'left';
};

// ---- Side panel: objective, unit card, forecast, buttons, log -------------
EB.panelBox = function panelBox(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(35,32,43,0.96)';
  EB.roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,76,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  if (title) {
    ctx.fillStyle = EB.PALETTE.gold;
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillText(title, x + 14, y + 20);
  }
};

EB.drawSidePanel = function drawSidePanel(ctx, game) {
  var x = EB.PANEL_X, w = EB.PANEL_W;
  EB.panelBox(ctx, x, 92, w, 64, 'OBJECTIVE');
  ctx.fillStyle = EB.PALETTE.parchment;
  ctx.font = '15px Arial, sans-serif';
  EB.wrapText(ctx, game.stage.objective, x + 14, 134, w - 28, 19, 2);
  var focus = game.selected || game.hoverUnit;
  EB.drawUnitCard(ctx, game, focus, x, 164, w, 196);
  if (game.forecast) EB.drawForecast(ctx, game, x, 368, w, 158);
  else EB.drawTerrainLegend(ctx, game, x, 368, w, 158);
  EB.drawActionButtons(ctx, game, x, 534, w);
  EB.panelBox(ctx, x, 596, w, 196, 'BATTLE LOG');
  ctx.font = '13.5px Arial, sans-serif';
  var lines = game.logLines.slice(-8);
  lines.forEach(function drawLogLine(line, i) {
    ctx.fillStyle = i === lines.length - 1 ? '#fff6dd' : '#cbbd9d';
    ctx.fillText(line.length > 58 ? line.slice(0, 57) + '…' : line, x + 14, 640 + i * 19);
  });
};

EB.drawUnitCard = function drawUnitCard(ctx, game, unit, x, y, w, h) {
  EB.panelBox(ctx, x, y, w, h, unit ? (unit.side === 'player' ? 'YOUR UNIT' : 'ENEMY UNIT') : 'INSPECT');
  if (!unit) {
    ctx.fillStyle = EB.PALETTE.parchment;
    ctx.font = '15px Arial, sans-serif';
    EB.wrapText(ctx, 'Click one of your five heroes. Blue tiles are where they can move; ' +
      'red tiles are foes in weapon range. Hover a red foe to preview damage before you strike.',
      x + 14, y + 52, w - 28, 21, 5);
    ctx.fillStyle = EB.PALETTE.parchmentDim;
    ctx.font = '13.5px Arial, sans-serif';
    ctx.fillText('Heroes left: ' + EB.livingSide(game.units, 'player').length +
      '    Foes left: ' + EB.livingSide(game.units, 'enemy').length +
      '    Fortress held: ' + game.capture + '/2', x + 14, y + h - 18);
    return;
  }
  // Portrait medallion with the real sprite
  ctx.save();
  ctx.beginPath(); ctx.arc(x + 52, y + 66, 38, 0, Math.PI * 2);
  ctx.fillStyle = unit.side === 'player' ? '#24425f' : '#4d2027';
  ctx.fill();
  ctx.clip();
  ctx.translate(x + 52, y + 72);
  ctx.scale(1.25, 1.25);
  EB.drawUnitBody(ctx, unit, EB.UNIT_COLORS[unit.classKey]);
  ctx.restore();
  ctx.beginPath(); ctx.arc(x + 52, y + 66, 38, 0, Math.PI * 2);
  ctx.strokeStyle = unit.side === 'player' ? '#7fc2ff' : '#ff8a7a';
  ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText(unit.name, x + 104, y + 52);
  ctx.font = '15px Arial, sans-serif';
  ctx.fillStyle = EB.PALETTE.goldBright;
  var ground = EB.terrainAt(game.stage, unit.col, unit.row);
  ctx.fillText(unit.label + '  ·  on ' + ground.name + (ground.defense ? ' (+' + ground.defense + ' DEF)' : ''), x + 104, y + 74);
  // HP bar
  ctx.fillStyle = '#3a1512';
  EB.roundRect(ctx, x + 104, y + 84, w - 132, 16, 5); ctx.fill();
  var frac = EB.clamp(unit.hp / unit.maxHp, 0, 1);
  ctx.fillStyle = frac > 0.5 ? '#62d96b' : (frac > 0.25 ? '#e8b64c' : '#e05252');
  if (frac > 0) { EB.roundRect(ctx, x + 104, y + 84, (w - 132) * frac, 16, 5); ctx.fill(); }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillText('HP ' + unit.hp + ' / ' + unit.maxHp, x + 112, y + 96);
  // Stat chips: MOV / RNG / ATK / DEF / HIT
  var maxR = EB.effectiveMaxRange(game.stage, unit);
  var stats = [
    ['MOV', String(unit.mov)],
    ['RNG', unit.minR === maxR ? String(maxR) : unit.minR + '-' + maxR],
    ['ATK', String(unit.atk)],
    ['DEF', String(unit.def + ground.defense)],
    ['HIT', unit.hit + '%']
  ];
  stats.forEach(function drawStat(stat, i) {
    var sx = x + 14 + i * 85;
    ctx.fillStyle = '#17141f';
    EB.roundRect(ctx, sx, y + 116, 76, 42, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(232,182,76,0.4)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = EB.PALETTE.parchmentDim;
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(stat[0], sx + 38, y + 132);
    ctx.fillStyle = '#fff6dd';
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.fillText(stat[1], sx + 38, y + 153);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#e8dcc0';
  ctx.font = 'italic 13.5px Arial, sans-serif';
  EB.wrapText(ctx, unit.ability, x + 14, y + 178, w - 28, 17, 1);
};

EB.drawForecast = function drawForecast(ctx, game, x, y, w, h) {
  var f = game.forecast;
  EB.panelBox(ctx, x, y, w, h, 'DAMAGE FORECAST — click the foe to strike');
  EB.forecastSide(ctx, f.attacker, f.exchange.strike, x + 14, y + 26, true);
  ctx.fillStyle = EB.PALETTE.goldBright;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('VS', x + w / 2, y + 74);
  ctx.textAlign = 'left';
  EB.forecastSide(ctx, f.defender, f.exchange.counter, x + w - 196, y + 26, false);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '13.5px Arial, sans-serif';
  var note = f.exchange.strike.charge
    ? 'Charge bonus +4 included. '
    : '';
  note += f.exchange.counter
    ? f.defender.name + ' will counterattack if they survive.'
    : f.defender.name + ' cannot counter at this range — a free strike!';
  if (f.attacker.classKey === 'mage') note += ' Ember splash hits foes beside the target.';
  EB.wrapText(ctx, note, x + 14, y + h - 26, w - 28, 17, 2);
};

EB.forecastSide = function forecastSide(ctx, unit, strike, x, y, isAttacker) {
  ctx.fillStyle = isAttacker ? '#7fc2ff' : '#ff8a7a';
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.fillText(unit.name, x, y + 16);
  ctx.fillStyle = EB.PALETTE.parchmentDim;
  ctx.font = '13px Arial, sans-serif';
  ctx.fillText(unit.label + ' · HP ' + unit.hp + '/' + unit.maxHp, x, y + 36);
  if (!strike) {
    ctx.fillStyle = '#9a8f78';
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.fillText('no counter', x, y + 64);
    return;
  }
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText(strike.damage + ' dmg', x, y + 66);
  ctx.font = '14px Arial, sans-serif';
  ctx.fillStyle = '#e8dcc0';
  ctx.fillText(strike.hit + '% hit · ' + strike.crit + '% crit', x, y + 88);
  var after = Math.max(0, unit === undefined ? 0 : 0);
  return after;
};

EB.drawTerrainLegend = function drawTerrainLegend(ctx, game, x, y, w, h) {
  EB.panelBox(ctx, x, y, w, h, 'TERRAIN — positioning wins battles');
  var rows = [
    ['F', 'Pinewood', '+2 DEF, +15% evade, costs 2'],
    ['H', 'High Hill', '+1 DEF, archers/mages +1 range'],
    ['V', 'Village', '+1 DEF, heals 4 HP / turn'],
    ['B', 'Fortress', '+3 DEF, heals 5, hold 2 turns to win'],
    ['~', 'River', 'impassable — cross at the bridge']
  ];
  rows.forEach(function drawLegendRow(entry, i) {
    var ry = y + 42 + i * 23;
    ctx.save();
    ctx.translate(x + 12 - EB.BOARD_X * 0.34, ry - 16 - EB.BOARD_Y * 0.34);
    ctx.scale(0.34, 0.34);
    var fake = { stage: { map: [entry[0]] } };
    EB.drawTerrainTile(ctx, fake, 0, 0);
    ctx.restore();
    ctx.fillStyle = '#fff6dd';
    ctx.font = 'bold 14px Arial, sans-serif';
    ctx.fillText(entry[1], x + 46, ry);
    ctx.fillStyle = '#cbbd9d';
    ctx.font = '13.5px Arial, sans-serif';
    ctx.fillText(entry[2], x + 140, ry);
  });
};

EB.drawActionButtons = function drawActionButtons(ctx, game, x, y, w) {
  var canAct = game.screen === 'battle' && game.phase === 'player';
  var defs = [
    { id: 'endturn', label: 'END TURN  (E)', enabled: canAct, primary: true },
    { id: 'wait', label: 'WAIT  (Space)', enabled: canAct && !!game.selected, primary: false },
    { id: 'help', label: 'HELP  (H)', enabled: true, primary: false }
  ];
  var bw = (w - 16) / 3;
  defs.forEach(function drawButton(def, i) {
    var bx = x + i * (bw + 8);
    ctx.fillStyle = !def.enabled ? '#3a3644' : (def.primary ? '#a52a2a' : '#353144');
    EB.roundRect(ctx, bx, y, bw, 46, 9); ctx.fill();
    ctx.strokeStyle = def.enabled ? EB.PALETTE.gold : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = def.enabled ? '#fff6dd' : '#8d8698';
    ctx.font = 'bold 14.5px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(def.label, bx + bw / 2, y + 29);
    ctx.textAlign = 'left';
    game.buttons.push({ id: def.id, x: bx, y: y, w: bw, h: 46, enabled: def.enabled });
  });
};

EB.drawBottomBar = function drawBottomBar(ctx, game) {
  var x = EB.BOARD_X, y = 680, w = EB.COLS * EB.TILE;
  EB.panelBox(ctx, x, y, w, 112, null);
  var tile = game.hoverTile || game.cursorTile;
  ctx.fillStyle = EB.PALETTE.gold;
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillText('TILE', x + 14, y + 22);
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 16px Arial, sans-serif';
  if (tile) {
    var ground = EB.terrainAt(game.stage, tile.col, tile.row);
    var occupant = EB.unitAt(game.units, tile.col, tile.row);
    ctx.fillText(ground.name + (occupant ? ' — ' + occupant.name + ' (' + occupant.label + ')' : ''), x + 60, y + 22);
    ctx.font = '14px Arial, sans-serif';
    ctx.fillStyle = '#e8dcc0';
    ctx.fillText(ground.effect, x + 14, y + 46);
  } else {
    ctx.fillText('Hover the board to inspect a tile.', x + 60, y + 22);
  }
  ctx.fillStyle = '#cbbd9d';
  ctx.font = '13.5px Arial, sans-serif';
  ctx.fillText('Click hero → blue tile to move → red foe to attack (forecast first) · Cleric clicks a wounded ally to heal', x + 14, y + 74);
  ctx.fillText('Keys: arrows/WASD cursor · Enter select · Tab next hero · E end turn · Esc cancel · M mute ' +
    (EB.Audio.muted ? '(muted)' : '') + ' · R restart', x + 14, y + 96);
};

// ---- Overlays ---------------------------------------------------------------
EB.drawTitleScreen = function drawTitleScreen(ctx, game) {
  ctx.fillStyle = 'rgba(12,8,4,0.72)';
  ctx.fillRect(0, 80, EB.VIEW_W, EB.VIEW_H - 80);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a52a2a';
  ctx.beginPath();
  ctx.moveTo(610, 118); ctx.lineTo(670, 118); ctx.lineTo(670, 196); ctx.lineTo(640, 176); ctx.lineTo(610, 196);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = EB.PALETTE.gold; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = EB.PALETTE.goldBright;
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('E', 640, 168);
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBER BANNER', 640, 268);
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = EB.PALETTE.parchmentDim;
  ctx.fillText('A turn-based tactics campaign in three battles — five heroes against the Bannerfall host.', 640, 302);
  ctx.textAlign = 'left';
  var bx = 340, by = 332, bw = 600;
  EB.panelBox(ctx, bx, by, bw, 196, 'HOW TO PLAY');
  ctx.fillStyle = '#f3e2bb';
  ctx.font = '16.5px Arial, sans-serif';
  var lines = [
    '1. Click a hero — blue tiles show where they can move (terrain costs apply).',
    '2. Click a blue tile to move, then a red foe to attack. Hover first:',
    '    the forecast shows damage, hit % and whether they counterattack.',
    '3. Forest and hills protect you; archers on hills shoot one tile farther.',
    '4. Win by routing every foe, felling Warlord Vex, or holding the',
    '    fortress for 2 turns. Lose if all five heroes fall.'
  ];
  lines.forEach(function drawHowTo(line, i) { ctx.fillText(line, bx + 24, by + 52 + i * 25); });
  // Start button
  var sx = 490, sy = 556, sw = 300, sh = 60;
  ctx.fillStyle = '#a52a2a';
  EB.roundRect(ctx, sx, sy, sw, sh, 12); ctx.fill();
  ctx.strokeStyle = EB.PALETTE.goldBright; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▶  BEGIN BATTLE', 640, sy + 40);
  ctx.font = '14px Arial, sans-serif';
  ctx.fillStyle = EB.PALETTE.parchmentDim;
  ctx.fillText('Keyboard + mouse · works fully offline · seed ' + game.seed, 640, sy + 92);
  ctx.textAlign = 'left';
  game.buttons.push({ id: 'start', x: sx, y: sy, w: sw, h: sh, enabled: true });
};

EB.drawEndScreen = function drawEndScreen(ctx, game) {
  ctx.fillStyle = 'rgba(12,8,4,0.68)';
  ctx.fillRect(0, 80, EB.VIEW_W, EB.VIEW_H - 80);
  var won = game.screen !== 'defeat';
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? EB.PALETTE.goldBright : '#ff8a7a';
  ctx.font = 'bold 46px Georgia, serif';
  var heading = game.screen === 'victory' ? '★ THE BANNER STANDS ★'
    : game.screen === 'stageclear' ? 'STAGE CLEAR!'
    : 'THE BANNER FALLS';
  ctx.fillText(heading, 640, 300);
  ctx.fillStyle = '#fff6dd';
  ctx.font = '19px Arial, sans-serif';
  var sub = game.screen === 'victory'
    ? 'Warlord Vex is defeated and Bannerfall is free. Campaign complete in ' + game.totalTurns + ' turns!'
    : game.screen === 'stageclear'
      ? game.stage.name + ' is won. The host regroups beyond the next ridge…'
      : 'All five heroes have fallen on ' + game.stage.name + '. Replan the terrain and try again.';
  ctx.fillText(sub, 640, 342);
  var survivors = EB.livingSide(game.units, 'player')
    .map(function nameOf(u) { return u.name + ' (' + u.hp + ' HP)'; }).join('   ·   ');
  ctx.font = '13.5px Arial, sans-serif';
  ctx.fillStyle = EB.PALETTE.parchmentDim;
  if (survivors) ctx.fillText('Standing: ' + survivors, 640, 378);
  var label = game.screen === 'stageclear' ? 'NEXT STAGE  ▶'
    : game.screen === 'victory' ? 'PLAY AGAIN' : 'RETRY STAGE';
  var sx = 490, sy = 424, sw = 300, sh = 60;
  ctx.fillStyle = won ? '#a52a2a' : '#353144';
  EB.roundRect(ctx, sx, sy, sw, sh, 12); ctx.fill();
  ctx.strokeStyle = EB.PALETTE.goldBright; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText(label, 640, sy + 40);
  ctx.textAlign = 'left';
  game.buttons.push({ id: 'advance', x: sx, y: sy, w: sw, h: sh, enabled: true });
};

EB.drawHelpOverlay = function drawHelpOverlay(ctx, game) {
  ctx.fillStyle = 'rgba(10,8,5,0.78)';
  ctx.fillRect(0, 0, EB.VIEW_W, EB.VIEW_H);
  var bx = 290, by = 120, bw = 700, bh = 560;
  EB.panelBox(ctx, bx, by, bw, bh, 'FIELD MANUAL — press H or Esc to close');
  ctx.fillStyle = '#f3e2bb';
  ctx.font = '16px Arial, sans-serif';
  var lines = [
    'YOUR PHASE: every hero may move once and act once (attack, heal or wait).',
    'Blue tiles = movement range (forest/hill cost 2, rivers block, foes block).',
    'Red tiles = enemies inside weapon range. Hover one for the forecast:',
    'damage, hit %, crit % and the counterattack you would eat in return.',
    '',
    'Ser Brann (Knight) — armoured front line, shrugs off counters.',
    'Wren (Archer) — range 2-3, +1 from a hill, helpless up close.',
    'Ilya (Mage) — ember splash scorches foes beside the target.',
    'Sister Maud (Cleric) — click a wounded ally in range to heal 12 HP.',
    'Cato (Lancer) — MOV 7; +4 damage after charging 4+ tiles.',
    '',
    'Terrain: pinewood +2 DEF/+15% evade · hill +1 DEF · village heals 4 ·',
    'fortress +3 DEF, heals 5, and holding it 2 turns wins the stage.',
    'Enemy acolytes heal their side — kill them early. Hexers ignore armour.',
    '',
    'Keys: arrows/WASD cursor · Enter/Space select & confirm · Tab next hero ·',
    'E end turn · Esc cancel/close · M mute · R restart stage.'
  ];
  lines.forEach(function drawManualLine(line, i) {
    ctx.fillText(line, bx + 28, by + 58 + i * 27);
  });
};
