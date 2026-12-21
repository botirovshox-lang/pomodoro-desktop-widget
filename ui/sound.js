// Сигналы синтезируются на лету, без аудиофайлов. up — конец перерыва, иначе конец фокуса.
const SIGNALS = [
  { id: 'bell', name: 'Колокольчик', en: 'Bell' }, { id: 'bowl', name: 'Поющая чаша', en: 'Singing bowl' }, { id: 'marimba', name: 'Маримба', en: 'Marimba' },
  { id: 'drops', name: 'Капли', en: 'Water drops' }, { id: 'birds', name: 'Птицы', en: 'Birds' }, { id: 'beep', name: 'Будильник', en: 'Alarm' }, { id: 'none', name: 'Без звука', en: 'Silent' },
];
const Sound = {
  on: true, volume: 0.6, ac: null, bus: null,
  out() {
    if (!this.ac) { this.ac = new AudioContext(); this.bus = this.ac.createDynamicsCompressor(); this.bus.connect(this.ac.destination); }
    if (this.ac.state === 'suspended') this.ac.resume();
    return this.ac;
  },
  // force: сигнал таймера звучит, даже если звуки анимации выключены
  tone(freq, to, dur, vol, { type = 'sine', delay = 0, attack = 0.006, force = false } = {}) {
    if ((!this.on && !force) || this.volume <= 0) return;
    const ac = this.out(), t = ac.currentTime + delay + 0.01, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * this.volume * 1.7), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.bus); o.start(t); o.stop(t + dur + 0.03);
  },
  pop(k = Math.random()) { this.tone(260 + k * 160, 620 + k * 260, 0.07, 0.16); },
  drop(k = Math.random()) { this.tone(900 + k * 300, 420, 0.09, 0.08); this.tone(500, 1150, 0.12, 0.05, { delay: 0.05 }); },
  tap() { this.tone(180, 120, 0.09, 0.12); },
  signal(id, up) {
    const n = (f, to, d, v, delay, more) => this.tone(f, to, d, v, { delay, force: true, ...more });
    const order = (a) => (up ? a : [...a].reverse());
    if (id === 'bell') order([523, 659, 784]).forEach((f, i) => { n(f, f * 0.998, 1.8, 0.2, i * 0.26); n(f * 2.76, f * 2.75, 0.8, 0.04, i * 0.26); });
    if (id === 'bowl') { const f = up ? 262 : 196; [[1, 0.24, 5.5], [1.006, 0.16, 5.5], [2.71, 0.09, 3.6], [2.722, 0.06, 3.6], [5.2, 0.03, 1.8]].forEach(([k, v, d]) => n(f * k, f * k * 0.999, d, v, 0, { attack: 0.03 })); }
    if (id === 'marimba') order([392, 494, 587, 784]).forEach((f, i) => { n(f, f, 0.55, 0.28, i * 0.14, { attack: 0.003 }); n(f * 4, f * 3.98, 0.12, 0.07, i * 0.14, { attack: 0.002 }); });
    if (id === 'drops') order([620, 780, 930, 1170, 1400]).forEach((f, i) => { n(f, f * 1.9, 0.13, 0.22, i * 0.19 + (i % 2) * 0.05); n(f * 0.5, f * 0.5, 0.35, 0.07, i * 0.19 + (i % 2) * 0.05); });
    if (id === 'birds') (up ? [0, 0.16, 0.32, 0.95, 1.1] : [0, 0.22, 0.95, 1.17]).forEach((d, i) => { const f = 2300 + (i % 3) * 420; n(f, f * 1.45, 0.07, 0.1, d); n(f * 1.45, f * 0.9, 0.1, 0.1, d + 0.07); });
    if (id === 'beep') [0, 0.16, 0.32, 0.9, 1.06, 1.22].forEach((d) => n(up ? 1046 : 880, up ? 1046 : 880, 0.11, 0.12, d, { type: 'square' }));
  },
};
if (typeof module !== 'undefined') module.exports = { SIGNALS };
