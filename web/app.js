// Веб-версия: тот же таймер и те же темы, вместо главного процесса — localStorage
(() => {
  setLang(document.documentElement.lang);
  const $ = (id) => document.getElementById(id), KEY = 'pomodoro-widget';
  let store = {}; try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const prefs = { theme: 'pencil', sound: true, volume: 0.6, signalFocus: 'bell', signalBreak: 'marimba', ...store.prefs, lang: LANG };
  if (!THEMES.some((t) => t.id === prefs.theme)) prefs.theme = 'pencil';
  const timer = new Timer(store.settings);
  if (store.state && store.state.total > 0) Object.assign(timer, store.state);
  const save = () => { const { phase, running, endsAt, left, total, done } = timer; try { localStorage.setItem(KEY, JSON.stringify({ prefs, settings: timer.settings, state: { phase, running, endsAt, left, total, done } })); } catch {} };
  let widget;
  const scale = () => Math.min(1.35, (innerWidth - 40) / 260);
  const mount = () => { widget?.destroy(); widget = new Widget($('widget'), { theme: prefs.theme, scale: scale(), getState: () => timer.state(), act }); document.body.dataset.theme = prefs.theme; };
  const show = soundPanel($('sound'), { set: (p) => { Object.assign(prefs, p); update(); } });
  function update() {
    save(); show(prefs); widget?.kick();
    $('toggle').textContent = tr(timer.running ? 'mPause' : 'mStart');
    for (const b of document.querySelectorAll('.pick')) b.setAttribute('aria-pressed', b.dataset.id === prefs.theme);
    for (const i of document.querySelectorAll('[data-min]')) if (i !== document.activeElement) i.value = timer.settings[i.dataset.min];
  }
  function pick(id) { prefs.theme = id; mount(); update(); }
  function act(name) {
    Sound.out();
    if (name === 'menu') return $('settings').scrollIntoView({ behavior: REDUCED.matches ? 'auto' : 'smooth' });
    if (name === 'design') return pick(THEMES[(THEMES.findIndex((t) => t.id === prefs.theme) + 1) % THEMES.length].id);
    timer[name]();
    if (name === 'toggle' && timer.running && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
    update();
  }
  for (const t of THEMES) { const b = document.createElement('button'); b.className = 'pick'; b.dataset.id = t.id; b.textContent = themeName(t, LANG); b.addEventListener('click', () => pick(t.id)); $('designs').append(b); }
  for (const n of ['toggle', 'reset', 'skip']) $(n).addEventListener('click', () => act(n));
  for (const i of document.querySelectorAll('[data-min]')) i.addEventListener('change', () => { if (i.value) timer.setMinutes(i.dataset.min, +i.value); i.value = timer.settings[i.dataset.min]; update(); });
  addEventListener('keydown', (e) => { if (e.code === 'Space' && !/^(BUTTON|INPUT|A|SUMMARY)$/.test(e.target.tagName)) { e.preventDefault(); act('toggle'); } });
  addEventListener('resize', () => { if (widget && Math.abs(scale() - widget.scale) > 0.02) { widget.resize(scale()); widget.impl.init?.(widget); } });
  let shown = '';
  const tick = () => {
    const f = timer.tick();
    if (f) {
      Sound.signal(f === 'focus' ? prefs.signalFocus : prefs.signalBreak, f !== 'focus'); update();
      if ('Notification' in window && Notification.permission === 'granted') try { new Notification(tr(f === 'focus' ? 'nFocus' : 'nBreak'), { icon: document.querySelector('link[rel=icon]').href }); } catch {}
    }
    const s = Math.ceil(timer.remaining() / 1000), title = timer.running ? `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')} ${tr(timer.phase)}` : '';
    if (title !== shown) { document.title = title || document.body.dataset.title; shown = title; }
  };
  // Таймер в воркере: в фоновой вкладке браузер замедляет обычный setInterval до раза в минуту
  try { new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 250)'], { type: 'text/javascript' }))).onmessage = tick; } catch { setInterval(tick, 250); }
  fontsReady().then(() => { mount(); update(); });
})();
