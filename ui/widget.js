const root = document.getElementById('root');
let widget, state;
const act = (name) => window.pomo.act(name);
window.pomo.onState((s) => {
  const before = state; state = s; Sound.on = s.sound; Sound.volume = s.volume; setLang(s.lang);
  if (!widget || before.theme !== s.theme || before.lang !== s.lang) {
    widget?.destroy();
    widget = new Widget(root, { theme: s.theme, scale: s.scale, getState: () => state, act, hit: window.pomo.hit, drag: window.pomo.drag });
  } else if (before.scale !== s.scale) { widget.resize(s.scale); widget.impl.init?.(widget); }
  widget.kick();
});
window.pomo.onFinished((phase) => Sound.signal(phase === 'focus' ? state.signalFocus : state.signalBreak, phase !== 'focus'));
addEventListener('contextmenu', (e) => { e.preventDefault(); act('menu'); });
addEventListener('keydown', (e) => {
  if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); act('toggle'); }
  if (e.key === 'ArrowUp') act('plus');
  if (e.key === 'ArrowDown') act('minus');
  if (e.key === 'ArrowRight') act('design');
  if (/^[1-5]$/.test(e.key)) window.pomo.pick(THEMES[e.key - 1].id);
});
addEventListener('wheel', (e) => act(e.deltaY < 0 ? 'plus' : 'minus'), { passive: true });
fontsReady().then(() => window.pomo.ready());
