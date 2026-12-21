// Картинки для README: electron scripts/demo.js <папка кадров>. Кадры в GIF собирает ffmpeg.
const { app, BrowserWindow } = require('electron'), fs = require('fs'), path = require('path');
const out = process.argv.at(-1); fs.mkdirSync(out, { recursive: true }); app.setPath('userData', path.join(out, 'ud'));
app.commandLine.appendSwitch('disable-renderer-backgrounding'); app.commandLine.appendSwitch('force-device-scale-factor', '1');
setTimeout(() => app.exit(2), 55000);
app.whenReady().then(async () => {
  const w = new BrowserWindow({ width: 1240, height: 370, show: false, useContentSize: true, webPreferences: { offscreen: true, backgroundThrottling: false } });
  await w.loadFile(path.join(__dirname, 'demo.html')); const js = (c) => w.webContents.executeJavaScript(c), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await wait(2000); const N = 90;
  for (let i = 0; i < N; i++) { const t = Date.now(); await js(`p=${Math.min(1, i / (N - 14)) * 0.97}`); fs.writeFileSync(path.join(out, `f${String(i).padStart(3, '0')}.jpg`), (await w.webContents.capturePage()).toJPEG(95)); await wait(Math.max(0, 100 - (Date.now() - t))); }
  w.setContentSize(1280, 640); await js('p=0.55;document.body.className="og"'); await wait(3500); fs.writeFileSync(path.join(out, 'og.png'), (await w.webContents.capturePage()).toPNG());
  fs.writeFileSync(path.join(out, 'done.txt'), 'ok'); app.exit(0);
});
