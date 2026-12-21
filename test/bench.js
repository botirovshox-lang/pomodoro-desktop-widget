// Расход процессора одной темой: electron test/bench.js <тема> <папка>
const fs = require('fs'), path = require('path'), { app } = require('electron');
const [theme, out] = process.argv.slice(-2), dir = path.join(out, theme); fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify({ prefs: { theme, layer: 'top', sound: false } })); process.env.POMO_USER_DATA = dir;
setTimeout(() => app.exit(2), 45000);
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.on('browser-window-created', (e, x) => { x.setOpacity(0); x.setIgnoreMouseEvents(true); x.setIgnoreMouseEvents = () => {}; x.show = x.showInactive; });
require('../main.js');
app.whenReady().then(async () => {
  const p = global.pomo, wait = (ms) => new Promise((r) => setTimeout(r, ms)), js = (c) => p.win().webContents.executeJavaScript(c);
  const cpu = async () => { app.getAppMetrics(); const a = await js('widget.t'); await js('window.n=0;{const f=widget.frame.bind(widget);widget.frame=(t)=>{n++;f(t)}};0'); await wait(5000);
    return `${app.getAppMetrics().reduce((s, m) => s + m.cpu.percentCPUUsage, 0).toFixed(1)}% (${(await js('n') / 5).toFixed(0)} к/с, ${await js('document.visibilityState')})`; };
  await wait(5000); const idle = await cpu(); await js('widget.frame = Widget.prototype.frame.bind(widget);0'); p.act('toggle'); p.timer.endsAt -= 6e5; p.act('x'); await wait(5000); const run = await cpu();
  fs.writeFileSync(path.join(dir, 'cpu.txt'), `${theme}: ждёт ${idle}, идёт ${run}`); app.exit(0);
});
