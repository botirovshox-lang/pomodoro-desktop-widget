'use strict';
const { app, BrowserWindow, ipcMain, Menu, Tray, Notification, screen, shell, nativeImage } = require('electron');
const fs = require('fs'), path = require('path');
const { Timer, ROUNDS } = require('./timer');
const { THEMES, themeName } = require('./ui/themes/meta');
const { SIGNALS } = require('./ui/sound');
const { STR, tr, setLang } = require('./ui/i18n');
const pin = require('./desktop-layer');

const APP_ID = 'local.pomodoro.widget';
const TEST = process.env.POMO_USER_DATA; // отдельный профиль для проверок
if (TEST) app.setPath('userData', TEST);
app.setAppUserModelId(APP_ID);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// Иначе Chromium даёт скрытому окну низший приоритет, и на загруженной машине виджет не открывается
app.commandLine.appendSwitch('disable-renderer-backgrounding');

const FILE = path.join(app.getPath('userData'), 'settings.json');
const load = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return {}; } };
const saved = load();
const prefs = { theme: null, scale: 1, sound: true, volume: 0.6, signalFocus: 'bell', signalBreak: 'marimba', layer: 'top', lang: null, x: null, y: null, day: '', today: 0, ...saved.prefs };
// До версии 1.1 виджет по умолчанию прятался под окнами: выглядело так, будто выбор дизайна не сработал
if (saved.prefs && !saved.prefs.v) { prefs.layer = 'top'; prefs.lang = 'ru'; }
prefs.v = 2;
const timer = new Timer(saved.timer);
let editField = null;
let win, gallery, toast, tray, grab, lastNote, quitting = false;

let saveTimer;
const flush = () => { clearTimeout(saveTimer); saveTimer = null; fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify({ prefs, timer: timer.settings }, null, 2)); };
const save = () => { saveTimer ??= setTimeout(flush, 400); };
const theme = () => THEMES.find((t) => t.id === prefs.theme) || THEMES[0];
const today = () => { const d = new Date().toLocaleDateString('sv'); if (prefs.day !== d) { prefs.day = d; prefs.today = 0; } return prefs.today; };
const alive = (w) => w && !w.isDestroyed();

function push() {
  const s = { ...timer.state(), theme: theme().id, scale: prefs.scale, lang: prefs.lang, sound: prefs.sound, volume: prefs.volume, signalFocus: prefs.signalFocus, signalBreak: prefs.signalBreak };
  if (alive(win)) win.webContents.send('state', s);
  if (alive(gallery)) gallery.webContents.send('prefs', { ...s, theme: prefs.theme, minutes: { focus: timer.settings.focus, short: timer.settings.short, long: timer.settings.long } });
  if (tray) tray.setToolTip(`Pomodoro. ${tr('today')}: ${today()}`);
}

// ---------- окно виджета ----------
function size() { const t = theme(); return { width: Math.round(t.w * prefs.scale), height: Math.round(t.h * prefs.scale) }; }
function fit(x, y, s) {
  const a = screen.getDisplayMatching({ x, y, ...s }).workArea;
  return { x: Math.round(Math.min(Math.max(x, a.x), a.x + a.width - s.width)), y: Math.round(Math.min(Math.max(y, a.y), a.y + a.height - s.height)), ...s };
}
function place() {
  const s = size(), a = screen.getPrimaryDisplay().workArea;
  return prefs.x === null ? fit(a.x + a.width - s.width - 40, a.y + 40, s) : fit(prefs.x, prefs.y, s);
}
function setBounds(b) { win.setBounds(b); prefs.x = b.x; prefs.y = b.y; save(); }
function applyLayer() {
  if (!alive(win)) return;
  const top = prefs.layer === 'top';
  win.setAlwaysOnTop(top, 'floating');
  pin(win, !top);
}
function openWidget() {
  if (alive(win)) { win.showInactive(); applyLayer(); push(); return; }
  win = new BrowserWindow({ ...place(), frame: false, transparent: true, backgroundColor: '#00000000', hasShadow: false, resizable: false, maximizable: false, minimizable: false, fullscreenable: false, skipTaskbar: true, show: false, title: 'Pomodoro',
    webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  win.loadFile(path.join(__dirname, 'ui/widget.html'));
  win.once('ready-to-show', () => { win.showInactive(); applyLayer(); });
  // Если окно закрыли снаружи (например, Alt+F4), возвращаем: выход только через меню
  win.on('closed', () => { win = null; if (!quitting) setTimeout(openWidget, 2500); });
}
function setTheme(id) {
  const old = alive(win) ? win.getBounds() : null;
  prefs.theme = id; save();
  if (old) { const s = size(); setBounds(fit(old.x + (old.width - s.width) / 2, old.y + (old.height - s.height) / 2, s)); }
  openWidget(); push();
  win.show(); win.moveTop();
}
function setScale(k) { prefs.scale = k; if (alive(win)) { const b = win.getBounds(); setBounds(fit(b.x, b.y, size())); } save(); push(); }

// field: какое поле минут сразу открыть для ввода
function openGallery(field) {
  editField = typeof field === 'string' ? field : null;
  if (alive(gallery)) { gallery.show(); sendEdit(); return; }
  const a = screen.getPrimaryDisplay().workAreaSize;
  gallery = new BrowserWindow({ width: Math.min(1310, a.width), height: Math.min(840, a.height - 40), useContentSize: true, autoHideMenuBar: true, backgroundColor: '#c9d3d8', title: 'Pomodoro',
    icon: path.join(__dirname, 'assets/icon.png'), webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  gallery.removeMenu(); gallery.loadFile(path.join(__dirname, 'ui/gallery.html'));
}

function sendEdit() { if (editField) { gallery.webContents.send('edit', editField); editField = null; } }

// ---------- меню ----------
function menu() {
  const radio = (label, checked, click) => ({ label, type: 'radio', checked, click });
  const minutes = (phase, list) => [...new Set([...list, timer.settings[phase]])].sort((a, b) => a - b)
    .map((m) => radio(`${m} ${tr('min')}`, timer.settings[phase] === m, () => change({ minutes: { [phase]: m } })))
    .concat({ type: 'separator' }, { label: tr('custom'), click: () => openGallery(phase) });
  const flag = (label, on, click) => ({ label, type: 'checkbox', checked: on, click });
  const s = timer.settings, visible = alive(win) && win.isVisible();
  const signals = (key, up) => SIGNALS.map((x) => radio(prefs.lang === 'ru' ? x.name : x.en, prefs[key] === x.id, () => { change({ [key]: x.id }); if (alive(win)) win.webContents.send('finished', up ? 'short' : 'focus'); }));
  const layer = (l) => () => { prefs.layer = l; save(); openWidget(); };
  return Menu.buildFromTemplate([
    { label: tr(timer.running ? 'mPause' : 'mStart'), click: () => act('toggle') },
    { label: tr('mReset'), click: () => act('reset') },
    { label: tr(timer.phase === 'focus' ? 'mToBreak' : 'mToFocus'), click: () => act('skip') },
    { type: 'separator' },
    { label: tr('mDesign'), submenu: THEMES.map((t) => radio(themeName(t, prefs.lang), theme().id === t.id, () => setTheme(t.id))) },
    { label: tr('mGallery'), click: openGallery },
    { label: tr('mSize'), submenu: [['small', 0.8], ['normal', 1], ['large', 1.35]].map(([l, k]) => radio(tr(l), prefs.scale === k, () => setScale(k))) },
    { type: 'separator' },
    { label: tr('mFocus'), submenu: minutes('focus', [15, 25, 45, 50]) },
    { label: tr('mShort'), submenu: minutes('short', [3, 5, 10]) },
    { label: tr('mLong'), submenu: minutes('long', [15, 20, 30]) },
    flag(tr('mAutoBreak'), s.autoBreak, () => { s.autoBreak = !s.autoBreak; save(); }),
    flag(tr('mAutoFocus'), s.autoFocus, () => { s.autoFocus = !s.autoFocus; save(); }),
    { type: 'separator' },
    { label: `${tr('volume')}: ${Math.round(prefs.volume * 100)}%`, submenu: [0, 0.2, 0.4, 0.6, 0.8, 1].map((x) => radio(`${x * 100}%`, Math.abs(prefs.volume - x) < 0.01, () => change({ volume: x }))) },
    { label: tr('endFocus'), submenu: signals('signalFocus', false) },
    { label: tr('endBreak'), submenu: signals('signalBreak', true) },
    flag(tr('effects'), prefs.sound, () => change({ sound: !prefs.sound })),
    { type: 'separator' },
    radio(tr('mTop'), prefs.layer === 'top', layer('top')),
    radio(tr('mDesk'), prefs.layer === 'desktop', layer('desktop')),
    { type: 'separator' },
    { label: tr(visible ? 'mHide' : 'mShow'), click: () => (visible ? hide() : openWidget()) },
    ...(app.isPackaged ? [flag(tr('mLogin'), app.getLoginItemSettings().openAtLogin, (i) => app.setLoginItemSettings({ openAtLogin: i.checked }))] : []),
    { label: 'Language', submenu: [radio('Русский', prefs.lang === 'ru', () => change({ lang: 'ru' })), radio('English', prefs.lang === 'en', () => change({ lang: 'en' }))] },
    { label: tr('mQuit'), click: () => app.quit() },
  ]);
}

// ---------- действия ----------
// Уведомление Windows, а если они отключены в системе — собственная карточка в углу экрана
function notify(title, body) {
  const n = new Notification({ title, body, silent: true, icon: path.join(__dirname, 'assets/icon.png') });
  n.on('click', openWidget); n.on('failed', () => showToast(title, body)); n.show(); return n;
}
function showToast(title, body) {
  if (alive(toast)) toast.destroy();
  const a = screen.getPrimaryDisplay().workArea, w = 380, h = 100;
  const t = toast = new BrowserWindow({ x: a.x + a.width - w - 12, y: a.y + a.height - h - 12, width: w, height: h, frame: false, transparent: true, backgroundColor: '#00000000', hasShadow: false, resizable: false, skipTaskbar: true, focusable: false, show: false, title: 'Pomodoro',
    webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  t.setAlwaysOnTop(true, 'screen-saver'); t.loadFile(path.join(__dirname, 'ui/toast.html'), { query: { title, body } });
  t.once('ready-to-show', () => { t.showInactive(); setTimeout(() => alive(t) && t.destroy(), 9000); });
}
// Настройки из окна и меню: принимаем только известные поля с допустимыми значениями
function change(p) {
  const sig = (id) => SIGNALS.some((x) => x.id === id);
  if (typeof p?.volume === 'number' && p.volume >= 0 && p.volume <= 1) prefs.volume = p.volume;
  if (typeof p?.sound === 'boolean') prefs.sound = p.sound;
  if (sig(p?.signalFocus)) prefs.signalFocus = p.signalFocus;
  if (sig(p?.signalBreak)) prefs.signalBreak = p.signalBreak;
  for (const k of ['focus', 'short', 'long']) if (Number.isFinite(p?.minutes?.[k])) timer.setMinutes(k, p.minutes[k]);
  if (p?.lang && STR[p.lang]) { prefs.lang = p.lang; setLang(p.lang); }
  save(); push();
}
function hide() { if (!alive(win)) return; win.hide(); if (!prefs.told) { prefs.told = true; save(); notify(tr('nHidden'), tr('nHiddenBody')); } }
function act(name) {
  if (name === 'menu') return menu().popup({ window: win });
  if (name === 'show') { if (alive(toast)) toast.destroy(); return openWidget(); }
  if (name === 'design') return setTheme(THEMES[(THEMES.indexOf(theme()) + 1) % THEMES.length].id);
  if (name === 'plus' || name === 'minus') {
    const idle = !timer.running && timer.left === timer.total; if (!idle) return;
    timer.setMinutes(timer.phase, timer.settings[timer.phase] + (name === 'plus' ? 1 : -1)); save();
  } else if (['toggle', 'reset', 'skip'].includes(name)) timer[name]();
  push();
}
function finished(phase) {
  if (phase === 'focus') { today(); prefs.today++; save(); }
  push();
  if (alive(win)) win.webContents.send('finished', phase);
  const wait = timer.running ? '' : ` ${tr('nWait')}`, min = `${timer.settings[timer.phase]} ${tr('min')}.${wait}`;
  lastNote = phase === 'focus' ? notify(tr(timer.phase === 'long' ? 'nRound' : 'nFocus'), `${tr('nRest')}: ${min}`) : notify(tr('nBreak'), `${tr('mFocus')}: ${min}`);
}

// Ярлыки: рабочий стол и меню «Пуск» (без второго Windows не показывает уведомления)
function shortcuts() {
  const o = { target: process.execPath, cwd: path.dirname(process.execPath), description: 'Виджет Pomodoro', appUserModelId: APP_ID };
  return [app.getPath('desktop'), path.join(app.getPath('appData'), 'Microsoft/Windows/Start Menu/Programs')]
    .map((d) => shell.writeShortcutLink(path.join(d, 'Pomodoro.lnk'), 'create', o));
}

if (process.argv.includes('--make-shortcuts')) app.whenReady().then(() => app.exit(shortcuts().every(Boolean) ? 0 : 1));
else if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { openWidget(); openGallery(); });
  app.on('window-all-closed', () => {});
  app.on('before-quit', () => { quitting = true; flush(); });
  app.whenReady().then(() => {
    prefs.lang ??= /^(ru|uz|kk|be|uk|ky|tg)/.test(app.getLocale()) ? 'ru' : 'en'; setLang(prefs.lang);
    const mine = (e) => alive(win) && e.sender === win.webContents;
    ipcMain.on('ready', (e) => { push(); if (alive(gallery) && e.sender === gallery.webContents) sendEdit(); });
    ipcMain.on('set', (e, p) => change(p));
    ipcMain.on('act', (e, name) => act(name));
    ipcMain.on('pick', (e, id) => { if (THEMES.some((t) => t.id === id)) setTheme(id); });
    ipcMain.on('hit', (e, on) => { if (mine(e) && !grab) win.setIgnoreMouseEvents(!on, { forward: true }); });
    ipcMain.on('drag', (e, step) => {
      if (!mine(e)) return;
      const c = screen.getCursorScreenPoint();
      if (step === 'start') { const b = win.getBounds(); grab = { x: c.x - b.x, y: c.y - b.y }; }
      else if (grab) { win.setBounds({ x: c.x - grab.x, y: c.y - grab.y, ...size() }); if (step === 'end') { grab = null; const b = win.getBounds(); setBounds(fit(b.x, b.y, size())); } }
    });
    tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'assets/tray.png')));
    tray.on('click', () => (alive(win) && win.isVisible() ? hide() : openWidget()));
    tray.on('right-click', () => tray.popUpContextMenu(menu()));
    screen.on('display-removed', () => { if (alive(win)) setBounds(place()); });
    setInterval(() => { const p = timer.tick(); if (p) finished(p); }, 250);
    if (prefs.theme) openWidget(); else openGallery();
    push();
  });
}
if (TEST) global.pomo = { timer, prefs, act, setTheme, win: () => win, gallery: () => gallery, applyLayer, change, hide, openWidget, openGallery, note: () => lastNote, toast: () => toast };
