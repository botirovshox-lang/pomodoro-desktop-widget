'use strict';
// Логика Pomodoro без интерфейса. Время считается от метки окончания, а не тиками,
// поэтому таймер не отстаёт, когда окно скрыто или компьютер спал.
const ROUNDS = 4;
const DEFAULTS = { focus: 25, short: 5, long: 15, autoBreak: true, autoFocus: false };

class Timer {
  constructor(settings = {}, now = Date.now) {
    this.settings = { ...DEFAULTS, ...settings };
    this.now = now;
    this.done = 0; // завершённых фокусов в текущем круге
    this.enter('focus');
  }
  enter(phase) {
    this.phase = phase;
    this.total = this.settings[phase] * 60000;
    this.left = this.total;
    this.running = false;
    this.endsAt = 0;
  }
  remaining() {
    return this.running ? Math.max(0, this.endsAt - this.now()) : this.left;
  }
  start() {
    if (this.running) return;
    this.endsAt = this.now() + this.left;
    this.running = true;
  }
  pause() {
    if (!this.running) return;
    this.left = this.remaining();
    this.running = false;
  }
  toggle() { this.running ? this.pause() : this.start(); }
  reset() { this.enter(this.phase); }
  skip() { this.next(false); }
  // completed=false: этап пропущен, фокус в зачёт не идёт
  next(completed) {
    if (this.phase === 'focus') {
      if (completed) this.done++;
      this.enter(completed && this.done >= ROUNDS ? 'long' : 'short');
      if (this.settings.autoBreak) this.start();
    } else {
      if (this.phase === 'long') this.done = 0;
      this.enter('focus');
      if (this.settings.autoFocus) this.start();
    }
  }
  // Возвращает завершившийся этап или null
  tick() {
    if (!this.running || this.now() < this.endsAt) return null;
    const finished = this.phase;
    this.next(true);
    return finished;
  }
  setMinutes(phase, min) {
    const untouched = !this.running && this.left === this.total;
    this.settings[phase] = Math.min(180, Math.max(1, Math.round(min)));
    if (this.phase === phase && untouched) this.enter(phase);
  }
  state() {
    return { phase: this.phase, running: this.running, endsAt: this.endsAt,
      left: this.remaining(), total: this.total, done: this.done };
  }
}
// Тот же файл работает и в веб-версии
if (typeof module !== 'undefined') module.exports = { Timer, ROUNDS, DEFAULTS };
