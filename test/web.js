// Проверка веб-версии: electron test/web.js <папка> [адрес]
const { app, BrowserWindow } = require('electron'), fs = require('fs'), path = require('path');
const [out, url] = process.argv.slice(process.argv.findIndex((a) => a.endsWith('web.js')) + 1); fs.mkdirSync(out, { recursive: true });
const base = url || 'file:///' + path.join(__dirname, '../dist-web/').replace(/\\/g, '/'), page = (p) => base + p + (url ? '' : 'index.html');
app.setPath('userData', path.join(out, 'ud')); app.commandLine.appendSwitch('disable-renderer-backgrounding'); app.commandLine.appendSwitch('force-device-scale-factor', '1');
let bad = 0; const log = (m) => fs.appendFileSync(path.join(out, 'log.txt'), m + '\n'), ok = (n, v, i = '') => { if (!v) bad++; log(`${v ? 'ok  ' : 'FAIL'} ${n} ${i}`); };
setTimeout(() => { log('FAIL таймаут'); app.exit(2); }, 50000); process.on('unhandledRejection', (e) => { log('FAIL ' + e.stack); app.exit(1); });
app.whenReady().then(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await Promise.all([['en', '', 1280, 900], ['ru', 'ru/', 390, 844]].map(async ([lang, p, w, h]) => {
    const b = new BrowserWindow({ width: w, height: h, show: false, useContentSize: true, webPreferences: { offscreen: true, backgroundThrottling: false, partition: lang } }), errs = [], js = (c) => b.webContents.executeJavaScript(c, true);
    b.webContents.session.setPermissionRequestHandler((x, y, cb) => cb(false));
    b.webContents.on('console-message', (m) => m.level === 'error' && errs.push(m.message)); b.webContents.on('did-fail-load', (e, c, d) => errs.push(d));
    const shot = async (n) => fs.writeFileSync(path.join(out, `${lang}-${n}.png`), (await b.webContents.capturePage()).toPNG());
    await b.loadURL(page(p)); await wait(2500); await shot('top');
    ok(lang + ' виджет', await js('!!document.querySelector("#widget canvas") && document.querySelectorAll(".pick").length === 5'));
    ok(lang + ' нет горизонтальной прокрутки', await js('document.documentElement.scrollWidth <= innerWidth'));
    await js('document.querySelectorAll(".pick")[2].click(); document.getElementById("toggle").click()'); await wait(2500);
    ok(lang + ' таймер идёт', await js('/^24:5/.test(document.title)'), await js('document.title')); await shot('sand');
    await js('document.querySelectorAll(".chip[data-id=bowl]")[0].click()'); await b.loadURL(page(p)); await wait(1500);
    ok(lang + ' после перезагрузки всё на месте', await js('/^24:5/.test(document.title) && document.body.dataset.theme === "sand" && document.querySelector(".chip[data-id=bowl]").getAttribute("aria-pressed") === "true"'));
    await js('scrollTo(0, document.getElementById("settings").offsetTop - 20)'); await wait(500); await shot('settings');
    ok(lang + ' без ошибок', !errs.length, errs.join(' | '));
  }));
  log(bad ? 'ИТОГ: ошибки' : 'ИТОГ: всё ok'); app.exit(bad);
});
