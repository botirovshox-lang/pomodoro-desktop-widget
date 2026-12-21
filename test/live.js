// Живая проверка Win+D и уведомления Windows. На пару секунд сворачивает окна на экране: electron test/live.js <папка>
const fs = require('fs'), path = require('path'), { app } = require('electron');
const out = process.argv.at(-1), prof = path.join(out, 'profile'); fs.mkdirSync(prof, { recursive: true });
fs.writeFileSync(path.join(prof, 'settings.json'), JSON.stringify({ prefs: { v: 2, theme: 'water', layer: 'desktop', lang: 'ru', volume: 0.4 } })); process.env.POMO_USER_DATA = prof;
const log = (m) => fs.appendFileSync(path.join(out, 'log.txt'), m + '\n'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
setTimeout(() => { log('ТАЙМАУТ'); app.exit(2); }, 45000); process.on('unhandledRejection', (e) => { log('FAIL ' + e.stack); app.exit(1); });
require('../main.js');
app.whenReady().then(async () => {
  const p = global.pomo, koffi = require('koffi'), u = koffi.load('user32.dll'); await wait(4000);
  const fgw = u.func('intptr_t __stdcall GetForegroundWindow()'), cn = u.func('int __stdcall GetClassNameW(intptr_t h, _Out_ uint16_t *b, int n)'), gl = u.func('int32_t __stdcall GetWindowLongW(intptr_t h, int i)');
  const POINT = koffi.struct('POINT', { x: 'long', y: 'long' }), RECT = koffi.struct('RECT', { l: 'long', t: 'long', r: 'long', b: 'long' });
  const from = u.func('intptr_t __stdcall WindowFromPoint(POINT p)'), rect = u.func('bool __stdcall GetWindowRect(intptr_t h, _Out_ RECT *r)'), iconic = u.func('bool __stdcall IsIconic(intptr_t h)'), vis = u.func('bool __stdcall IsWindowVisible(intptr_t h)'), anc = u.func('intptr_t __stdcall GetAncestor(intptr_t h, uint32_t f)');
  const key = u.func('void __stdcall keybd_event(uint8_t vk, uint8_t scan, uint32_t flags, uintptr_t extra)');
  const toggle = () => { key(0x5B, 0, 0, 0); key(0x44, 0, 0, 0); key(0x44, 0, 2, 0); key(0x5B, 0, 2, 0); }; // Win+D
  const seen = () => { const w = p.win(), h = Number(w.getNativeWindowHandle().readBigInt64LE()), r = {}; rect(h, r); w.setIgnoreMouseEvents(false); const top = anc(from({ x: (r.l + r.r) >> 1, y: (r.t + r.b) >> 1 }), 2); const fg = fgw(); const cls = (q) => { const b = new Uint16Array(64); return q ? String.fromCharCode(...b.subarray(0, cn(q, b, 64))) : '0'; }; return { fg: cls(fg), under: cls(top), exTop: !!(gl(h, -20) & 8), visible: vis(h), iconic: iconic(h), onTopAtPoint: top === h }; };
  for (const layer of ['desktop', 'top']) {
    p.prefs.layer = layer; p.applyLayer(); await wait(400); const before = seen(); toggle(); await wait(1500); const during = seen(); toggle(); await wait(1200); const after = seen();
    log(`${/Progman|WorkerW/.test(during.fg) && during.visible && !during.iconic && during.onTopAtPoint ? 'ok  ' : 'FAIL'} Win+D, слой ${layer}: до ${JSON.stringify(before)} во время ${JSON.stringify(during)} после ${JSON.stringify(after)}`);
  }
  p.act('toggle'); p.timer.endsAt = Date.now() + 200; const t = Date.now(); while (!p.note() && Date.now() - t < 3000) await wait(5);
  const n = p.note(); let state = 'нет события'; n.on('show', () => { state = 'показано'; }); n.on('failed', (e, m) => { state = 'ошибка ' + m; }); await wait(3500); const tw = p.toast(); if (tw && !tw.isDestroyed()) { log(`ok   своя карточка видна: ${tw.isVisible()}`); fs.writeFileSync(path.join(out, 'toast.png'), (await tw.webContents.capturePage()).toPNG()); } log(`уведомление «${n.title}»: ${state}`);
  log('КОНЕЦ'); app.exit(0);
});
