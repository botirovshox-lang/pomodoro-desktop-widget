// «Дыхание»: лепестки раскрываются на вдохе (4 с) и складываются на выдохе (6 с).
THEME_IMPL.breath = () => {
  const C = 130, R = 122, IN = 4, OUT = 6, N = 8;
  let lean = [0, 0], goal = [0, 0], rings = [], mix = null;
  const inhale = (t) => { const c = t % (IN + OUT); return c < IN ? (1 - Math.cos(Math.PI * c / IN)) / 2 : (1 + Math.cos(Math.PI * (c - IN) / OUT)) / 2; };
  return {
    focusColor: '#d7f0e0', controls: { x: C, y: 212, gap: 32 }, digits: { x: C, y: 126, w: 140, h: 60 },
    hit: (x, y) => Math.hypot(x - C, y - C) < R,
    fps: () => 24,
    busy: () => rings.length > 0,
    move(x, y) { goal = [(x - C) * 0.14, (y - C) * 0.14]; },
    tap(x, y) { rings.push({ x, y, t: 0 }); Sound.tone(392, 390, 0.9, 0.06); },
    shake(dx, dy) { goal = [clamp(-dx * 1.6, -24, 24), clamp(-dy * 1.6, -24, 24)]; lean = [...goal]; },
    draw(g, v, t, dt, w) {
      if (!w.over) goal = [0, 0];
      const e = 1 - Math.exp(-dt * 3); lean = lean.map((a, i) => lerp(a, goal[i], e));
      mix = mix === null || !dt ? +!v.focus : lerp(mix, +!v.focus, 1 - Math.exp(-dt * 1.5));
      const rgb = [126, 214, 172].map((c, i) => Math.round(lerp(c, [246, 184, 140][i], mix))).join();
      g.fillStyle = '#0f2925'; g.beginPath(); g.arc(C, C, R, 0, TAU); g.fill();
      g.save(); g.clip();
      const b = dt ? inhale(t) : 0.6, d = lerp(15, 39, b), r = lerp(44, 56, b), rot = t * 0.045 + b * 0.35;
      for (let i = 0; i < N; i++) {
        const a = rot + i / N * TAU, px = C + Math.cos(a) * d + lean[0] * (0.6 + 0.4 * Math.cos(a)), py = C - 4 + Math.sin(a) * d + lean[1] * (0.6 + 0.4 * Math.sin(a));
        g.beginPath(); g.arc(px, py, r, 0, TAU); g.fillStyle = `rgba(${rgb},.068)`; g.fill();
        g.strokeStyle = `rgba(${rgb},${lerp(0.22, 0.42, b)})`; g.lineWidth = 0.9; g.stroke();
      }
      rings = rings.filter((q) => (q.t += dt / 1.8) < 1 && dt);
      for (const q of rings) { g.strokeStyle = `rgba(${rgb},${0.6 * (1 - q.t)})`; g.lineWidth = 1.4; g.beginPath(); g.arc(q.x, q.y, 8 + 130 * (1 - (1 - q.t) ** 3), 0, TAU); g.stroke(); }
      g.restore();
      g.lineWidth = 2.4; g.lineCap = 'round'; g.strokeStyle = `rgba(${rgb},.14)`; g.beginPath(); g.arc(C, C, R - 8, 0, TAU); g.stroke();
      if (v.fill > 0.001) { g.strokeStyle = `rgb(${rgb})`; g.beginPath(); g.arc(C, C, R - 8, -Math.PI / 2, -Math.PI / 2 + v.fill * TAU); g.stroke(); }
      g.fillStyle = '#f1fbf5'; drawTime(g, v, C, 126, 50, '350 $px Jost', 0.56, 0.5);
      const cue = !v.focus && v.running && dt ? (t % (IN + OUT) < IN ? tr('inhale') : tr('exhale')) : v.label;
      g.fillStyle = `rgb(${rgb})`; drawLabel(g, cue, C, 207, '400 15px Jost', 1 - v.hover); drawRounds(g, v, C, 226, 2, 9, 1 - v.hover);
      g.fillStyle = g.strokeStyle = '#e4f6ec'; drawControls(g, v, w);
    },
  };
};
