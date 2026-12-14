// Tiny WebAudio synth: sword swishes, bow twangs, ember booms and a soft
// victory arpeggio. No audio files, nothing loaded over the network.
'use strict';
var EB = window.EB || (window.EB = {});

EB.Audio = {
  ctx: null,
  muted: false,
  unlocked: false,
  ensure: function ensureAudio() {
    if (!this.unlocked) return null;
    if (!this.ctx && window.AudioContext) {
      try { this.ctx = new window.AudioContext(); } catch (err) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  tone: function playTone(freq, seconds, type, volume, slideTo) {
    var ctx = this.ensure();
    if (!ctx || this.muted) return;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    var now = ctx.currentTime;
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + seconds);
    gain.gain.setValueAtTime(volume || 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + seconds + 0.02);
  },
  select: function soundSelect() { this.tone(660, 0.07, 'triangle', 0.07); },
  move: function soundMove() { this.tone(240, 0.1, 'triangle', 0.05, 320); },
  sword: function soundSword() { this.tone(1200, 0.16, 'sawtooth', 0.06, 220); },
  bow: function soundBow() { this.tone(900, 0.12, 'square', 0.04, 300); },
  magic: function soundMagic() { this.tone(180, 0.35, 'sawtooth', 0.09, 60); this.tone(720, 0.3, 'sine', 0.06, 1400); },
  heal: function soundHeal() { this.tone(523, 0.22, 'sine', 0.08); this.tone(784, 0.3, 'sine', 0.06); },
  hurt: function soundHurt() { this.tone(160, 0.18, 'square', 0.08, 90); },
  miss: function soundMiss() { this.tone(500, 0.14, 'sine', 0.05, 900); },
  turn: function soundTurn() { this.tone(392, 0.14, 'triangle', 0.08); this.tone(587, 0.18, 'triangle', 0.07); },
  victory: function soundVictory() {
    var notes = [523, 659, 784, 1047];
    for (var i = 0; i < notes.length; i++) {
      (function schedule(note, delay, self) {
        setTimeout(function playNote() { self.tone(note, 0.4, 'triangle', 0.1); }, delay);
      })(notes[i], i * 150, this);
    }
  },
  defeat: function soundDefeat() { this.tone(330, 0.5, 'triangle', 0.1, 165); }
};
