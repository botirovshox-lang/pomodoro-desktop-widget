// «Карандаш»: рисованный помидор, который за время фокуса заштриховывается красным карандашом.
THEME_IMPL.pencil = () => {
  const INK = '#33343a', RED = '#d8412f', GREEN = '#4f8a4a';
  const CX = 130, CY = 106, HATCH = 44, STROKE_FONT = {
    0: [[[.5,0],[.14,.24],[.04,.8],[.18,1.38],[.5,1.58],[.84,1.36],[.96,.8],[.82,.22],[.42,.02]]],
    1: [[[.18,.38],[.55,.02]], [[.55,.02],[.57,.8],[.54,1.58]]],
    2: [[[.1,.38],[.3,.05],[.7,.04],[.9,.42],[.62,.92],[.05,1.55]], [[.05,1.55],[.5,1.51],[.98,1.55]]],
    3: [[[.12,.2],[.45,0],[.84,.2],[.76,.58],[.4,.74]], [[.4,.74],[.84,.9],[.94,1.25],[.6,1.57],[.2,1.5],[.05,1.3]]],
    4: [[[.62,.02],[.34,.55],[.04,1.06]], [[.04,1.06],[.5,1.04],[1,1.02]], [[.71,.6],[.71,1.1],[.68,1.6]]],
    5: [[[.88,.04],[.5,.03],[.2,.06]], [[.2,.06],[.16,.4],[.12,.7]], [[.12,.7],[.5,.56],[.9,.86],[.88,1.3],[.5,1.58],[.06,1.42]]],
    6: [[[.8,.04],[.4,.35],[.1,.9],[.15,1.4],[.5,1.6],[.88,1.36],[.85,.96],[.5,.78],[.15,1.05]]],
    7: [[[.05,.06],[.5,.05],[.95,.04]], [[.95,.04],[.6,.72],[.36,1.58]]],
    8: [[[.5,.74],[.15,.5],[.2,.12],[.5,0],[.82,.15],[.82,.5],[.5,.74],[.12,1.05],[.12,1.42],[.5,1.6],[.88,1.4],[.88,1.02],[.5,.74]]],
    9: [[[.88,.45],[.6,.8],[.2,.7],[.1,.35],[.4,.02],[.8,.1],[.9,.45],[.85,1],[.6,1.58]]],
    ':': [[[.5,.5],[.54,.55]], [[.5,1.12],[.54,1.17]]],
  };
  const spline = (pts) => {
    const out = [], P = (i) => pts[clamp(i, 0, pts.length - 1)];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4));
      for (let k = 0; k < n; k++) {
        const t = k / n, q = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
        out.push([q(0), q(1)]);
      }
    }
    out.push(pts.at(-1)); return out;
  };
  // Штрих карандаша: два прохода с разным дрожанием и нажимом
  const stroke = (g, pts, seed, { w = 2.4, wob = 1, part = 1, alpha = 0.85 } = {}) => {
    const base = g.globalAlpha;
    for (let pass = 0; pass < 2; pass++) {
      const r = rng(seed * 7919 + pass * 104729), line = spline(pts.map(([x, y]) => [x + (r() - 0.5) * 2 * wob, y + (r() - 0.5) * 2 * wob]));
      const n = Math.max(1, Math.floor((line.length - 1) * part)), ph = r() * 6;
      g.globalAlpha = base * alpha * (pass ? 0.45 : 1);
      for (let i = 0; i < n; i += 3) {
        g.lineWidth = w * (pass ? 0.6 : 0.86 + 0.24 * Math.sin(i * 0.35 + ph));
        g.beginPath(); g.moveTo(...line[i]); for (let j = i + 1; j <= Math.min(n, i + 3); j++) g.lineTo(...line[j]); g.stroke();
      }
    }
    g.globalAlpha = base;
  };
  let writes = false, layer, lg, hatch, hg, hatched = -1, stamp = '', grain, paper, squash = 0, sv = 0, trail = [], prev = {}, blink = 0;
  const body = (() => { const p = []; for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 + (i / 14) * TAU, dent = Math.exp(-(((i + 7) % 14 - 7) ** 2) / 1.6);
    p.push([Math.cos(a) * 74, Math.sin(a) * 62 + dent * 9]); } return p; })();
  const paperPath = (g) => { const r = rng(5), pts = [], c = [[14, 12], [246, 9], [249, 306], [11, 309]];
    c.forEach((a, i) => { const b = c[(i + 1) % 4]; for (let k = 0; k < 9; k++) pts.push([lerp(a[0], b[0], k / 9) + (r() - 0.5) * 1.8, lerp(a[1], b[1], k / 9) + (r() - 0.5) * 1.8]); });
    g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); };

  return {
    focusColor: INK, controls: { x: 130, y: 283, gap: 36 }, digits: { x: 130, y: 224, w: 170, h: 66 },
    hit: (x, y) => x > 12 && x < 248 && y > 10 && y < 308,
    fps: () => (writes ? 20 : 5),
    busy: () => trail.length > 0 || Math.abs(sv) > 0.02,
    init(w) {
      const W = w.canvas.width, H = w.canvas.height, k = w.dpr * w.scale;
      layer = new OffscreenCanvas(W, H); lg = layer.getContext('2d');
      hatch = new OffscreenCanvas(W, H); hg = hatch.getContext('2d'); hatched = -1; stamp = '';
      // Зерно бумаги: им выедаем штрихи, чтобы линия выглядела графитом
      grain = new OffscreenCanvas(W, H); const gg = grain.getContext('2d'), im = gg.createImageData(W, H), r = rng(42);
      for (let i = 3; i < im.data.length; i += 4) { const n = r(); im.data[i] = n > 0.7 ? 150 * n : 0; } gg.putImageData(im, 0, 0);
      paper = new OffscreenCanvas(W, H); const pg = paper.getContext('2d'); pg.scale(k, k);
      pg.save(); pg.shadowColor = 'rgba(20,22,30,.28)'; pg.shadowBlur = 9 * k; pg.shadowOffsetY = 3 * k; pg.fillStyle = '#fcfcfa'; paperPath(pg); pg.fill(); pg.restore();
      pg.save(); paperPath(pg); pg.clip(); pg.fillStyle = 'rgba(60,64,80,.05)'; for (let i = 0; i < 900; i++) pg.fillRect(r() * 260, r() * 320, 0.8 + r(), 0.8); pg.restore();
    },
    move(x, y) { trail.push({ x, y, t: 1 }); if (trail.length > 160) trail.shift(); if (Math.hypot(x - CX, y - CY) < 66) sv += 0.05; },
    tap(x, y) { if (Math.hypot(x - CX, y - CY) < 78) { sv += 3.2; Sound.tap(); } },
    shake(dx, dy) { sv += (Math.abs(dx) + Math.abs(dy)) * 0.012; trail = []; },
    draw(g, v, t, dt, w) {
      sv += (-squash * 190 - sv * 7) * dt; squash += sv * dt;
      for (const p of trail) p.t -= dt / 2.6; trail = trail.filter((p) => p.t > 0);
      // Линия «кипит»: 4 варианта рисунка, как в рисованной мультипликации
      const f = dt ? Math.floor(t * 5) % 4 : 0;
      g.drawImage(paper, 0, 0, w.meta.w, w.meta.h);
      this.sketch(v, t, dt, w, f);
      g.drawImage(layer, 0, 0, w.meta.w, w.meta.h);
      // Каракули от курсора, медленно стираются
      g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 1.7;
      for (let i = 1; i < trail.length; i++) { const a = trail[i - 1], b = trail[i]; if (Math.hypot(a.x - b.x, a.y - b.y) > 60) continue;
        g.globalAlpha = b.t * 0.42; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
      g.globalAlpha = 1;
    },
    // Законченные штрихи копятся в отдельном слое, чтобы не рисовать их заново каждый кадр
    hatching(count, k) {
      if (count === hatched) return;
      const from = count > hatched && hatched >= 0 ? hatched : 0;
      if (!from) { hg.setTransform(1, 0, 0, 1, 0, 0); hg.clearRect(0, 0, hatch.width, hatch.height); }
      hg.setTransform(k, 0, 0, k, 0, 0); hg.lineCap = 'round'; hg.strokeStyle = RED;
      for (let i = from; i < count; i++) this.hatchLine(hg, i, 1);
      hatched = count;
    },
    hatchLine(L, i, part) {
      const at = ([x, y]) => [CX + x, CY + 8 + y], cross = i >= HATCH, j = cross ? i - HATCH : i, r = rng(i + 77);
      L.save(); L.beginPath(); spline(body.map(at)).forEach((p, n) => L[n ? 'lineTo' : 'moveTo'](...p)); L.clip();
      if (!cross) { const u = lerp(-128, 128, (j + 0.5) / HATCH) + (r() - 0.5) * 2; stroke(L, [at([u + 62, -66]), at([u + (r() - 0.5) * 5, 0]), at([u - 62, 66])], i + 300, { w: 2.5, wob: 1.2, part, alpha: 0.72 }); }
      else { const u = lerp(-4, 84, (j + 0.5) / (HATCH / 2)); stroke(L, [at([u - 40, 74]), at([u + 14, 26]), at([u + 46, -30])], i + 300, { w: 2, wob: 1.4, part, alpha: 0.5 }); }
      L.restore();
    },
    // Рисунок обновляется, только когда что-то в нём изменилось
    sketch(v, t, dt, w, f) {
      const L = lg, writing = [0, 1, 3, 4].some((i) => t - (prev['d' + i + 't'] ?? -9) < 0.45), amount = v.fill * HATCH * 1.5; writes = writing;
      const near = v.hover > 0 ? BUTTONS.findIndex((_, i) => { const p = w.buttonPos(i); return Math.hypot(w.mouse.x - p.x, w.mouse.y - p.y) < 17; }) : -1;
      const key = [f, v.mm, v.ss, v.label, v.done, v.running, v.hover.toFixed(2), near, squash.toFixed(3), Math.round(amount * 8), writing && t].join();
      if (key === stamp) return; stamp = key;
      L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1; L.clearRect(0, 0, layer.width, layer.height);
      const k = w.dpr * w.scale; L.setTransform(k, 0, 0, k, 0, 0); L.lineCap = L.lineJoin = 'round';

      const breathe = dt ? Math.sin(t * 1.05) * 0.012 : 0, sx = 1 + squash * 0.5 + breathe, sy = 1 - squash * 0.5 - breathe;
      const at = ([x, y]) => [CX + x * sx, CY + 8 + 62 + (y - 62) * sy];
      const outline = body.map(at);
      // Штриховка = прошедшее время; последний штрих дорисовывается на глазах
      const whole = Math.floor(amount + 1e-6), px = CX, py = CY + 70; this.hatching(whole, k);
      L.save(); L.translate(px, py); L.scale(sx, sy); L.translate(-px, -py); L.drawImage(hatch, 0, 0, w.meta.w, w.meta.h);
      L.strokeStyle = RED; if (amount - whole > 0.02) this.hatchLine(L, whole, amount - whole); L.restore();
      L.strokeStyle = INK; stroke(L, outline, 11 + f, { w: 2.6, wob: 1.1 });
      // Хвостик
      L.strokeStyle = GREEN; const top = at([0, -52]);
      [[-34, 8], [-20, -8], [18, -9], [35, 7], [4, 20]].forEach(([dx, dy], i) => {
        const tip = [top[0] + dx, top[1] + dy];
        stroke(L, [top, [top[0] + dx * 0.5 - 2, top[1] + dy * 0.6 - 5], tip], 31 + i * 5 + f, { w: 3, wob: 0.8 });
        stroke(L, [tip, [top[0] + dx * 0.5 + 2, top[1] + dy * 0.6 + 4], [top[0], top[1] + 3]], 61 + i * 5 + f, { w: 2, wob: 0.8 });
      });
      stroke(L, [top, [top[0] + 2, top[1] - 11], [top[0] + 9, top[1] - 19]], 90 + f, { w: 3.6, wob: 0.6 });
      // Цифры: сменившаяся цифра прописывается заново
      L.strokeStyle = INK; const S = 33, adv = 38, x0 = CX - (4 * adv + 18) / 2 + 3;
      [...v.mm, ':', ...v.ss].forEach((ch, i) => {
        const x = x0 + (i < 2 ? i * adv : i === 2 ? 2 * adv - 10 : (i - 1) * adv + 18), key = 'd' + i;
        if (prev[key] !== ch) { prev[key] = ch; prev[key + 't'] = t; }
        let part = dt ? clamp((t - prev[key + 't']) / 0.4) * STROKE_FONT[ch].length : 9;
        STROKE_FONT[ch].forEach((s, n) => { const q = clamp(part - n); if (q > 0) stroke(L, s.map(([a, b]) => [x + a * S * 0.82, 198 + b * S]), 200 + i * 20 + n + f * 3 + ch.charCodeAt(0), { w: ch === ':' ? 5 : 4, wob: 0.7, part: q, alpha: 0.92 }); });
      });
      // Кружочки завершённых фокусов
      const idleA = 1 - v.hover;
      if (idleA > 0.01) {
        L.globalAlpha = idleA; L.fillStyle = INK; drawLabel(L, v.label, 125 - v.label.length * 5, 283, '500 17px Shantell', idleA * 0.9);
        for (let i = 0; i < 4; i++) { const x = 146 + i * 17, y = 284, ring = []; for (let a = 0; a <= 6; a++) ring.push([x + Math.cos(a / 6 * TAU) * 5, y + Math.sin(a / 6 * TAU) * 5]);
          L.strokeStyle = i < v.done ? RED : INK; stroke(L, ring, 400 + i + f, { w: 1.5, wob: 0.6, alpha: i < v.done ? 0.9 : 0.45 });
          if (i < v.done) stroke(L, [[x - 3, y + 3], [x + 3, y - 3], [x - 1, y + 4], [x + 4, y]], 420 + i, { w: 2, wob: 0.5 }); }
        L.globalAlpha = 1;
      }
      if (v.hover > 0.01) { L.strokeStyle = L.fillStyle = INK; const icons = {
        reset: [[[-3, -6.5], [4, -6], [7.5, 0], [4, 6], [-3, 6.5], [-7.5, 1]], [[1.5, -11], [-3.5, -6.5], [1, -2]]],
        toggle: v.running ? [[[-4, -7], [-4, 7]], [[4, -7], [4, 7]]] : [[[-5, -8], [-5, 8]], [[-5, 8], [8, 0]], [[8, 0], [-5, -8]]],
        skip: [[[-6, -6], [-6, 6]], [[-6, 6], [3, 0]], [[3, 0], [-6, -6]], [[7, -6], [7, 6]]],
        design: [[[-7, -4], [-4, -7], [-1, -4], [-4, -1], [-7, -4]], [[2, -7], [7, -7], [7, -2], [2, -2], [2, -7]], [[-7, 2], [-2, 2], [-2, 7], [-7, 7], [-7, 2]], [[1, 7], [4.5, 1], [8, 7], [1, 7]]],
        menu: [[[-7, 0], [-6, 1]], [[0, 0], [1, 1]], [[7, 0], [8, 1]]] };
        BUTTONS.forEach(([n], i) => { const p = w.buttonPos(i);
          L.globalAlpha = v.hover; L.strokeStyle = near === i ? RED : INK;
          icons[n].forEach((s, j) => stroke(L, s.map(([a, b]) => [p.x + a, p.y + b]), 500 + i * 9 + j + f, { w: n === 'menu' ? 4 : n === 'design' ? 1.8 : 2.4, wob: 0.6 })); });
        L.globalAlpha = 1; }
      L.globalAlpha = 1; L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'destination-out'; L.drawImage(grain, 0, 0);
    },
  };
};
