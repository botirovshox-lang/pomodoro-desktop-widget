const test = require('node:test'), assert = require('node:assert');
const { Timer } = require('../timer');
const mk = (s) => { let t = 1e6; const tm = new Timer(s, () => t); return [tm, (min) => { t += min * 60000; }]; };

test('пауза сохраняет остаток', () => {
  const [t, go] = mk(); t.start(); go(10); t.pause(); go(99);
  assert.equal(t.remaining(), 15 * 60000); t.start(); go(5); assert.equal(t.remaining(), 10 * 60000);
});
test('полный круг: 4 фокуса, длинный перерыв, счётчик обнулён', () => {
  const [t, go] = mk({ autoFocus: true }); t.start(); const seen = [];
  for (let i = 0; i < 8; i++) { go(t.total / 60000); seen.push(t.tick()); }
  assert.deepEqual(seen, ['focus','short','focus','short','focus','short','focus','long']);
  assert.equal(t.done, 0); assert.equal(t.phase, 'focus'); assert.ok(t.running);
});
test('сон компьютера завершает только один этап', () => {
  const [t, go] = mk(); t.start(); go(600);
  assert.equal(t.tick(), 'focus'); assert.equal(t.tick(), null);
  assert.equal(t.phase, 'short'); assert.equal(t.remaining(), 5 * 60000);
});
test('пропуск не засчитывает фокус', () => {
  const [t] = mk(); t.start(); t.skip(); assert.equal(t.done, 0); assert.equal(t.phase, 'short');
});
test('фокус после перерыва ждёт старта по умолчанию', () => {
  const [t, go] = mk(); t.start(); go(25); t.tick(); go(5); t.tick();
  assert.equal(t.phase, 'focus'); assert.equal(t.running, false);
});
test('смена длительности: сразу до старта, со следующего этапа после', () => {
  const [t, go] = mk(); t.setMinutes('focus', 50); assert.equal(t.remaining(), 50 * 60000);
  t.start(); go(1); t.setMinutes('focus', 15); assert.equal(t.total, 50 * 60000);
  t.reset(); assert.equal(t.total, 15 * 60000); t.setMinutes('focus', 0); assert.equal(t.settings.focus, 1);
});
