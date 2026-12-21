// «Пупырка»: 25 силиконовых пузырьков = 25 минут. Прошедшие продавлены, остальные можно щёлкать.
THEME_IMPL.bubbles = () => {
  const N = 25, X = 118, GX = 42, GY = 100, P = 38, INK = '#3d2c00';
  const z = new Float32Array(N).fill(1), zv = new Float32Array(N), user = new Map();
  const pos = (i) => [GX + (i % 5) * P, GY + Math.floor(i / 5) * P];
  const at = (x, y) => { for (let i = 0; i < N; i++) { const [a, b] = pos(i); if (Math.hypot(x - a, y - b) < 18) return i; } return -1; };
  let base = 0, now = 0, resting = false, m = [-99, -99], first = true;
  return {
    focusColor: INK, controls: { x: X, y: 289, gap: 34 }, digits: { x: X, y: 52, w: 160, h: 48 },
    hit(x, y) { const cx = clamp(x, 50, 186), cy = clamp(y, 50, 276); return Math.hypot(x - cx, y - cy) < 40; },
    fps: (v) => (v.running ? 12 : 4),
    busy: () => zv.some((a) => Math.abs(a) > 0.3),
    move(x, y) { m = [x, y]; },
    tap(x, y) { const i = at(x, y); if (i < 0) return;
      const pressed = user.has(i) ? user.get(i).down : i < base; user.set(i, { down: !pressed, till: resting ? Infinity : now + 1.4 }); zv[i] += pressed ? 9 : -14; Sound.pop(1 - i / N); },
    shake(dx, dy) { for (let i = 0; i < N; i++) zv[i] += (Math.random() - 0.5) * Math.min(8, Math.abs(dx) + Math.abs(dy)) * 0.7; },
    draw(g, v, t, dt, w) {
      now = t; if (!w.over) m = [-99, -99];
      if (resting !== !v.focus) { resting = !v.focus; user.clear(); }
      base = Math.floor(v.fill * N + 1e-6);
      for (const [i, u] of user) if (u.till < t) user.delete(i);
      g.fillStyle = '#ffcb45'; g.beginPath(); g.roundRect(10, 10, 216, 306, 40); g.fill();
      g.strokeStyle = 'rgba(150,96,0,.16)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(15.5, 15.5, 205, 295, 35); g.stroke();
      const sub = Math.ceil(dt / 0.01) || 1;
      for (let i = 0; i < N; i++) {
        const [x, y] = pos(i), down = user.has(i) ? user.get(i).down : i < base, near = Math.exp(-((m[0] - x) ** 2 + (m[1] - y) ** 2) / 700);
        const goal = down ? -1 + near * 0.12 : 1 - near * 0.55;
        if (!dt || first) z[i] = goal; else for (let q = 0; q < sub; q++) { zv[i] += ((goal - z[i]) * 420 - zv[i] * 15) * dt / sub; z[i] = clamp(z[i] + zv[i] * dt / sub, -1.5, 1.6); }
        const up = clamp((z[i] + 1) / 2, 0, 1.25), r = 15.5;
        g.fillStyle = '#efb127'; g.beginPath(); g.arc(x, y, r + 1.3, 0, TAU); g.fill();
        let q = g.createLinearGradient(x, y - r, x, y + r); q.addColorStop(0, '#c98a0c'); q.addColorStop(0.55, '#e6a51f'); q.addColorStop(1, '#f8c84f');
        g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
        if (up > 0.02) {
          // Текущий пузырёк чуть дышит: видно, какая минута идёт
          const live = v.running && dt && i === (v.focus ? base : base - 1) ? Math.sin(t * 2.2) * 0.05 : 0, rr = r * (0.5 + 0.5 * Math.min(1.12, up) + live);
          g.globalAlpha = clamp(up * 1.7); g.fillStyle = 'rgba(140,86,0,.28)'; g.beginPath(); g.arc(x, y + 2.6 * up, rr, 0, TAU); g.fill();
          q = g.createRadialGradient(x - 4, y - 5, 1, x, y, rr); q.addColorStop(0, '#ffeaa8'); q.addColorStop(0.45, '#ffd45e'); q.addColorStop(1, '#f7bb2c');
          g.fillStyle = q; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); g.globalAlpha = 1;
        }
      }
      first = false;
      g.fillStyle = g.strokeStyle = INK; drawTime(g, v, X, 52, 44, '800 $px Nunito', 0.6, 0.46);
      drawLabel(g, v.label, 111 - v.label.length * 4.7, 289, '700 15px Nunito', 1 - v.hover); drawRounds(g, v, 150, 290, 3.2, 13, 1 - v.hover); drawControls(g, v, w, 1.05);
    },
  };
};
