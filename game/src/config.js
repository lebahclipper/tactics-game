// Ember Banner — shared layout constants and palette for the tactics board.
'use strict';
var EB = window.EB || (window.EB = {});

EB.VIEW_W = 1280;
EB.VIEW_H = 800;
EB.COLS = 12;
EB.ROWS = 9;
EB.TILE = 64;
EB.BOARD_X = 24;
EB.BOARD_Y = 92;
EB.PANEL_X = 812;
EB.PANEL_W = 444;

EB.PALETTE = {
  ink: '#241a12',
  parchment: '#f3e2bb',
  parchmentDim: '#d9c08d',
  slate: '#23202b',
  slateLight: '#353144',
  gold: '#e8b64c',
  goldBright: '#ffd977',
  player: '#2f7fd0',
  playerDark: '#1c4f86',
  enemy: '#c73e3e',
  enemyDark: '#7e2229',
  moveBlue: 'rgba(84, 170, 255, 0.30)',
  attackRed: 'rgba(255, 82, 82, 0.46)',
  healGreen: 'rgba(92, 220, 140, 0.46)',
  cursor: '#ffe9a3'
};

EB.tileCenter = function tileCenter(col, row) {
  return {
    x: EB.BOARD_X + col * EB.TILE + EB.TILE / 2,
    y: EB.BOARD_Y + row * EB.TILE + EB.TILE / 2
  };
};

EB.tileFromPixel = function tileFromPixel(px, py) {
  var col = Math.floor((px - EB.BOARD_X) / EB.TILE);
  var row = Math.floor((py - EB.BOARD_Y) / EB.TILE);
  if (col < 0 || row < 0 || col >= EB.COLS || row >= EB.ROWS) return null;
  return { col: col, row: row };
};

EB.manhattan = function manhattan(a, b) {
  return Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
};

EB.clamp = function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
};

EB.keyOf = function keyOf(col, row) {
  return col + ',' + row;
};
