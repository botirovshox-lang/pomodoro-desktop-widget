// «Вода»: чаша наполняется за время фокуса. Поверхность — цепочка пружин, реагирует на курсор и перетаскивание.
THEME_IMPL.water = () => {
  const C = 125, R = 113, N = 58, h = new Float32Array(N), vel = new Float32Array(N), INK = '#14235c', SEA = '#2447c8';
  let drops = [], bub = [], tilt = 0, tv = 0, level = C + R;
  const ix = (x) => clamp(Math.round((x - (C - R)) / (2 * R) * (N - 1)), 0, N - 1);
  const poke = (x, f, w = 2) => { const c = ix(x); for (let i = -w * 2; i <= w * 2; i++) if (c + i >= 0 && c + i < N) vel[c + i] += f * Math.exp(-i * i / (w * w)); };
  const surf = (i, t, back) => { const x = i / (N - 1); return level + h[i] * (back ? -0.5 : 1) + (x - 0.5) * tilt * 60 + Math.sin(x * 7 + t * (back ? -1.1 : 1.5) + (back ? 2 : 0)) * 2 + Math.sin(x * 12.5 - t * 1.9) * 0.9; };
  const path = (g, t, back) => { g.beginPath(); g.moveTo(C - R, C + R + 2); for (let i = 0; i < N; i++) g.lineTo(C - R + i / (N - 1) * 2 * R, surf(i, t, back)); g.lineTo(C + R, C + R + 2); g.closePath(); };
  return {
    focusColor: '#ffffff', controls: { x: C, y: 178, gap: 33 }, digits: { x: C, y: 116, w: 170, h: 70 },
    hit: (x, y) => Math.hypot(x - C, y - C) < R,
    fps: () => 24,
    busy: () => drops.length > 0 || Math.abs(tv) > 0.02 || vel.some((a) => Math.abs(a) > 6),
    move(x, y, vx, vy) {
      const s = surf(ix(x), 0), d = Math.abs(y - s);
      if (d < 26) poke(x, clamp(vy * 9 + Math.abs(vx) * 2.2, -90, 90) * (1 - d / 26));
      if (y > s + 8 && Math.hypot(vx, vy) > 4 && bub.length < 26) bub.push({ x: x + (Math.random() - 0.5) * 10, y, r: 1.2 + Math.random() * 3, p: Math.random() * 6 });
    },
    tap(x, y) { if (y < surf(ix(x), 0)) drops.push({ x, y, v: 0 }); else { poke(x, -150, 3); for (let i = 0; i < 6; i++) bub.push({ x: x + (Math.random() - 0.5) * 22, y: y + Math.random() * 10, r: 1.5 + Math.random() * 3.5, p: i }); Sound.drop(); } },
    shake(dx, dy) { tv += clamp(dx, -30, 30) * 0.055; for (let i = 0; i < N; i += 5) vel[i] += clamp(dy, -20, 20) * (Math.random() - 0.3) * 1.6; },
    draw(g, v, t, dt, w) {
      level = C + R - 2 * R * lerp(0.07, 1.04, v.fill);
      const sub = Math.ceil(dt / 0.006) || 1, s = dt / sub;
      for (let q = 0; q < sub && dt; q++) {
        for (let i = 0; i < N; i++) { const l = h[Math.max(0, i - 1)], r = h[Math.min(N - 1, i + 1)]; vel[i] += ((l + r - 2 * h[i]) * 900 - h[i] * 22 - vel[i] * 1.7) * s; }
        for (let i = 0; i < N; i++) h[i] = clamp(h[i] + vel[i] * s, -34, 34);
      }
      tv += (-tilt * 42 - tv * 2.1) * dt; tilt = clamp(tilt + tv * dt, -0.9, 0.9);
      g.save(); g.beginPath(); g.arc(C, C, R, 0, TAU); g.fillStyle = '#eef3f6'; g.fill(); g.clip();
      const face = (color) => { g.fillStyle = g.strokeStyle = color; drawTime(g, v, C, 116, 62, '600 $px Onest', 0.6, 0.42);
        drawLabel(g, v.label, C, 170, '500 14px Onest', 1 - v.hover); drawRounds(g, v, C, 190, 2.2, 10, 1 - v.hover); drawControls(g, v, w); };
      face(INK);
      path(g, t, true); g.fillStyle = 'rgba(36,71,200,.24)'; g.fill();
      path(g, t); g.fillStyle = SEA; g.fill();
      g.save(); path(g, t); g.clip();
      bub = bub.filter((b) => { b.y -= (26 + b.r * 9) * dt; b.x += Math.sin(t * 5 + b.p) * 0.3; return b.y > surf(ix(b.x), t) + 1; });
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; for (const b of bub) { g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.stroke(); }
      face('#ffffff'); g.restore();
      drops = drops.filter((d) => { d.v += 900 * dt; d.y += d.v * dt; if (d.y >= surf(ix(d.x), t)) { poke(d.x, 170, 2); Sound.drop(); return false; } return true; });
      g.fillStyle = SEA; for (const d of drops) { const l = clamp(d.v / 90, 1, 3.4); g.beginPath(); g.ellipse(d.x, d.y, 4.6 / Math.sqrt(l), 4.6 * Math.sqrt(l), 0, 0, TAU); g.fill(); }
      g.restore();
    },
  };
};
