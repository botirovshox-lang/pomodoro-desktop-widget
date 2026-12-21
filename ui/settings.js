// Панель звука: общая для окна приложения и веб-версии. api: { set(patch) }
function soundPanel(root, api) {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  let prefs = {}, vol, eff; const groups = {};
  const chips = (key, up, title) => {
    const row = el('div', 'srow'), box = el('div', 'chips'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', title); groups[key] = [];
    for (const s of SIGNALS) { const b = el('button', 'chip', LANG === 'ru' ? s.name : s.en); b.dataset.id = s.id; groups[key].push(b); box.append(b);
      b.addEventListener('click', () => { api.set({ [key]: s.id }); Sound.volume = prefs.volume; Sound.signal(s.id, up); }); }
    row.append(el('span', 'slabel', title), box); return row;
  };
  const build = () => {
    root.replaceChildren(); root.classList.add('sound'); root.append(el('h2', '', tr('sound')));
    const row = el('label', 'srow'); vol = el('input'); vol.type = 'range'; vol.min = 0; vol.max = 100; vol.step = 5; const out = el('output');
    vol.addEventListener('input', () => { out.value = vol.value + '%'; prefs.volume = Sound.volume = vol.value / 100; api.set({ volume: vol.value / 100 }); });
    vol.addEventListener('change', () => Sound.signal(prefs.signalFocus === 'none' ? 'bell' : prefs.signalFocus, false));
    row.append(el('span', 'slabel', tr('volume')), vol, out);
    const e = el('label', 'srow check'); eff = el('input'); eff.type = 'checkbox'; eff.addEventListener('change', () => { Sound.on = eff.checked; api.set({ sound: eff.checked }); }); e.append(eff, el('span', '', tr('effects')));
    root.append(row, chips('signalFocus', false, tr('endFocus')), chips('signalBreak', true, tr('endBreak')), e); root.out = out;
  };
  return (p) => { const first = !vol || p.lang !== prefs.lang; prefs = { ...p }; if (first) build(); vol.value = Math.round(p.volume * 100); root.out.value = vol.value + '%'; eff.checked = p.sound; Sound.on = p.sound; Sound.volume = p.volume;
    for (const k in groups) for (const b of groups[k]) b.setAttribute('aria-pressed', b.dataset.id === p[k]); };
}
