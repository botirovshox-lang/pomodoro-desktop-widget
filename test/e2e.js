// Сквозная проверка настоящего приложения в отдельном профиле: electron test/e2e.js <папка>
const fs = require('fs'), path = require('path'), { app, screen } = require('electron');
const out = process.argv.at(-1); fs.rmSync(path.join(out, 'profile'), { recursive: true, force: true }); fs.mkdirSync(path.join(out, 'profile'), { recursive: true });
process.env.POMO_USER_DATA = path.join(out, 'profile');
const T0 = Date.now(), log = (m) => fs.appendFileSync(path.join(out, 'log.txt'), `${((Date.now() - T0) / 1000).toFixed(1)}s ${m}\n`);
let bad = 0; const ok = (name, v, info = '') => { if (!v) bad++; log(`${v ? 'ok  ' : 'FAIL'} ${name} ${info}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await f()) return true; } catch {} await sleep(150); } return false; };
setTimeout(() => { log('FAIL таймаут'); app.exit(2); }, 100000);
process.on('uncaughtException', (e) => { log('FAIL ' + e.stack); app.exit(1); });
// Окна прозрачные и не забирают фокус: проверка не мешает работать за компьютером
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.on('browser-window-created', (e, x) => { x.setOpacity(0); x.setIgnoreMouseEvents(true); x.setIgnoreMouseEvents = () => {}; x.show = x.showInactive; });
process.on('unhandledRejection', (e) => { log('FAIL ' + e.stack); app.exit(1); });
require('../main.js');
app.whenReady().then(async () => {
  await sleep(300); const p = global.pomo, js = (w, c) => w.webContents.executeJavaScript(c);
  const errs = []; app.on('web-contents-created', (e, c) => c.on('console-message', (m) => errs.push(m.message)));
  for (const w of [p.win(), p.gallery()]) w?.webContents.on('console-message', (m) => errs.push(m.message));
  ok('первый запуск: галерея, без виджета', p.gallery() && !p.win());
  ok('галерея: 5 дизайнов', await until(() => js(p.gallery(), 'document.querySelectorAll(".pick").length === 5')));
  await sleep(5000);
  log('галерея ' + await js(p.gallery(), 'document.visibilityState + " кадров/с " + 0') + ' visible=' + p.gallery().isVisible() + ' min=' + p.gallery().isMinimized());
  ok('галерея анимируется', await js(p.gallery(), 'new Promise(r => { let n = 0; const f = () => { n++; requestAnimationFrame(f); }; f(); setTimeout(() => r(n), 1500); })') > 15);
  ok('галерея: всё в один ряд', await js(p.gallery(), 'new Set([...document.querySelectorAll(".item")].map(e => e.offsetTop)).size === 1 && document.documentElement.scrollHeight <= innerHeight + 1'));
  fs.writeFileSync(path.join(out, 'gallery.png'), (await p.gallery().webContents.capturePage()).toPNG());
  await js(p.gallery(), 'document.querySelectorAll(".pick")[3].click()');
  ok('выбор открывает виджет поверх окон', await until(() => p.win()?.isVisible() && p.win().isAlwaysOnTop()) && p.prefs.theme === 'water');
  ok('галерея сообщает о выборе', await js(p.gallery(), 'document.getElementById("status").textContent.length > 20 && document.querySelectorAll(".chip").length === 14'));
  // Закрытое окнами окно Chromium не анимирует, поэтому для проверки отрисовки поднимаем его
  const w = () => p.win(); p.prefs.layer = 'top'; p.applyLayer();
  ok('виджет нарисован', await until(() => js(w(), 'widget?.t > 0.2')));
  ok('кнопка отмечена', await js(p.gallery(), 'document.querySelectorAll(".pick")[3].getAttribute("aria-pressed") === "true"'));
  p.gallery().close();
  const click = async (x, y) => { for (const type of ['mouseMove', 'mouseDown', 'mouseUp']) { w().webContents.sendInputEvent({ type, x, y, button: 'left', clickCount: 1 }); await sleep(80); } await sleep(300); };
  await click(125, 116); ok('щелчок по времени запускает', p.timer.running);
  await js(w(), 'dispatchEvent(new KeyboardEvent("keydown",{code:"Space"}))'); await sleep(300); ok('пробел ставит паузу', !p.timer.running);
  await js(w(), 'document.querySelector("[data-act=reset]").click()'); await sleep(300); ok('сброс', p.timer.left === p.timer.total);
  p.act('plus'); ok('колесо: +1 минута', p.timer.settings.focus === 26); p.act('minus');
  // Своё число минут: ввод в окне, границы, запрет мусора, поведение на идущем этапе
  p.openGallery('short'); await until(() => js(p.gallery(), 'document.activeElement.dataset.min === "short"'));
  ok('«Своё число…» открывает нужное поле', await js(p.gallery(), 'document.activeElement.dataset.min === "short"'));
  const type = async (k, v) => { await js(p.gallery(), `{ const i = document.querySelector('[data-min=${k}]'); i.focus(); i.value = '${v}'; i.dispatchEvent(new Event('change')); i.blur(); } 0`); await sleep(250); };
  await type('focus', 37); await type('short', 8); await type('long', 500);
  ok('свои минуты приняты', p.timer.settings.focus === 37 && p.timer.settings.short === 8 && p.timer.settings.long === 180 && p.timer.left === 37 * 60000, JSON.stringify(p.timer.settings));
  await type('focus', ''); p.change({ minutes: { focus: 'много' } }); ok('пустое и нечисло не принимаются', p.timer.settings.focus === 37 && await js(p.gallery(), 'document.querySelector("[data-min=focus]").value === "37"'));
  p.act('toggle'); await type('focus', 25); ok('идущий этап не меняется, подсказка есть', p.timer.total === 37 * 60000 && p.timer.settings.focus === 25 && await js(p.gallery(), 'document.querySelector(".mnote").textContent === tr("later")'));
  fs.writeFileSync(path.join(out, 'minutes.png'), (await p.gallery().webContents.capturePage()).toPNG());
  p.act('reset'); await type('short', 5); await type('long', 15); p.gallery().close(); await sleep(200);
  p.act('toggle'); p.timer.endsAt = Date.now() + 300; await sleep(1500);
  ok('конец фокуса: перерыв пошёл, фокус засчитан', p.timer.phase === 'short' && p.timer.running && p.timer.done === 1 && p.prefs.today === 1);
  p.prefs.layer = 'desktop'; p.applyLayer(); await sleep(200);
  const n = p.note(); log(`уведомление: «${n?.title}» / «${n?.body}»`);
  ok('на рабочем столе: не поверх окон', !w().isAlwaysOnTop());
  p.hide(); ok('скрыт, таймер идёт', !w().isVisible() && p.timer.running); p.openWidget(); ok('снова показан', w().isVisible());
  p.change({ volume: 0.3, signalFocus: 'bowl', signalBreak: 'взлом', lang: 'en' }); await sleep(700);
  ok('звук и язык дошли до виджета', await js(w(), 'Sound.volume === 0.3 && state.signalFocus === "bowl" && state.signalBreak === "marimba" && LANG === "en"')); p.change({ lang: 'ru' });
  p.prefs.layer = 'top'; p.applyLayer(); await sleep(200); ok('поверх окон', w().isAlwaysOnTop());
  const area = screen.getPrimaryDisplay().workArea;
  for (const { id, w: tw, h: th } of require('../ui/themes/meta').THEMES) {
    p.setTheme(id); const drawn = await until(() => js(w(), `widget.meta.id === '${id}' && widget.t > 0.3`)); await sleep(2000);
    const b = w().getBounds(); ok(id, drawn && Math.abs(b.width - tw) <= 2 && Math.abs(b.height - th) <= 2 && b.x >= area.x && b.x + b.width <= area.x + area.width, JSON.stringify(b));
    fs.writeFileSync(path.join(out, `w-${id}.png`), (await w().webContents.capturePage()).toPNG());
  }
  const m = app.getAppMetrics(); log('память МБ (своя) ' + m.map((x) => x.type + ' ' + Math.round((x.memory.privateBytes || 0) / 1024)).join(', '));
  p.prefs.layer = 'desktop'; p.applyLayer();
  await sleep(600); const f = JSON.parse(fs.readFileSync(path.join(out, 'profile/settings.json'))); ok('настройки сохранены', f.prefs.theme === 'bubbles' && f.prefs.today === 1);
  ok('ошибок в консоли нет', !errs.length, errs.slice(0, 3).join(' | ')); log(bad ? `ИТОГ: ${bad} ошибок` : 'ИТОГ: всё ok'); app.exit(bad ? 1 : 0);
});
