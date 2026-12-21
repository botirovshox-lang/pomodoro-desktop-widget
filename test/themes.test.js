// Каждая тема рисует кадры на заглушке canvas: ловит зависания, исключения и слишком много штрихов.
const test = require('node:test'), assert = require('node:assert'), vm = require('node:vm'), fs = require('fs'), path = require('path');
const ui = path.join(__dirname, '..', 'ui');
function load(id) {
  let calls = 0;
  const g = () => new Proxy({ globalAlpha: 1 }, { get: (t, k) => k in t ? t[k] : (...a) => { calls++;
    for (const n of a) if (typeof n === 'number' && !Number.isFinite(n)) throw new Error(`${String(k)}: не число`);
    if (/Gradient$/.test(String(k))) return { addColorStop() {} };
    if (k === 'createImageData') return { data: new Uint8ClampedArray(a[0] * a[1] * 4) }; } });
  class OffscreenCanvas { constructor(w, h) { this.width = w; this.height = h; this.c = g(); } getContext() { return this.c; } }
  class ImageData { constructor(w, h) { this.data = new Uint8ClampedArray(w * h * 4); } }
  const box = vm.createContext({ matchMedia: () => ({ matches: false }), OffscreenCanvas, ImageData, console, performance, devicePixelRatio: 1.25 });
  for (const f of ['themes/meta.js', 'i18n.js', 'sound.js', 'engine.js', `themes/${id}.js`]) vm.runInContext(fs.readFileSync(path.join(ui, f), 'utf8'), box, { filename: f });
  const run = (c) => vm.runInContext(c, box, { timeout: 40000 });
  box.g = g(); run(`Sound.on = false; var T = THEME_IMPL.${id}(), M = THEMES.find(t => t.id === '${id}'), t = 0;
    var W = { impl: T, canvas: { width: M.w * 1.25, height: M.h * 1.25 }, dpr: 1.25, scale: 1, meta: M, over: true, mouse: { x: 100, y: 100 }, buttonPos: i => ({ x: T.controls.x + (i - 2) * T.controls.gap, y: T.controls.y }) };
    T.init?.(W);
    var frames = (n, fill, o = {}) => { for (let i = 0; i < n; i++) { t += .033; T.draw(g, { mm: '14', ss: String(10 + i % 50), label: 'фокус', done: 2, focus: true, running: true, hover: .5, fill, target: fill, p: fill, ...o }, t, .033, W); } }`);
  return { run, calls: () => calls };
}
for (const id of (process.env.THEME || 'pencil,breath,sand,water,bubbles').split(',')) test(id, () => {
  const { run, calls } = load(id);
  run('frames(1, 0)'); const c0 = calls(), t0 = performance.now(); run('frames(30, .97)');
  console.log(`${id}: ${((performance.now() - t0) / 30).toFixed(1)} ms JS, ${Math.round((calls() - c0) / 30)} вызовов canvas на кадр`);
  { const t1 = performance.now(); run('for (let i = 0; i < 60; i++) frames(1, .97 + i * 1e-5)'); console.log(`${id}: спокойно ${((performance.now() - t1) / 60).toFixed(1)} ms`); }
  run(`for (let i = 0; i < 60; i++) { T.move(40 + i * 2, 60 + i * 3, 2, 3); frames(1, .5); }
       T.tap(120, 110); T.shake(20, -9); frames(30, .5); frames(30, .4, { focus: false }); frames(5, 1); frames(5, 0);`);
  if (id === 'sand') { run('frames(600, 1)'); assert.ok(run('T.level()') > 0.98, 'капсула заполняется доверху'); run('frames(900, 0)'); assert.ok(run('T.level()') < 0.02, 'и пустеет до дна'); }
  assert.equal(run('T.hit(M.w / 2, M.h / 2) && !T.hit(1, 1)'), true);
});
