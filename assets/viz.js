// Project figures. Each one is a function of time: make(fig) returns { still, draw(g, w, h, t, c) }, so pausing
// is just stopping t. Nothing runs off screen, and with reduced motion a figure waits on its `still` moment.
(() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
  const rand = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const text = (g, s, x, y, color, { size = 13, weight = 500, align = 'left' } = {}) => {
    g.font = `${weight} ${size}px Geist, system-ui, sans-serif`;
    g.textAlign = align; g.fillStyle = color; g.fillText(s, x, y);
  };
  const box = (g, x, y, w, h, r, fill, stroke) => {
    g.beginPath(); g.roundRect(x, y, w, h, r);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.stroke(); }
  };
  const path = (g, color, width, n, at) => {
    g.beginPath(); g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round';
    for (let i = 0; i <= n; i++) g.lineTo(...at(i / n));
    g.stroke(); g.lineWidth = 1;
  };
  // the pressed button of a figure's switch; choosing another one starts that view from the beginning
  const choice = (fig, change) => {
    const all = [...fig.querySelectorAll('.seg button')];
    all.forEach(b => b.addEventListener('click', () => {
      all.forEach(o => o.setAttribute('aria-pressed', o === b));
      fig.restart(); change?.();
    }));
    return () => all.find(b => b.getAttribute('aria-pressed') === 'true').value;
  };
  const make = {};

  // CAN FD gateway: a fixed 12 s timetable. Frames that pass the filter wait their turn for one of two buses.
  make.can = () => {
    const T = 12, IN = 2.2, OUT = 2, GAP = .46, r = rand(11), frames = [];
    for (let ch = 0; ch < 8; ch++) for (let a = r() * 1.6; a < T - .4; a += 1.3 + r() * 1.5) frames.push({ ch, at: a, to: r() < .22 ? -1 : r() < .5 ? 0 : 1 });
    frames.sort((a, b) => a.at - b.at);
    const free = [0, 0];
    // two passes over the loop, so the queues at the start already hold what the end left behind
    for (const lap of [0, T]) for (const f of frames) if (f.to >= 0) { f.go = Math.max(f.at + lap + .25, free[f.to]); free[f.to] = f.go + GAP; f.go -= lap; }
    return {
      still: 6.4,
      draw(g, w, h, t, c) {
        const top = 34, bot = h - 14, lane = i => mix(top + 10, bot - 10, i / 7), out = i => mix(top, bot, i ? .7 : .3);
        const gx = w * .43, gw = Math.max(74, w * .16), fw = clamp(w * .04, 14, 26), fh = 10;
        text(g, w < 440 ? '8 in' : '8 CAN FD channels', 0, 14, c.ink2);
        text(g, 'Gateway', gx + gw / 2, 14, c.ink, { align: 'center', weight: 600 });
        text(g, w < 440 ? '2 out' : '2 CAN FD buses', w, 14, c.ink2, { align: 'right' });
        g.strokeStyle = c.line;
        for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, lane(i)); g.lineTo(gx, lane(i)); g.stroke(); }
        for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(gx + gw, out(i)); g.lineTo(w, out(i)); g.stroke(); }
        box(g, gx, top, gw, bot - top, 6, c.paper, c.ink2);
        // each bus has six waiting places
        const slot = (o, n) => [gx + gw / 2 + (n % 2 ? -fw - 3 : 3), out(o) + ((n >> 1) - 1) * (fh + 5) - fh / 2];
        for (const o of [0, 1]) for (let n = 0; n < 6; n++) box(g, ...slot(o, n), fw, fh, 2, null, c.line);
        const now = t % T, wait = [0, 0], color = [c.accent, c.regen];
        for (const f of frames) for (const k of [-T, 0, T]) {
          const s = now - f.at - k;                                   // seconds since this frame reached the gateway
          if (s < -IN || s > T) continue;
          if (s < 0) { const x = mix(gx - fw, -fw, -s / IN); box(g, x, lane(f.ch) - fh / 2, fw, fh, 2, f.to < 0 ? c.paper : color[f.to], f.to < 0 ? c.ink2 : null); }
          else if (f.to < 0) { if (s < .5) { g.globalAlpha = 1 - s * 2; box(g, gx + 4, lane(f.ch) - fh / 2, fw, fh, 2, null, c.ink2); g.globalAlpha = 1; } }
          else {
            const d = now - f.go - k;
            if (d < 0) { const n = wait[f.to]++; if (n < 6) box(g, ...slot(f.to, n), fw, fh, 2, color[f.to]); }
            else if (d < OUT) box(g, mix(gx + gw, w, d / OUT), out(f.to) - fh / 2, fw, fh, 2, color[f.to]);
          }
        }
      },
    };
  };

  // Pacemaker: beat times worked out ahead for each rhythm. A beat that does not come by itself in time is paced.
  make.pace = fig => {
    const LOWER = 1, AV = .2, END = 120;                               // seconds: longest wait for a beat, and for the ventricle to follow
    const rhythm = kind => {
      const r = rand(7), beats = [];
      for (let t = .4, n = 0; t < END; n++) {
        const own = kind === 'slow' ? 1.35 + r() * .4 : .82 + r() * .08, wait = Math.min(own, LOWER);
        t += wait;
        const follows = !(kind === 'block' && n % 3 === 1);
        beats.push({ a: t, aPaced: own > LOWER, v: t + (follows ? .15 : AV), vPaced: !follows });
      }
      return beats;
    };
    const all = { steady: rhythm('steady'), slow: rhythm('slow'), block: rhythm('block') }, pick = choice(fig);
    const bump = (d, w) => Math.exp(-d * d / (2 * w * w));
    return {
      still: 7,
      draw(g, w, h, t, c) {
        const span = clamp(w / 130, 2.6, 5.2), now = 6 + t % (END - 12), from = now - span, x = s => (s - from) / span * w;
        const beats = all[pick()].filter(b => b.a > from - 1 && b.a < now + .5), last = beats.filter(b => b.a <= now).pop();
        const rows = [{ name: 'Atrium', y: h * .36, amp: h * .16, at: 'a', p: 'aPaced', f: d => bump(d, .035) },
          { name: 'Ventricle', y: h * .84, amp: h * .3, at: 'v', p: 'vPaced', f: d => bump(d, .014) - .28 * bump(d - .04, .014) - .14 * bump(d + .035, .012) + .22 * bump(d - .25, .05) }];
        for (const r of rows) {
          g.strokeStyle = c.line; g.beginPath(); g.moveTo(0, r.y); g.lineTo(w, r.y); g.stroke();
          for (const b of beats) if (b[r.p] && b[r.at] <= now) {
            g.fillStyle = c.accent; g.fillRect(x(b[r.at] - .03) - 1, r.y - r.amp - 6, 2.5, r.amp + 12);
          }
          path(g, c.ink, 2, Math.round(w), k => { const s = from + k * span; return [k * w, r.y - r.amp * beats.reduce((a, b) => a + r.f(s - b[r.at]), 0)]; });
          text(g, r.name, 0, r.y - r.amp - 12, c.ink2);
        }
        const paced = last && (last.aPaced || last.vPaced);
        text(g, paced ? 'Pacing' : 'Sensing', w, 14, paced ? c.accent : c.ink2, { align: 'right', weight: 600 });
      },
    };
  };

  // MIPS control: the one-hot state register, cycle by cycle, following the next-state logic in core.v.
  make.fsm = () => {
    const S = ['Idle', 'Fetch', 'Decode', 'Execute', 'Mem. delay', 'Memory', 'Write back', 'Terminate'];
    const run = [['add', [0, 1, 2, 3, 6]], ['lw', [0, 1, 2, 3, 4, 5, 6]], ['sub', [0, 1, 2, 3, 6]], ['eof', [0, 1, 2, 3, 6, 7, 7]]];
    const cycles = [], spans = [];
    run.forEach(([op, st]) => { spans.push([op, cycles.length, st.length]); cycles.push(...st); });
    return {
      still: 8.4,
      draw(g, w, h, t, c) {
        const n = cycles.length, left = 92, top = 30, cw = (w - left) / n, rh = (h - top) / 8, at = Math.min(n - 1, Math.floor(t * 2.4 % (n + 5)));
        spans.forEach(([op, from, len], i) => {
          const on = at >= from && at < from + len;
          if (i % 2 === 0) { g.fillStyle = c.paper; g.fillRect(left + from * cw, top, len * cw, h - top); }
          text(g, op, left + (from + len / 2) * cw, 15, on ? c.accent : c.ink2, { align: 'center', weight: on ? 600 : 500 });
        });
        S.forEach((s, r) => {
          const y = top + r * rh, lit = cycles[at] === r;
          text(g, s, 0, y + rh / 2 + 4.5, lit ? c.ink : c.ink2, { weight: lit ? 600 : 500 });
          g.strokeStyle = c.line; g.beginPath(); g.moveTo(left, y + rh - .5); g.lineTo(w, y + rh - .5); g.stroke();
        });
        for (let i = 0; i <= at; i++) box(g, left + i * cw + 1, top + cycles[i] * rh + 3, cw - 2, rh - 6, 2, i === at ? c.accent : c.ink2);
      },
    };
  };

  // IPDC: a noisy 16x16 picture, and the real 3x3 median, luma and census results as the window passes over it.
  make.ipdc = fig => {
    const N = 16, r = rand(5), src = [], pick = choice(fig);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const sun = Math.hypot(x - 11.5, y - 4) < 2.6, sail = y > 2 && y < 11 && (x === 6 || (x < 6 && x > 6 - (y - 2) * .55) || (x > 6 && x < 6 + (y - 4) * .5)), hull = y >= 11 && y < 13 && x > 2 + (y - 11) && x < 11 - (y - 11);
      let p = y > 11 ? ((x + y * 2) % 5 < 2 ? [38, 104, 140] : [26, 82, 118]) : [244 - y * 5, 176 - y * 7, 118 + y * 3];
      if (sun) p = [255, 226, 140]; if (sail) p = x === 6 ? [92, 58, 40] : [250, 246, 236]; if (hull) p = [140, 44, 34];
      src.push(r() < .1 ? (r() < .5 ? [12, 12, 12] : [255, 255, 255]) : p);
    }
    const px = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? [0, 0, 0] : src[y * N + x];   // the design pads with zeros
    const around = (x, y) => [-1, 0, 1].flatMap(j => [-1, 0, 1].map(i => px(x + i, y + j)));
    const luma = ([R, G]) => (64 * R + 160 * G + 128) >> 8;            // the design's Y = 0.25R + 0.625G, in ×256 fixed point
    const op = {
      median: (x, y) => [0, 1, 2].map(k => around(x, y).map(p => p[k]).sort((a, b) => a - b)[4]),
      luma: (x, y) => Array(3).fill(luma(px(x, y))),
      census: (x, y) => { const v = around(x, y).map(luma); return Array(3).fill(v.reduce((a, p, i) => i === 4 ? a : a << 1 | (p > v[4]), 0)); },
    };
    const done = {};
    for (const k in op) done[k] = src.map((_, i) => op[k](i % N, i / N | 0));
    return {
      still: 5.2,
      draw(g, w, h, t, c) {
        const top = 26, gap = Math.round(clamp(w * .1, 24, 90)), cell = Math.floor(Math.min((w - gap) / 2, h - top - 2) / N), size = cell * N, x0 = Math.round((w - 2 * size - gap) / 2), x1 = x0 + size + gap;
        const n = Math.min(256, Math.floor(t % 9 * 46)), out = done[pick()], paint = (list, ox, upto) => {
          for (let i = 0; i < upto; i++) { g.fillStyle = `rgb(${list[i]})`; g.fillRect(ox + i % N * cell, top + (i / N | 0) * cell, cell, cell); }
        };
        text(g, 'Input', x0, 14, c.ink2); text(g, 'Output', x1, 14, c.ink2);
        paint(src, x0, 256); paint(out, x1, n);
        g.strokeStyle = c.line; g.strokeRect(x1 - .5, top - .5, size + 1, size + 1);
        const my = top + size / 2, mx = x1 - gap / 2;
        g.strokeStyle = c.ink2; g.beginPath(); g.moveTo(mx - 8, my); g.lineTo(mx + 8, my); g.moveTo(mx + 3, my - 5); g.lineTo(mx + 8, my); g.lineTo(mx + 3, my + 5); g.stroke();
        if (n < 256) {
          const reach = pick() === 'luma' ? 0 : 1, x = n % N, y = n / N | 0, a = Math.max(0, x - reach), b = Math.max(0, y - reach);
          g.strokeStyle = c.accent; g.lineWidth = 2.5;
          g.strokeRect(x0 + a * cell, top + b * cell, (Math.min(N, x + reach + 1) - a) * cell, (Math.min(N, y + reach + 1) - b) * cell);
          g.strokeRect(x1 + x * cell, top + y * cell, cell, cell); g.lineWidth = 1;
        }
      },
    };
  };

  // ALU: a run of multiply-accumulates in 7.5 fixed point. The flag rises when the sum leaves the range and stays up.
  make.alu = () => {
    const pairs = [[3.5, 4.25], [2.75, 5.5], [-1.5, 6], [4.25, 4.5], [3, 5.25], [3.5, 3.5], [-4, 3.5], [1.25, 2]], steps = [{ acc: 0, flag: false }];
    pairs.forEach(([a, b]) => { const p = steps.at(-1), acc = p.acc + a * b; steps.push({ a, b, acc, flag: p.flag || acc >= 64 || acc < -64 }); });
    console.assert(steps.at(-1).flag && Math.abs(steps.at(-1).acc) < 64, 'the run must overflow and come back');
    const num = v => v.toFixed(2).replace('-', '−');
    return {
      still: 5,
      draw(g, w, h, t, c) {
        const beat = t % 13 / 1.3, n = Math.min(steps.length - 1, Math.floor(beat)), s = steps[n], from = steps[Math.max(0, n - 1)].acc;
        const acc = mix(from, s.acc, n && n === Math.floor(beat) ? 1 - (1 - Math.min(1, (beat % 1) * 2)) ** 3 : 1);
        text(g, n ? `${num(s.a)} × ${num(s.b)}` : 'Start at zero', 0, 24, c.ink, { size: 22, weight: 600 });
        text(g, n ? `Sum ${num(s.acc)}` : 'Sum 0.00', 0, 46, c.ink2);
        const fw = 96; box(g, w - fw - .5, 4.5, fw, 34, 6, s.flag ? c.bad : null, s.flag ? c.bad : c.line);
        text(g, 'Overflow', w - fw / 2, 26, s.flag ? '#fff' : c.ink2, { align: 'center', weight: 600 });
        const bits = Math.round(s.acc * 32) & 4095, gap = 14, cw = (w - gap) / 12, y = h * .36, ch = Math.min(46, h * .17);
        for (let i = 0; i < 12; i++) {
          const on = bits >> (11 - i) & 1, x = i * cw + (i > 6 ? gap : 0);
          box(g, x + 1.5, y, cw - 3, ch, 4, on ? c.ink : c.paper, on ? c.ink : c.line);
          text(g, on, x + cw / 2, y + ch / 2 + 5.5, on ? c.paper : c.ink2, { align: 'center', size: 15, weight: 600 });
        }
        text(g, '7 integer bits', 0, y + ch + 20, c.ink2); text(g, '5 fraction', w, y + ch + 20, c.ink2, { align: 'right' });
        const ly = h - 38, X = v => mix(w * .1, w * .84, (v + 64) / 128);
        g.lineWidth = 6; g.lineCap = 'round';
        g.strokeStyle = c.line; g.beginPath(); g.moveTo(X(-64), ly); g.lineTo(X(64), ly); g.stroke();
        g.strokeStyle = Math.abs(acc) >= 64 ? c.bad : c.accent; g.beginPath(); g.moveTo(X(0), ly); g.lineTo(X(acc), ly); g.stroke();
        g.lineWidth = 1; g.lineCap = 'butt';
        g.fillStyle = c.ink; g.beginPath(); g.arc(X(acc), ly, 7, 0, TAU); g.fill();
        for (const [v, l] of [[-64, '−64'], [0, '0'], [64, '+64']]) { g.strokeStyle = c.ink2; g.beginPath(); g.moveTo(X(v), ly + 8); g.lineTo(X(v), ly + 14); g.stroke(); text(g, l, X(v), ly + 30, c.ink2, { align: 'center' }); }
      },
    };
  };

  // SDR: what is inside one FM station after demodulation, and what each path turns it into.
  make.sdr = fig => {
    const bands = { mono: [0, 15], stereo: [23, 53], rds: [55, 59] }, pick = choice(fig);
    const wob = (f, t) => .55 + .25 * Math.sin(f * 1.9 + t * 3.1) + .2 * Math.sin(f * 4.7 - t * 4.3);
    const level = (f, t) => {
      if (f < 15) return (.92 - f * .028) * wob(f, t);
      if (f > 23 && f < 53) return (.6 - Math.abs(Math.abs(f - 38) - 6) * .025) * wob(Math.abs(f - 38) + 9, t);   // the two sidebands mirror each other
      return .03 + .95 * Math.exp(-((f - 19) ** 2) / .12) + .3 * Math.exp(-((f - 57) ** 2) / 1.6) * wob(f, t);
    };
    const audio = (s, k) => .5 * Math.sin(s * 5 + k) + .3 * Math.sin(s * 11.3 + k * 2.1) + .2 * Math.sin(s * 23 + k * 4);
    const bits = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1];
    return {
      still: 3,
      draw(g, w, h, t, c) {
        const base = h * .54, top = 26, F = 62, X = f => f / F * w, view = pick(), [a, b] = bands[view], n = Math.round(w / 5);
        g.fillStyle = c.paper; g.fillRect(X(a), top - 6, X(b) - X(a), base - top + 6);
        for (let i = 0; i < n; i++) {
          const f = (i + .5) / n * F, v = clamp(level(f, t), .02, 1) * (base - top), on = f >= a && f <= b, pilot = Math.abs(f - 19) < .8;
          g.fillStyle = on ? c.accent : pilot && view === 'stereo' ? c.regen : c.ink2; g.globalAlpha = on || (pilot && view === 'stereo') ? 1 : .45;
          g.fillRect(i / n * w, base - v, w / n - 1.5, v);
        }
        g.globalAlpha = 1; g.strokeStyle = c.ink2; g.beginPath(); g.moveTo(0, base + .5); g.lineTo(w, base + .5); g.stroke();
        text(g, 'Mono', X(7.5), 14, view === 'mono' ? c.ink : c.ink2, { align: 'center' });
        text(g, 'Pilot', X(19), 14, view === 'stereo' ? c.regen : c.ink2, { align: 'center' });
        text(g, 'Stereo', X(38), 14, view === 'stereo' ? c.ink : c.ink2, { align: 'center' });
        text(g, 'RDS', X(57), 14, view === 'rds' ? c.ink : c.ink2, { align: 'center' });
        for (const f of [0, 19, 38, 57]) text(g, f ? f + ' kHz' : '0', X(f), base + 18, c.ink2, { size: 12, align: f ? 'center' : 'left' });
        const y = h * .82, amp = h * .1, wave = (cy, A, k, color) => path(g, color, 2, Math.round(w / 2), q => [q * w, cy - A * audio(q * w / 60 + t * 1.6, k)]);
        if (view === 'mono') wave(y, amp, 0, c.accent);
        else if (view === 'stereo') { wave(y - amp * .75, amp * .6, 0, c.accent); wave(y + amp * .75, amp * .6, 1.4, c.regen); }
        else {
          const bw = clamp(w / 12, 34, 60), s = t * .9, i0 = Math.floor(s);
          g.strokeStyle = c.accent; g.lineWidth = 2; g.beginPath();
          for (let i = 0; i < w / bw + 2; i++) {
            const bit = bits[(i0 + i) % 16], x = (i - s + i0) * bw, A = bit ? amp * .7 : -amp * .7;   // Manchester: a 1 falls mid-bit, a 0 rises
            g.lineTo(x, y - A); g.lineTo(x + bw / 2, y - A); g.lineTo(x + bw / 2, y + A); g.lineTo(x + bw, y + A);
          }
          g.stroke(); g.lineWidth = 1;
          for (let i = 0; i < w / bw + 2; i++) text(g, bits[(i0 + i) % 16], (i - s + i0 + .5) * bw, y + amp + 14, c.ink2, { align: 'center' });
        }
      },
    };
  };

  // Decompression: a photo's 8x8 DCT, rebuilt from the first k coefficients of every block (half-width colour, as the project upsamples).
  make.idct = fig => {
    const W = 192, H = 128, zig = [...Array(64).keys()].sort((p, q) => {
      const a = (p >> 3) + (p & 7), b = (q >> 3) + (q & 7); return a - b || (a % 2 ? (p >> 3) - (q >> 3) : (p & 7) - (q & 7));
    });
    const C = Array.from({ length: 64 }, (_, i) => ((i >> 3) ? .5 : Math.SQRT1_2 / 2) * Math.cos((2 * (i & 7) + 1) * (i >> 3) * Math.PI / 16));
    const plane = (data, w) => {                                       // forward DCT once
      const F = new Float32Array(w * H), tmp = new Float32Array(64);
      for (let by = 0; by < H; by += 8) for (let bx = 0; bx < w; bx += 8) {
        for (let y = 0; y < 8; y++) for (let u = 0; u < 8; u++) { let s = 0; for (let x = 0; x < 8; x++) s += C[u * 8 + x] * data[(by + y) * w + bx + x]; tmp[y * 8 + u] = s; }
        for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) { let s = 0; for (let y = 0; y < 8; y++) s += C[v * 8 + y] * tmp[y * 8 + u]; F[(by + v) * w + bx + u] = s; }
      }
      return { F, w, out: new Float32Array(w * H) };
    };
    const inverse = ({ F, w, out }, k) => {
      const keep = new Uint8Array(64), tmp = new Float32Array(64); zig.slice(0, k).forEach(i => { keep[i] = 1; });
      for (let by = 0; by < H; by += 8) for (let bx = 0; bx < w; bx += 8) {
        for (let v = 0; v < 8; v++) for (let x = 0; x < 8; x++) { let s = 0; for (let u = 0; u < 8; u++) if (keep[v * 8 + u]) s += C[u * 8 + x] * F[(by + v) * w + bx + u]; tmp[v * 8 + x] = s; }
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { let s = 0; for (let v = 0; v < 8; v++) s += C[v * 8 + y] * tmp[v * 8 + x]; out[(by + y) * w + bx + x] = s; }
      }
      return out;
    };
    const pic = Object.assign(document.createElement('canvas'), { width: W, height: H }), pg = pic.getContext('2d', { willReadFrequently: true });
    const slider = fig.querySelector('input'), label = fig.querySelector('output'), image = new Image();
    let planes, shown = 0;
    const rebuild = k => {
      if (!planes || k === shown) return;
      shown = k;
      const [Y, U, V] = planes.map(p => inverse(p, k)), img = pg.createImageData(W, H), hw = W / 2;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, m = y * hw + (x >> 1), m2 = y * hw + Math.min(hw - 1, x + 1 >> 1), u = (U[m] + U[m2]) / 2, v = (V[m] + V[m2]) / 2;
        img.data.set([Y[i] + 128 + 1.402 * v, Y[i] + 128 - .344 * u - .714 * v, Y[i] + 128 + 1.772 * u, 255], i * 4);
      }
      pg.putImageData(img, 0, 0);
    };
    image.onload = () => {
      const s = image.width / W; pg.drawImage(image, 0, (image.height - H * s) * .72, image.width, H * s, 0, 0, W, H);
      const d = pg.getImageData(0, 0, W, H).data, Y = new Float32Array(W * H), U = new Float32Array(W * H / 2), V = new Float32Array(W * H / 2);
      for (let i = 0; i < W * H; i++) {
        const [r, g, b] = d.subarray(i * 4, i * 4 + 3), m = (i / W | 0) * W / 2 + (i % W >> 1);
        Y[i] = .299 * r + .587 * g + .114 * b - 128; U[m] += (-.169 * r - .331 * g + .5 * b) / 2; V[m] += (.5 * r - .419 * g - .081 * b) / 2;
      }
      planes = [plane(Y, W), plane(U, W / 2), plane(V, W / 2)]; fig.redraw();
    };
    image.src = '/assets/img/album/italy-1.webp';
    let held = 0;                                                      // what the visitor set by hand
    slider.addEventListener('input', () => { held = +slider.value; fig.pause(); fig.redraw(); });
    fig.addEventListener('play', () => { held = 0; });
    const stops = [1, 2, 3, 4, 6, 8, 10, 13, 16, 21, 28, 36, 48, 64];
    return {
      still: 3.6,
      draw(g, w, h, t, c) {
        const k = held || stops[Math.min(stops.length - 1, Math.floor(t % 11 / .6))];
        if (!held) slider.value = k;
        label.textContent = `${k} of 64`; slider.setAttribute('aria-valuetext', `${k} of 64 numbers per block`);
        rebuild(k);
        const grid = Math.min(w * .24, h * .62), iw = Math.min(w - grid - clamp(w * .06, 16, 44), h * 1.5), ih = iw / 1.5, x0 = (w - iw - grid - clamp(w * .06, 16, 44)) / 2, iy = (h - ih) / 2, gx = w - x0 - grid, cell = grid / 8;
        g.imageSmoothingEnabled = false;
        if (shown) g.drawImage(pic, x0, iy, iw, ih); else box(g, x0, iy, iw, ih, 0, c.paper);
        text(g, w < 480 ? '8×8 block' : 'One 8×8 block', gx, iy + 12, c.ink2);
        zig.forEach((p, i) => {
          const x = gx + (p & 7) * cell, y = iy + 24 + (p >> 3) * cell;
          box(g, x + .75, y + .75, cell - 1.5, cell - 1.5, 1.5, i < k ? (i === k - 1 ? c.accent : c.ink) : c.paper, i < k ? null : c.line);
        });
      },
    };
  };

  // LiDAR: a simulated corridor with a doorway, measured by a spinning beam, one slice at a time.
  make.lidar = fig => {
    const SL = 10, PT = 32, pts = [], step = 5 / SL, slider = fig.querySelector('input');
    for (let s = 0; s < SL; s++) for (let i = 0; i < PT; i++) {
      const z = s * step - 2.5, a = (s % 2 ? PT - i : i) / PT * TAU, dx = Math.sin(a), dy = -Math.cos(a), door = z > -.3 && z < .85, alcove = door && dx < 0;
      const wall = alcove ? 2.1 : 1, d = Math.min(wall / Math.max(1e-6, Math.abs(dx)), (dy > 0 ? 1.05 : .95) / Math.max(1e-6, Math.abs(dy)));
      // a beam that leaves through the doorway must also pass under its lintel
      const hitY = dy * d, d2 = alcove && d * Math.abs(dx) > 1 && Math.abs(dy / dx) > .62 ? 1 / Math.abs(dx) : d, noise = 1 + Math.sin(i * 12.9 + s * 78.2) * .012;
      pts.push([dx * d2 * noise, (d2 === d ? hitY : dy * d2) * noise, z]);
    }
    let turn = null;
    const canvas = fig.querySelector('canvas');
    canvas.addEventListener('pointerdown', e => { turn = [e.clientX, +slider.value]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (turn && e.buttons) { slider.value = turn[1] + (e.clientX - turn[0]) * .4; fig.redraw(); } });
    slider.addEventListener('input', () => fig.redraw());
    return {
      still: 13.4,
      draw(g, w, h, t, c) {
        const n = Math.min(pts.length, Math.floor(t % 18 / 13 * pts.length)), yaw = slider.value * Math.PI / 180 + Math.sin(t * .35) * .12, pitch = .3;
        const k = Math.min(w / 6.2, h / 4.3), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        const at = ([x, y, z]) => { const X = x * cy + z * sy, Z = z * cy - x * sy, Y = y * cp - Z * sp, D = 9 / (9 + y * sp + Z * cp); return [w / 2 + X * k * D, h * .45 + Y * k * D, D]; };
        // like the MATLAB plot: each turn is a ring, and each point is joined to the one behind it
        const join = (i, j) => { if (i < n && j < n) { const p = at(pts[i]), q = at(pts[j]); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); } };
        g.strokeStyle = c.ink2; g.globalAlpha = .55; g.beginPath();
        for (let s = 0; s < SL; s++) for (let i = 0; i < PT; i++) { join(s * PT + i, s * PT + (i + 1) % PT); if (s) join(s * PT + i, (s - 1) * PT + (PT - i) % PT); }
        g.stroke();
        for (let i = 0; i < n; i++) {
          const [x, y, D] = at(pts[i]), fresh = n < pts.length && i >= n - PT, r = (fresh ? 2.6 : 2) * D * clamp(k / 70, .75, 1.3);
          g.globalAlpha = fresh ? 1 : clamp((D - .7) * 1.5, .22, .95);
          g.fillStyle = fresh ? c.accent : Math.abs(pts[i][0]) > 1.05 ? c.regen : c.ink; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
        }
        g.globalAlpha = 1;
        const z = n < pts.length ? pts[n][2] : 2.5, [ox, oy] = at([0, 0, z]);
        if (n < pts.length) { const [bx, by] = at(pts[n]); g.strokeStyle = c.accent; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ox, oy); g.lineTo(bx, by); g.stroke(); g.lineWidth = 1; }
        g.fillStyle = c.accent; g.beginPath(); g.arc(ox, oy, 5, 0, TAU); g.fill();
      },
    };
  };

  // One clock for every figure on the page.
  const still = matchMedia('(prefers-reduced-motion: reduce)'), figs = [];
  let color, raf = 0, last = 0;
  const readColors = () => {
    const s = getComputedStyle(document.body), v = n => s.getPropertyValue(n).trim();
    color = { ink: v('--ink'), ink2: v('--ink-2'), line: v('--line'), paper: v('--paper'), accent: v('--accent'), regen: v('--regen'), bad: '#C9363B' };
  };
  const paint = f => {
    const { canvas, viz } = f, w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(2, devicePixelRatio || 1), g = canvas.getContext('2d');
    if (!w) return;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    viz.draw(g, w, h, f.t, color);
  };
  const tick = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now; raf = 0;
    const live = figs.filter(f => f.seen && f.playing);
    live.forEach(f => { f.t += dt; paint(f); });
    if (live.length) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const see = new IntersectionObserver(list => { list.forEach(e => { const f = figs.find(o => o.fig === e.target); f.seen = e.isIntersecting; if (f.seen) paint(f); }); wake(); }, { rootMargin: '80px' });

  readColors();
  document.querySelectorAll('.viz').forEach(fig => {
    const btn = fig.querySelector('.viz-play'), f = { fig, canvas: fig.querySelector('canvas'), t: 0, playing: !still.matches, seen: false };
    const set = on => { f.playing = on; btn.textContent = on ? 'Pause' : 'Play'; if (on) { fig.dispatchEvent(new Event('play')); wake(); } };
    fig.redraw = () => paint(f); fig.pause = () => set(false);
    fig.restart = () => { f.t = f.playing ? 0 : f.viz.still; paint(f); };
    f.viz = make[fig.dataset.viz](fig); f.t = f.playing ? 0 : f.viz.still;
    btn.addEventListener('click', () => set(!f.playing));
    btn.textContent = f.playing ? 'Pause' : 'Play';
    figs.push(f); see.observe(fig);
  });
  const repaint = () => { readColors(); figs.forEach(paint); };
  addEventListener('resize', () => figs.forEach(paint));
  new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', repaint);
  document.fonts?.ready.then(repaint);
})();
