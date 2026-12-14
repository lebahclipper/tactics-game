// Deterministic seeded random numbers so a ?seed= battle replays identically.
'use strict';
var EB = window.EB || (window.EB = {});

EB.makeRng = function makeRng(seed) {
  var state = (seed >>> 0) || 1;
  return {
    next: function nextRandom() {
      state ^= state << 13; state >>>= 0;
      state ^= state >> 17;
      state ^= state << 5; state >>>= 0;
      return state / 4294967296;
    },
    int: function randomInt(lo, hi) {
      return lo + Math.floor(this.next() * (hi - lo + 1));
    },
    chance: function randomChance(percent) {
      return this.next() * 100 < percent;
    },
    pick: function randomPick(list) {
      return list[Math.floor(this.next() * list.length)];
    }
  };
};

// Stable per-tile hash used only for decoration (grass tufts, pebbles, trees).
EB.tileHash = function tileHash(col, row, salt) {
  var h = (col * 374761393 + row * 668265263 + (salt || 0) * 974711) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
};

EB.seedFromUrl = function seedFromUrl() {
  var match = /[?&]seed=(\d+)/.exec(window.location.search || '');
  return match ? parseInt(match[1], 10) : 7;
};

EB.shotFromUrl = function shotFromUrl() {
  var match = /[?&]shot=([a-z]+)/.exec(window.location.search || '');
  return match ? match[1] : '';
};
