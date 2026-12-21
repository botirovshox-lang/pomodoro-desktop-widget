// Движок виджета: кадры, мышь, кнопки. Темы рисуют себя сами и регистрируются в THEME_IMPL.
const THEME_IMPL = {};
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const BUTTONS = [['reset', 'bReset'], ['toggle', 'bToggle'], ['skip', 'bSkip'], ['design', 'bDesign'], ['menu', 'bMenu']];

// Без этого первые кадры рисуются запасным шрифтом
const fontsReady = () => Promise.race([new Promise((r) => setTimeout(r, 3000)),
  Promise.all(['350 20px Jost', '400 20px Martian', '600 20px Onest', '800 20px Nunito', '500 20px Shantell'].map((f) => document.fonts.load(f, '0фокус')))]);

class Widget {
  // o: { theme, scale, getState, act(name), hit(bool), drag, controls }
  constructor(root, o) {
    Object.assign(this, o);
    this.meta = THEMES.find((t) => t.id === o.theme);
    this.impl = THEME_IMPL[o.theme]();
    this.root = root; root.replaceChildren(); root.classList.add('widget');
    this.canvas = document.createElement('canvas'); root.append(this.canvas);
    this.g = this.canvas.getContext('2d');
    this.hover = 0; this.over = false; this.fill = null; this.t = 0; this.last = 0;
    this.mouse = { x: -999, y: -999, vx: 0, vy: 0, inside: false };
    if (this.controls !== false) this.makeButtons();
    this.resize(this.scale || 1);
    this.impl.init?.(this);
    this.listen();
    this.loop = (now) => { if (this.dead) return; this.frame(now); this.schedule(); };
    this.schedule();
  }
  // Пока виджет не трогают, между кадрами спим: каждая тема сама знает, сколько кадров ей нужно
  schedule() {
    if (!this.rate || this.rate >= 60) this.raf = requestAnimationFrame(this.loop);
    else this.nap = setTimeout(() => { this.nap = 0; this.raf = requestAnimationFrame(this.loop); }, 1000 / this.rate - 8);
  }
  kick() { this.rate = 60; if (this.nap) { clearTimeout(this.nap); this.nap = 0; this.schedule(); } }
  resize(scale) {
    this.scale = scale; this.dpr = devicePixelRatio;
    const { w, h } = this.meta;
    this.canvas.width = Math.round(w * scale * this.dpr); this.canvas.height = Math.round(h * scale * this.dpr);
    for (const el of [this.canvas, this.root]) { el.style.width = w * scale + 'px'; el.style.height = h * scale + 'px'; }
    for (const [i, b] of (this.buttons || []).entries()) {
      const p = this.buttonPos(i);
      b.style.left = p.x * scale + 'px'; b.style.top = p.y * scale + 'px';
      b.style.width = b.style.height = Math.min(32, this.impl.controls.gap) * scale + 'px';
    }
  }
  buttonPos(i) { const c = this.impl.controls; return { x: c.x + (i - (BUTTONS.length - 1) / 2) * c.gap, y: c.y }; }
  makeButtons() {
    this.root.style.setProperty('--focus', this.impl.focusColor);
    this.buttons = BUTTONS.map(([name, label]) => {
      const b = document.createElement('button');
      b.className = 'ctl'; b.dataset.act = name; b.title = tr(label); b.setAttribute('aria-label', tr(label));
      b.addEventListener('click', () => this.act(name));
      this.root.append(b); return b;
    });
  }
  listen() {
    const pos = (e) => { const r = this.canvas.getBoundingClientRect(); return [(e.clientX - r.left) / this.scale, (e.clientY - r.top) / this.scale]; };
    let down = null;
    this.onMove = (e) => {
      const [x, y] = pos(e), m = this.mouse, inside = this.impl.hit(x, y);
      if (down) {
        if (!down.moved && Math.hypot(e.screenX - down.sx, e.screenY - down.sy) > 4 && this.drag) { down.moved = true; this.drag('start'); }
        if (down.moved) {
          this.drag('move'); this.impl.shake?.(e.screenX - down.px, e.screenY - down.py);
          down.px = e.screenX; down.py = e.screenY; this.kick(); return;
        }
      }
      if (inside !== m.inside) { m.inside = inside; this.hit?.(inside); }
      this.over = inside; if (inside) this.kick();
      const jumped = m.x < -900;
      m.vx = jumped ? 0 : x - m.x; m.vy = jumped ? 0 : y - m.y; m.x = x; m.y = y;
      if (inside && !REDUCED.matches) this.impl.move?.(x, y, m.vx, m.vy);
    };
    this.onLeave = () => { this.over = false; this.mouse.x = this.mouse.y = -999; if (this.mouse.inside) { this.mouse.inside = false; this.hit?.(false); } };
    this.root.addEventListener('pointermove', this.onMove);
    this.root.addEventListener('pointerleave', this.onLeave);
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button || !this.impl.hit(...pos(e))) return;
      down = { sx: e.screenX, sy: e.screenY, px: e.screenX, py: e.screenY, moved: false };
      this.canvas.setPointerCapture(e.pointerId);
    });
    const up = (e) => {
      if (!down) return; const d = down; down = null;
      if (d.moved) return this.drag('end');
      if (e.type === 'pointercancel') return;
      this.kick();
      const [x, y] = pos(e), a = this.impl.digits;
      if (this.controls !== false && Math.abs(x - a.x) < a.w / 2 && Math.abs(y - a.y) < a.h / 2) this.act('toggle');
      else this.impl.tap?.(x, y);
    };
    this.canvas.addEventListener('pointerup', up);
    this.canvas.addEventListener('pointercancel', up);
  }
  view(dt) {
    const s = this.getState(), left = s.running ? Math.max(0, s.endsAt - Date.now()) : s.left;
    const p = clamp(1 - left / s.total), focus = s.phase === 'focus';
    const target = focus ? p : 1 - p;
    this.fill = this.fill === null ? target : lerp(this.fill, target, REDUCED.matches ? 1 : 1 - Math.exp(-dt * 3.5));
    const sec = Math.ceil(left / 1000), idle = !s.running && left === s.total;
    const keys = this.buttons?.some((b) => b.matches(':focus-visible'));
    this.hover = lerp(this.hover, (this.over || keys) && this.controls !== false ? 1 : 0, 1 - Math.exp(-dt * 14));
    if (this.hover < 0.004) this.hover = 0;
    return { ...s, p, focus, idle, fill: this.fill, target, hover: this.hover,
      mm: String(Math.floor(sec / 60)).padStart(2, '0'), ss: String(sec % 60).padStart(2, '0'),
      label: tr(!s.running && !idle ? 'paused' : s.phase) };
  }
  frame(now) {
    if (now - this.last < 14) return;
    const dt = Math.min(0.1, (now - this.last) / 1000 || 0.016); this.last = now; this.t += dt;
    if (devicePixelRatio !== this.dpr) { this.resize(this.scale); this.impl.init?.(this); }
    const g = this.g, k = this.dpr * this.scale;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.canvas.width, this.canvas.height); g.setTransform(k, 0, 0, k, 0, 0);
    const v = this.view(dt), settling = Math.abs(v.fill - v.target) > 0.004;
    this.impl.draw(g, v, this.t, REDUCED.matches ? 0 : dt, this);
    this.rate = this.over || this.hover > 0 || this.impl.busy?.() ? 60 : settling ? 30 : REDUCED.matches ? 4 : this.impl.fps(v);
  }
  destroy() { this.dead = true; clearTimeout(this.nap); cancelAnimationFrame(this.raf); }
}

// Цифры стоят в одинаковых ячейках, поэтому строка не дрожит при смене секунд
function drawTime(g, v, x, y, size, font, adv, colon = 0.5) {
  g.font = font.replace('$', size); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const a = size * adv, c = a * colon, x0 = x - (4 * a + c) / 2, by = y + size * 0.355;
  [...v.mm].forEach((ch, i) => g.fillText(ch, x0 + a * (i + 0.5), by));
  g.fillText(':', x0 + 2 * a + c / 2, by - size * 0.045);
  [...v.ss].forEach((ch, i) => g.fillText(ch, x0 + 2 * a + c + a * (i + 0.5), by));
}
function drawLabel(g, text, x, y, font, alpha) {
  if (alpha <= 0.01) return;
  g.save(); g.globalAlpha *= alpha; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y); g.restore();
}
// Точки завершённых фокусов
function drawRounds(g, v, x, y, r, gap, alpha) {
  if (alpha <= 0.01) return;
  g.save();
  for (let i = 0; i < 4; i++) { g.globalAlpha = alpha * (i < v.done ? 1 : 0.28); g.beginPath(); g.arc(x + (i - 1.5) * gap, y, r, 0, TAU); g.fill(); }
  g.restore();
}
function drawIcon(g, name, x, y, s, running) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 1.7 / s * (s / 1);
  g.beginPath();
  if (name === 'toggle') {
    if (running) { g.roundRect(-5, -6, 3.6, 12, 1.2); g.roundRect(1.4, -6, 3.6, 12, 1.2); g.fill(); }
    else { g.moveTo(-4, -6); g.lineTo(6, 0); g.lineTo(-4, 6); g.closePath(); g.fill(); g.stroke(); }
  } else if (name === 'reset') {
    g.arc(0, 0, 5.4, -2.2, 2.6); g.stroke(); g.beginPath(); g.moveTo(-6.6, -5.6); g.lineTo(-3.2, -4.4); g.lineTo(-4.3, -1); g.stroke();
  } else if (name === 'skip') {
    g.moveTo(-5, -5); g.lineTo(2.4, 0); g.lineTo(-5, 5); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(5.4, -5); g.lineTo(5.4, 5); g.stroke();
  } else if (name === 'design') { // четыре фигуры: сменить дизайн
    g.arc(-3.6, -3.6, 2.7, 0, TAU); g.roundRect(1, -6.2, 5.2, 5.2, 1.2); g.roundRect(-6.2, 1, 5.2, 5.2, 1.2); g.moveTo(6.3, 3.6); g.arc(3.6, 3.6, 2.7, 0, TAU); g.fill();
  } else { for (const dx of [-5, 0, 5]) { g.moveTo(dx + 1.5, 0); g.arc(dx, 0, 1.5, 0, TAU); } g.fill(); }
  g.restore();
}
function drawControls(g, v, w, s = 1) {
  if (v.hover <= 0.01) return;
  g.save();
  BUTTONS.forEach(([name], i) => {
    const p = w.buttonPos(i), near = Math.hypot(w.mouse.x - p.x, w.mouse.y - p.y) < w.impl.controls.gap / 2;
    g.globalAlpha = v.hover * (near ? 1 : 0.62);
    drawIcon(g, name, p.x, p.y, s * (near ? 1.12 : 1), v.running);
  });
  g.restore();
}
