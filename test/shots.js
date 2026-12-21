// Снимки всех тем и цена кадра: electron test/shots.js <папка>
const { app, BrowserWindow } = require('electron'), fs = require('fs'), path = require('path');
const out = process.argv.at(-1), T0 = Date.now(); fs.mkdirSync(out, { recursive: true });
const log = (m) => fs.appendFileSync(path.join(out, 'log.txt'), `${Date.now() - T0} ms  ${m}\n`);
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.setPath('userData', path.join(app.getPath('temp'), 'pomodoro-shots'));
setTimeout(() => { log('ТАЙМАУТ'); app.exit(2); }, 50000);
process.on('uncaughtException', (e) => { log(e.stack); app.exit(1); });
app.whenReady().then(async () => {
  log('ready');
  const w = new BrowserWindow({ width: 1240, height: 1440, show: false, useContentSize: true, paintWhenInitiallyHidden: true, webPreferences: { offscreen: true, backgroundThrottling: false } });
  w.webContents.on('console-message', (e) => log('console: ' + e.message));
  w.webContents.on('unresponsive', () => log('страница зависла'));
  await w.loadFile(path.join(__dirname, 'shots.html')); log('loaded');
  await new Promise((r) => setTimeout(r, 6000));
  log('ms/frame ' + await w.webContents.executeJavaScript(`(()=>{const o={};THEMES.forEach((t,i)=>{const w=ws[i+5],a=performance.now();for(let k=0;k<20;k++)w.impl.draw(w.g,w.view(.033),w.t+=.033,.033,w);o[t.id]=+((performance.now()-a)/20).toFixed(2)});return JSON.stringify(o)})()`));
  log('errors ' + await w.webContents.executeJavaScript('JSON.stringify(errs)'));
  for (const [i, y] of [0, 700].entries()) {
    await w.webContents.executeJavaScript(`scrollTo(0, ${y}); new Promise((r) => setTimeout(r, 400))`);
    fs.writeFileSync(path.join(out, `all${i}.png`), (await w.webContents.capturePage()).toPNG());
  }
  log('png');
  app.exit(0);
});
