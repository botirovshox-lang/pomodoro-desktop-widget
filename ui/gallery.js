// Все темы живьём и настройки звука
const total = 25 * 60000, demo = { phase: 'focus', total, left: 0, running: true, done: 2, endsAt: Date.now() + total * 0.58 };
const $ = (id) => document.getElementById(id), show = soundPanel($('sound'), window.pomo), minutes = minutesPanel($('minutes'), window.pomo);
let lang, widgets = [];
function build() {
  widgets.forEach((w) => w.destroy()); widgets = []; $('row').replaceChildren(); document.documentElement.lang = lang; $('title').textContent = tr('title');
  for (const t of THEMES) {
    const item = document.createElement('div'), stage = document.createElement('div'), box = document.createElement('div'), b = document.createElement('button'), hint = document.createElement('p');
    item.className = 'item'; stage.className = 'stage'; b.className = 'pick'; b.dataset.id = t.id; hint.className = 'hint';
    b.textContent = themeName(t, lang); hint.textContent = lang === 'ru' ? t.hint : t.hintEn; stage.append(box); item.append(stage, b, hint); $('row').append(item);
    b.addEventListener('click', () => window.pomo.pick(t.id));
    widgets.push(new Widget(box, { theme: t.id, scale: 0.92, controls: false, getState: () => demo, act() {} }));
  }
}
window.pomo.onPrefs((p) => {
  setLang(p.lang); if (lang !== p.lang) { lang = p.lang; build(); }
  show(p); minutes.show(p); for (const b of document.querySelectorAll('.pick')) b.setAttribute('aria-pressed', b.dataset.id === p.theme);
  const t = THEMES.find((x) => x.id === p.theme); $('status').textContent = t ? tr('placed').replace('%', themeName(t, lang)) : tr('tip');
});
window.pomo.onEdit((k) => { minutes.edit(k); $('minutes').scrollIntoView({ block: 'center' }); });
fontsReady().then(() => window.pomo.ready());
