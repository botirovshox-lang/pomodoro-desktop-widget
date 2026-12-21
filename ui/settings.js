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

// Поля для своего числа минут. set(patch) получает { minutes: { focus: 40 } }
function minutesPanel(root, api) {
  const inputs = {}; let lang, note;
  const build = () => {
    root.replaceChildren(); root.classList.add('minutes'); const h = document.createElement('h2'), row = document.createElement('div'); h.textContent = tr('timing'); row.className = 'srow';
    for (const [key, label] of [['focus', 'mFocus'], ['short', 'mShort'], ['long', 'mLong']]) {
      const l = document.createElement('label'), i = document.createElement('input'); i.type = 'number'; i.min = 1; i.max = 180; i.step = 1; i.dataset.min = key; inputs[key] = i;
      i.addEventListener('change', () => { const n = Math.round(i.valueAsNumber); if (Number.isFinite(n)) api.set({ minutes: { [key]: Math.min(180, Math.max(1, n)) } }); else i.value = i.dataset.saved; });
      i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { i.blur(); i.select(); } });
      l.append(tr(label), i); row.append(l);
    }
    note = document.createElement('p'); note.className = 'mnote'; note.setAttribute('role', 'status'); root.append(h, row, note);
  };
  const show = (p) => {
    if (lang !== p.lang) { lang = p.lang; build(); }
    for (const k in inputs) { inputs[k].dataset.saved = p.minutes[k]; if (document.activeElement !== inputs[k] || inputs[k].valueAsNumber > 180 || inputs[k].valueAsNumber < 1) inputs[k].value = p.minutes[k]; }
    note.textContent = tr(p.total !== p.minutes[p.phase] * 60000 ? 'later' : 'range');
  };
  return { show, edit: (k) => { inputs[k]?.focus(); inputs[k]?.select(); } };
}
