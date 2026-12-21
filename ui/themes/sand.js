// «Песок»: зёрна размером с пиксель экрана. В полёте это частицы с гравитацией,
// после падения — клетки, которые осыпаются по откосу. Слои цветные, в перерыве песок вытекает.
THEME_IMPL.sand = () => {
  const X0 = 20, Y0 = 14, BW = 140, BH = 316, TOP = 142, BG = '#1f1d1b', noise = rng(9), G = 620;
  const BANDS = [[236, 200, 132], [222, 150, 78], [196, 98, 62], [238, 226, 202], [138, 160, 146]];
  let K = 0, GW, GH, inside, grid, awake, cap, count, img, px, buf, bg, glass, fly = [], ready = false, emit = 0, busy = 0;
  const wake = (y) => { awake[y] = awake[y + 1] = 1; if (y) awake[y - 1] = 1; };
  const at = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && inside[y * GW + x];
  // Стенки помечены единицей (прозрачный пиксель), поэтому «пусто» — это просто ноль
  const free = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && grid[y * GW + x] === 0;
  // Цвет слоя с мягкой границей, у каждого зерна своя яркость, изредка блик слюды
  const color = (i) => {
    const u = clamp(i / cap, 0, 0.9999) * BANDS.length + (noise() + noise() - 1) * 0.09, c = BANDS[clamp(Math.floor(u), 0, 4)];
    const n = noise(), l = n > 0.985 ? 1.3 : n < 0.05 ? 0.66 : 0.84 + noise() * 0.26;
    return (255 << 24 | Math.min(255, c[2] * l) << 16 | Math.min(255, c[1] * l) << 8 | Math.min(255, c[0] * l)) >>> 0;
  };
  const build = (k) => {
    K = clamp(k, 1, 2); GW = Math.round(BW * K); GH = Math.round(BH * K); const R = GW / 2;
    inside = new Uint8Array(GW * GH); grid = new Uint32Array(GW * GH).fill(1); awake = new Uint8Array(GH + 2).fill(1); cap = 0; count = 0; fly = []; ready = false;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const cy = clamp(y + 0.5, R, GH - R);
      if (Math.hypot(x + 0.5 - R, y + 0.5 - cy) < R - 5 * K) { inside[y * GW + x] = 1; grid[y * GW + x] = 0; if (y >= (TOP + 12) * K) cap++; }
    }
    img = new ImageData(GW, GH); px = new Uint32Array(img.data.buffer); buf = new OffscreenCanvas(GW, GH); bg = buf.getContext('2d');
  };
  const surface = (x) => { let y = Math.floor(TOP * K * 0.98); while (y < GH && (grid[y * GW + x] === 0 || (y < GH / 2 && !inside[y * GW + x]))) y++; return y; };
  // Большие скачки (смена дизайна, пропуск этапа): уровень плавно поднимается или опускается целиком
  const heights = () => { const h = new Int16Array(GW); for (let x = 0; x < GW; x++) h[x] = surface(x); return h; };
  const raise = (n) => { const h = heights(); while (n-- > 0) { let best = -1, by = -1e9;
      for (let q = 0; q < 5; q++) { const x = Math.floor(noise() * GW), w = h[x] + Math.sin(x / GW * 8 + count / cap * 5) * 7 * K; if (w > by && free(x, h[x] - 1)) { by = w; best = x; } }
      if (best < 0) continue; h[best]--; grid[h[best] * GW + best] = color(count); count++; } awake.fill(1); };
  const lower = (n) => { const h = heights(); while (n-- > 0 && count > 0) { let best = -1, by = GH;
      for (let q = 0; q < 5; q++) { const x = Math.floor(noise() * GW); if (h[x] < by && at(x, h[x]) && grid[h[x] * GW + x]) { by = h[x]; best = x; } }
      if (best < 0) continue; grid[by * GW + best] = 0; h[best]++; count--; } awake.fill(1); };
  const slide = () => {
    let moved = 0;
    for (let y = GH - 2; y >= 0; y--) { if (!awake[y]) continue; awake[y] = 0;
      const ltr = noise() < 0.5, row = y * GW; let any = 0, again = 0;
      for (let n = 1; n < GW - 1; n++) { const i = row + (ltr ? n : GW - 1 - n), c = grid[i]; if (c < 2) continue;
        const d = i + GW; let to = 0;
        if (grid[d] === 0) to = d;
        else { const L = grid[i - 1] === 0, R = grid[i + 1] === 0; if (!L && !R) continue; // зажато с боков
          const s = !L ? 1 : !R ? -1 : noise() < 0.5 ? -1 : 1;
          if (grid[d + s] === 0) to = d + s; else if (L && R && grid[d - s] === 0) to = d - s;
          // Пологий откос: зерно иногда скатывается и на две клетки вбок
          else { const k = grid[i + 2 * s] === 0 && grid[d + 2 * s] === 0 ? 2 * s : L && R && grid[i - 2 * s] === 0 && grid[d - 2 * s] === 0 ? -2 * s : 0;
            if (!k) continue; again = 1; if (noise() > 0.35) continue; to = d + k; } }
        grid[to] = c; grid[i] = 0; any++; }
      if (any) { wake(y); moved += any; } else if (again) awake[y] = 1; }
    return moved;
  };
  const land = (p) => { let x = clamp(Math.floor(p.x), 0, GW - 1), y = clamp(Math.floor(p.y), 0, GH - 1);
    for (let q = 0; q < GH && !free(x, y); q++) { if (inside[y * GW + x] || y > GH / 2) { if (y > 0) y--; } else y++; if (!at(x, y)) x += x < GW / 2 ? 1 : -1; }
    if (free(x, y)) { grid[y * GW + x] = p.c; wake(y); } else count--; };
  const flight = (dt) => { let n = 0;
    for (const p of fly) { p.vy += G * K * dt; const len = Math.max(Math.abs(p.vx), Math.abs(p.vy)) * dt, steps = Math.max(1, Math.ceil(len)); let done = false;
      for (let s = 0; s < steps; s++) { const nx = p.x + p.vx * dt / steps, ny = p.y + p.vy * dt / steps, cx = Math.floor(nx), cy = Math.floor(ny);
        if (!at(cx, cy)) { if (cy > GH / 2) { done = true; break; } p.vx *= -0.35; if (cy < GH / 3) p.vy = Math.abs(p.vy) * 0.2; break; }
        if (grid[cy * GW + cx]) { done = true; break; } p.x = nx; p.y = ny; }
      if (done) land(p); else fly[n++] = p; }
    fly.length = n; };
  // Курсор подбрасывает зёрна: они отрываются от кучи и летят по-настоящему
  const push = (x, y, vx, vy, rad, prob) => { const cx = (x - X0) * K, cy = (y - Y0) * K, r = rad * K, sp = Math.hypot(vx, vy); if (sp < 0.4) return; const f = Math.min(1, 14 / sp) * 15 * K;
    for (let j = Math.floor(-r); j <= r; j++) for (let i = Math.floor(-r); i <= r; i++) { if (i * i + j * j > r * r || fly.length > 5000 || noise() > prob) continue;
      const ax = Math.floor(cx + i), ay = Math.floor(cy + j); if (!at(ax, ay) || !grid[ay * GW + ax]) continue;
      fly.push({ x: ax + 0.5, y: ay + 0.5, vx: vx * f * (0.4 + noise() * 0.8) + (noise() - 0.5) * 50 * K, vy: Math.min(vy, 2) * f * 0.6 - (30 + noise() * Math.min(150, sp * 22)) * K, c: grid[ay * GW + ax] });
      grid[ay * GW + ax] = 0; wake(ay); } };
  return {
    level: () => count / cap,
    focusColor: '#ecc884', controls: { x: 90, y: 122, gap: 26 }, digits: { x: 90, y: 86, w: 124, h: 46 },
    hit: (x, y) => Math.hypot(x - 90, y - clamp(y, Y0 + 70, Y0 + 246)) < 70,
    fps: (v) => (v.running ? 50 : 4),
    busy: () => busy > 0,
    init(w) { build(w.dpr * w.scale); },
    move(x, y, vx, vy) { push(x, y, vx, vy, 8, 0.16); },
    tap(x, y) { push(x, y, 0.5, -7, 17, 0.45); Sound.tap(); },
    shake(dx, dy) { for (let k = 0; k < 7; k++) push(30 + k * 20, 150 + noise() * 150, clamp(-dx, -14, 14), clamp(-dy, -14, 6), 9, 0.12); },
    draw(g, v, t, dt, w) {
      const target = Math.round(v.target * cap), gap = target - count, slow = cap * 0.03;
      if (!ready) { if (gap > 0) raise(gap); ready = true; }
      else if (Math.abs(gap) > slow || !dt) { const n = dt ? Math.ceil(Math.abs(gap) * Math.min(1, dt * 3.2)) + 20 : Math.abs(gap); gap > 0 ? raise(Math.min(n, gap)) : lower(Math.min(n, -gap)); busy = 8; }
      else if (gap > 0) { // Струйка: пока отстаём от времени, сыплем чуть быстрее
        emit = Math.min(12, emit + (gap * 1.2 + 14) * dt);
        while (emit >= 1 && count < target) { emit--; const m = GW / 2 + Math.sin(t * 0.17) * GW * 0.24;
          fly.push({ x: m + (noise() + noise() - 1) * 1.6 * K, y: (TOP - 8 - noise() * 4) * K, vx: (noise() - 0.5) * 9 * K, vy: 40 * K, c: color(count) }); count++; }
      } else if (gap < 0) { let n = Math.min(-gap, 6); const r = Math.ceil(2 * K);
        for (let y = GH - 1; y > GH - 12 * K && n; y--) for (let x = Math.floor(GW / 2) - r; x <= GW / 2 + r && n; x++) { const i = y * GW + x; if (grid[i] > 1) { grid[i] = 0; count--; n--; wake(y); } } }
      let moved = 0; if (dt) { flight(dt); const steps = clamp(Math.round(dt * 240), 1, 10); for (let s = 0; s < steps; s++) moved += slide(); }
      busy = moved > 40 || fly.length > 60 ? 8 : Math.max(0, busy - 1);

      g.fillStyle = BG; g.beginPath(); g.roundRect(X0, Y0, BW, BH, 70); g.fill();
      px.set(grid);
      for (const p of fly) { const x = Math.floor(p.x), y = Math.floor(p.y), i = y * GW + x; if (!at(x, y)) continue; px[i] = p.c; if (at(x, y - 1) && !grid[i - GW]) px[i - GW] = (p.c & 0xffffff | 0x90000000) >>> 0; }
      bg.putImageData(img, 0, 0);
      const crisp = Math.abs(K - w.dpr * w.scale) < 0.01; g.imageSmoothingEnabled = !crisp;
      if (crisp) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(buf, Math.round(X0 * K), Math.round(Y0 * K)); g.restore(); } else g.drawImage(buf, X0, Y0, BW, BH);
      g.imageSmoothingEnabled = true;
      // Стекло: края темнее, поэтому капсула выглядит объёмной
      glass = g.createLinearGradient(X0, 0, X0 + BW, 0); [[0, 0.5], [0.16, 0.12], [0.4, 0], [0.7, 0], [0.88, 0.16], [1, 0.55]].forEach(([p, a]) => glass.addColorStop(p, `rgba(20,14,8,${a})`));
      g.fillStyle = glass; g.beginPath(); g.roundRect(X0, Y0, BW, BH, 70); g.fill();
      g.strokeStyle = 'rgba(255,240,215,.13)'; g.lineWidth = 1; g.beginPath(); g.roundRect(X0 + 3.5, Y0 + 3.5, BW - 7, BH - 7, 66.5); g.stroke();
      g.fillStyle = '#f6ead2'; drawTime(g, v, 90, 86, 32, '400 $px Martian', 0.7, 0.62);
      g.fillStyle = '#c9b48d'; drawLabel(g, v.label, 90, 116, '400 11px Martian', 1 - v.hover); drawRounds(g, v, 90, 52, 2, 9, 1);
      g.fillStyle = g.strokeStyle = '#f6ead2'; drawControls(g, v, w, 0.9);
    },
  };
};
