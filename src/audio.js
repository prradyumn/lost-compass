// Small synthesised sound set (no audio files): taps, a soft click for parts, a warm hum when a bulb lights.
export class Sound {
  constructor() { this.ctx = null; this.on = true; }
  unlock() { if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ctx.destination); }
  tone(f, dur, type = 'sine', vol = 0.15, when = 0, attack = 0.005) {
    if (!this.ctx || !this.on) return; const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  tap() { this.tone(880, 0.06, 'triangle', 0.07); }
  clack() { this.tone(180, 0.08, 'square', 0.05); this.tone(1400, 0.03, 'triangle', 0.04, 0.01); }
  on_() { [660, 990].forEach((f, i) => this.tone(f, 0.5, 'sine', 0.07, i * 0.06, 0.01)); }
  off() { this.tone(330, 0.25, 'sine', 0.05); }
  right() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.6, 'sine', 0.07, i * 0.09, 0.01)); }
  wrong() { this.tone(300, 0.3, 'triangle', 0.06); this.tone(240, 0.35, 'triangle', 0.05, 0.12); }
  win() { [523, 659, 784, 1046].forEach((f, i) => { this.tone(f, 2.2, 'sine', 0.08, i * 0.14, 0.02); this.tone(f * 2, 1.2, 'sine', 0.02, i * 0.14); }); }
}
// Extra sounds for the magnet game (all synthesised).
Sound.prototype.noise = function (dur = 0.3, vol = 0.08, freq = 1200, q = 0.8, when = 0) {
  if (!this.ctx || !this.on) return; const c = this.ctx, t = c.currentTime + when, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = vol; s.connect(f).connect(g).connect(this.master); s.start(t);
};
Sound.prototype.play = function (k) {
  if (k === 'tap') this.tap(); else if (k === 'clack') { this.tone(2400, 0.05, 'triangle', 0.08); this.tone(160, 0.07, 'square', 0.05); }
  else if (k === 'sand') this.noise(0.6, 0.07, 3500, 0.6); else if (k === 'slide') this.noise(0.5, 0.05, 900, 0.7); else if (k === 'whoosh') this.noise(0.8, 0.06, 500, 0.5);
  else if (k === 'push') { this.tone(220, 0.25, 'sine', 0.06); this.tone(180, 0.3, 'sine', 0.04, 0.05); } else if (k === 'water') { [0, 0.08, 0.17].forEach((w, i) => this.tone(700 - i * 120, 0.18, 'sine', 0.05, w)); }
  else if (k === 'bell') { [1320, 1980].forEach((f, i) => this.tone(f, 1.4, 'sine', 0.04, i * 0.02)); } else if (k === 'crack') { this.noise(0.25, 0.12, 2600, 0.9); this.tone(90, 0.2, 'square', 0.05); }
  else if (k === 'step') this.noise(0.08, 0.025, 600, 1.2);
};
