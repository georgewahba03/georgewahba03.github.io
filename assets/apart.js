// "Taken apart" views: a stack of flat sheets that a slider pulls apart. A scene is a list of sheets, bottom first;
// each sheet paints itself flat, and this file does the tilting, the fading and the picking.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)'), mix = (a, b, k) => a + (b - a) * k;
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const colors = () => {
    const s = getComputedStyle(document.body), v = n => s.getPropertyValue(n).trim();
    return { ink: v('--ink'), ink2: v('--ink-2'), line: v('--line'), paper: v('--paper'), tint: v('--tint'), accent: v('--accent'), regen: v('--regen') };
  };
  const scenes = {};

  // The image controller, from its own place-and-route output. Each .webp holds how densely one layer is filled.
  // POWER: the supply wires on each layer, as [x0, y0, x1, y1, width] in fractions of the chip.
  scenes.chip = root => {
    const W = 1320, H = 672, POWER = {"m3":[[0.0107,0.0109,0.0107,0.9891,0.0014],[0.0303,0.0109,0.0303,0.9891,0.0014],[0.05,0.0109,0.05,0.9891,0.0014],[0.0696,0.0109,0.0696,0.9891,0.0014],[0.0892,0.0109,0.0892,0.9891,0.0014],[0.1088,0.0109,0.1088,0.9891,0.0014],[0.1285,0.0109,0.1285,0.9891,0.0014],[0.1481,0.0109,0.1481,0.9891,0.0014],[0.1677,0.0109,0.1677,0.9891,0.0014],[0.1873,0.0109,0.1873,0.9891,0.0014],[0.207,0.0109,0.207,0.9891,0.0014],[0.2266,0.0109,0.2266,0.9891,0.0014],[0.2462,0.0109,0.2462,0.9891,0.0014],[0.2658,0.0109,0.2658,0.9891,0.0014],[0.2855,0.0109,0.2855,0.9891,0.0014],[0.3051,0.0109,0.3051,0.9891,0.0014],[0.3247,0.0109,0.3247,0.9891,0.0014],[0.3443,0.0109,0.3443,0.9891,0.0014],[0.3639,0.0109,0.3639,0.9891,0.0014],[0.3836,0.0109,0.3836,0.9891,0.0014],[0.4032,0.0109,0.4032,0.9891,0.0014],[0.4228,0.0109,0.4228,0.9891,0.0014],[0.4424,0.0109,0.4424,0.9891,0.0014],[0.4621,0.0109,0.4621,0.9891,0.0014],[0.4817,0.0109,0.4817,0.9891,0.0014],[0.5013,0.0109,0.5013,0.9891,0.0014],[0.5209,0.0109,0.5209,0.9891,0.0014],[0.5406,0.0109,0.5406,0.9891,0.0014],[0.5602,0.0109,0.5602,0.9891,0.0014],[0.5798,0.0109,0.5798,0.9891,0.0014],[0.5994,0.0109,0.5994,0.9891,0.0014],[0.619,0.0109,0.619,0.9891,0.0014],[0.6387,0.0109,0.6387,0.9891,0.0014],[0.6583,0.0109,0.6583,0.9891,0.0014],[0.6779,0.0109,0.6779,0.9891,0.0014],[0.6975,0.0109,0.6975,0.9891,0.0014],[0.7172,0.0109,0.7172,0.9891,0.0014],[0.7368,0.0109,0.7368,0.9891,0.0014],[0.7564,0.0109,0.7564,0.9891,0.0014],[0.776,0.0109,0.776,0.9891,0.0014],[0.7957,0.0109,0.7957,0.9891,0.0014],[0.8153,0.0109,0.8153,0.9891,0.0014],[0.8349,0.0109,0.8349,0.9891,0.0014],[0.8545,0.0109,0.8545,0.9891,0.0014],[0.8742,0.0109,0.8742,0.9891,0.0014],[0.8938,0.0109,0.8938,0.9891,0.0014],[0.9134,0.0109,0.9134,0.9891,0.0014],[0.933,0.0109,0.933,0.9891,0.0014],[0.9526,0.0109,0.9526,0.9891,0.0014],[0.9723,0.0109,0.9723,0.9891,0.0014],[0.0127,0.0033,0.0127,0.9967,0.0014],[0.0323,0.0033,0.0323,0.9967,0.0014],[0.0519,0.0033,0.0519,0.9967,0.0014],[0.0716,0.0033,0.0716,0.9967,0.0014],[0.0912,0.0033,0.0912,0.9967,0.0014],[0.1108,0.0033,0.1108,0.9967,0.0014],[0.1304,0.0033,0.1304,0.9967,0.0014],[0.1501,0.0033,0.1501,0.9967,0.0014],[0.1697,0.0033,0.1697,0.9967,0.0014],[0.1893,0.0033,0.1893,0.9967,0.0014],[0.2089,0.0033,0.2089,0.9967,0.0014],[0.2285,0.0033,0.2285,0.9967,0.0014],[0.2482,0.0033,0.2482,0.9967,0.0014],[0.2678,0.0033,0.2678,0.9967,0.0014],[0.2874,0.0033,0.2874,0.9967,0.0014],[0.307,0.0033,0.307,0.9967,0.0014],[0.3267,0.0033,0.3267,0.9967,0.0014],[0.3463,0.0033,0.3463,0.9967,0.0014],[0.3659,0.0033,0.3659,0.9967,0.0014],[0.3855,0.0033,0.3855,0.9967,0.0014],[0.4052,0.0033,0.4052,0.9967,0.0014],[0.4248,0.0033,0.4248,0.9967,0.0014],[0.4444,0.0033,0.4444,0.9967,0.0014],[0.464,0.0033,0.464,0.9967,0.0014],[0.4836,0.0033,0.4836,0.9967,0.0014],[0.5033,0.0033,0.5033,0.9967,0.0014],[0.5229,0.0033,0.5229,0.9967,0.0014],[0.5425,0.0033,0.5425,0.9967,0.0014],[0.5621,0.0033,0.5621,0.9967,0.0014],[0.5818,0.0033,0.5818,0.9967,0.0014],[0.6014,0.0033,0.6014,0.9967,0.0014],[0.621,0.0033,0.621,0.9967,0.0014],[0.6406,0.0033,0.6406,0.9967,0.0014],[0.6603,0.0033,0.6603,0.9967,0.0014],[0.6799,0.0033,0.6799,0.9967,0.0014],[0.6995,0.0033,0.6995,0.9967,0.0014],[0.7191,0.0033,0.7191,0.9967,0.0014],[0.7387,0.0033,0.7387,0.9967,0.0014],[0.7584,0.0033,0.7584,0.9967,0.0014],[0.778,0.0033,0.778,0.9967,0.0014],[0.7976,0.0033,0.7976,0.9967,0.0014],[0.8172,0.0033,0.8172,0.9967,0.0014],[0.8369,0.0033,0.8369,0.9967,0.0014],[0.8565,0.0033,0.8565,0.9967,0.0014],[0.8761,0.0033,0.8761,0.9967,0.0014],[0.8957,0.0033,0.8957,0.9967,0.0014],[0.9154,0.0033,0.9154,0.9967,0.0014],[0.935,0.0033,0.935,0.9967,0.0014],[0.9546,0.0033,0.9546,0.9967,0.0014],[0.9742,0.0033,0.9742,0.9967,0.0014]],"m4":[[0.0055,0.9798,0.9945,0.9798,0.0013],[0.0055,0.9158,0.9945,0.9158,0.0013],[0.0055,0.8519,0.9945,0.8519,0.0013],[0.0055,0.7874,0.9945,0.7874,0.0013],[0.0055,0.7235,0.9945,0.7235,0.0013],[0.0055,0.659,0.9945,0.659,0.0013],[0.0055,0.5951,0.9945,0.5951,0.0013],[0.0055,0.5306,0.9945,0.5306,0.0013],[0.0055,0.4667,0.9945,0.4667,0.0013],[0.0055,0.4022,0.9945,0.4022,0.0013],[0.0055,0.3383,0.9945,0.3383,0.0013],[0.0055,0.2738,0.9945,0.2738,0.0013],[0.0055,0.2099,0.9945,0.2099,0.0013],[0.0055,0.1454,0.9945,0.1454,0.0013],[0.0055,0.0815,0.9945,0.0815,0.0013],[0.0017,0.9746,0.9983,0.9746,0.0013],[0.0017,0.9107,0.9983,0.9107,0.0013],[0.0017,0.8468,0.9983,0.8468,0.0013],[0.0017,0.7823,0.9983,0.7823,0.0013],[0.0017,0.7184,0.9983,0.7184,0.0013],[0.0017,0.6539,0.9983,0.6539,0.0013],[0.0017,0.59,0.9983,0.59,0.0013],[0.0017,0.5255,0.9983,0.5255,0.0013],[0.0017,0.4616,0.9983,0.4616,0.0013],[0.0017,0.3971,0.9983,0.3971,0.0013],[0.0017,0.3332,0.9983,0.3332,0.0013],[0.0017,0.2687,0.9983,0.2687,0.0013],[0.0017,0.2048,0.9983,0.2048,0.0013],[0.0017,0.1403,0.9983,0.1403,0.0013],[0.0017,0.0764,0.9983,0.0764,0.0013]],"m6":[[0.0072,0.0109,0.0072,0.9891,0.0033],[0.9928,0.0109,0.9928,0.9891,0.0033],[0.0033,0.0033,0.0033,0.9967,0.0033],[0.9967,0.0033,0.9967,0.9967,0.0033]],"m7":[[0.0055,0.9859,0.9945,0.9859,0.0033],[0.0055,0.0141,0.9945,0.0141,0.0033],[0.0017,0.9935,0.9983,0.9935,0.0033],[0.0017,0.0065,0.9983,0.0065,0.0033]]};
    const masks = {}, slider = root.querySelector('.ap-pixel input'), out = root.querySelector('.ap-pixel output'), pic = root.querySelector('.ap-pixel canvas');
    let spots = null, paint = null;
    const pick = i => {
      slider.value = i; out.textContent = `Row ${(i >> 4) + 1}, column ${(i & 15) + 1}`; slider.setAttribute('aria-valuetext', out.textContent);
      const g = pic.getContext('2d'), s = pic.width / 16, c = colors();
      g.fillStyle = c.paper; g.fillRect(0, 0, pic.width, pic.width);
      g.strokeStyle = c.line; g.lineWidth = 2; g.beginPath();
      for (let k = 0; k <= 16; k++) { g.moveTo(k * s, 0); g.lineTo(k * s, 16 * s); g.moveTo(0, k * s); g.lineTo(16 * s, k * s); }
      g.stroke(); g.fillStyle = c.accent; g.fillRect((i & 15) * s, (i >> 4) * s, s, s); paint?.();
    };
    const point = e => { const b = pic.getBoundingClientRect(), at = v => Math.min(15, Math.max(0, Math.floor(v * 16))); pick(at((e.clientY - b.top) / b.height) * 16 + at((e.clientX - b.left) / b.width)); };
    pic.addEventListener('pointerdown', e => { pic.setPointerCapture(e.pointerId); point(e); });
    pic.addEventListener('pointermove', e => { if (e.buttons) point(e); });
    slider.addEventListener('input', () => pick(+slider.value));
    return {
      aspect: H / W, turn: -30,
      sheets: ['cells', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'].map(id => ({ id, name: id === 'cells' ? 'Cells' : id.toUpperCase() })),
      start(redraw) { paint = redraw; pick(+slider.value); },
      recolor: () => pick(+slider.value),
      async ready() {
        const [spotFile] = await Promise.all([fetch('/assets/chip/pixels.bin').then(r => r.arrayBuffer()),
          ...this.sheets.map(async s => { masks[s.id] = await load(`/assets/chip/${s.id}.webp`); })]);
        spots = new Uint16Array(spotFile);
      },
      texture(s, c) {
        const [cv, g] = sheet(W, H);
        g.drawImage(masks[s.id], 0, 0, W, H);                          // brightness becomes ink
        const d = g.getImageData(0, 0, W, H), [r, gr, b] = rgb(c.ink);
        for (let i = 0; i < d.data.length; i += 4) { const a = d.data[i]; d.data[i] = r; d.data[i + 1] = gr; d.data[i + 2] = b; d.data[i + 3] = a < 14 ? 0 : a; }
        g.putImageData(d, 0, 0); g.strokeStyle = c.regen;
        for (const [x0, y0, x1, y1, w] of POWER[s.id] || []) { g.lineWidth = Math.max(1, w * W); g.beginPath(); g.moveTo(x0 * W, y0 * H); g.lineTo(x1 * W, y1 * H); g.stroke(); }
        return cv;
      },
      over(g, s, at, c, big) {
        if (s.id !== 'cells') return;
        const i = +slider.value * 48;
        for (let k = i; k < i + 48; k += 2) { g.beginPath(); g.arc(...at(spots[k] / 65535, spots[k + 1] / 65535), big ? 5 : 3.5, 0, 7); g.fillStyle = c.accent; g.fill(); g.strokeStyle = c.paper; g.lineWidth = 1; g.stroke(); }
      },
    };
  };
  const rgb = color => { const [, g] = sheet(1, 1); g.fillStyle = color; g.fillRect(0, 0, 1, 1); return g.getImageData(0, 0, 1, 1).data; };

  // A photo stored and rebuilt with the decompressor's own numbers: YUV with half-width colour, 8x8 DCT, one step size
  // per frequency, then a 6-tap filter and a fixed-point matrix back to RGB.
  scenes.photo = root => {
    const W = 320, H = 240, clip = v => Math.max(0, Math.min(255, v | 0)), art = {};
    const Q = [8, 4, 8, 8, 16, 16, 32, 32, 64, 64, 64, 64, 64, 64, 64];   // by diagonal: row + column
    const C = Array.from({ length: 64 }, (_, i) => ((i >> 3) ? .5 : Math.SQRT1_2 / 2) * Math.cos((2 * (i & 7) + 1) * (i >> 3) * Math.PI / 16));
    let zeros = 0;
    const store = (data, w) => {                                       // returns the rebuilt plane and what was stored for it
      const back = new Float32Array(w * H), kept = new Int16Array(w * H), a = new Float32Array(64), b = new Float32Array(64);
      for (let y = 0; y < H; y += 8) for (let x = 0; x < w; x += 8) {
        for (let j = 0; j < 8; j++) for (let u = 0; u < 8; u++) { let s = 0; for (let i = 0; i < 8; i++) s += C[u * 8 + i] * data[(y + j) * w + x + i]; a[j * 8 + u] = s; }
        for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) { let s = 0; for (let j = 0; j < 8; j++) s += C[v * 8 + j] * a[j * 8 + u]; const z = Math.round(s / Q[u + v]); kept[(y + v) * w + x + u] = z; zeros += !z; b[v * 8 + u] = z * Q[u + v]; }
        for (let v = 0; v < 8; v++) for (let i = 0; i < 8; i++) { let s = 0; for (let u = 0; u < 8; u++) s += C[u * 8 + i] * b[v * 8 + u]; a[v * 8 + i] = s; }
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { let s = 0; for (let v = 0; v < 8; v++) s += C[v * 8 + j] * a[v * 8 + i]; back[(y + j) * w + x + i] = clip(s); }
      }
      return { back, kept };
    };
    const plot = (w, at) => { const [cv, g] = sheet(w, H), d = g.createImageData(w, H); for (let i = 0; i < w * H; i++) d.data.set([...at(i), 255], i * 4); g.putImageData(d, 0, 0); return cv; };
    return {
      aspect: H / W, turn: -34,
      sheets: [{ id: 'numbers', name: 'Stored' }, { id: 'v', name: 'Red', half: true }, { id: 'u', name: 'Blue', half: true }, { id: 'y', name: 'Brightness' }, { id: 'rgb', name: 'Picture' }],
      async ready() {
        const im = await load('/assets/img/album/italy-1.webp'), [, g] = sheet(W, H), s = im.width / W;
        g.drawImage(im, 0, Math.max(0, im.height - H * s) * .72, im.width, H * s, 0, 0, W, H);
        const d = g.getImageData(0, 0, W, H).data, hw = W / 2, Y = new Float32Array(W * H), U = new Float32Array(hw * H), V = new Float32Array(hw * H);
        for (let i = 0; i < W * H; i++) {
          const [r, gr, b] = d.subarray(i * 4, i * 4 + 3), m = (i / W | 0) * hw + (i % W >> 1);
          Y[i] = .257 * r + .504 * gr + .098 * b + 16; U[m] += (-.148 * r - .291 * gr + .439 * b + 128) / 2; V[m] += (.439 * r - .368 * gr - .071 * b + 128) / 2;
        }
        const y = store(Y, W), u = store(U, hw), v = store(V, hw);
        const wide = (p, i) => { const x = i % W, row = (i / W | 0) * hw, at = k => p[row + Math.min(hw - 1, Math.max(0, k))], j = x >> 1; return x & 1 ? (21 * (at(j - 2) + at(j + 3)) - 52 * (at(j - 1) + at(j + 2)) + 159 * (at(j) + at(j + 1)) + 128) >> 8 : at(j); };
        art.y = plot(W, i => [y.back[i], y.back[i], y.back[i]]);
        art.u = plot(hw, i => { const k = clip((u.back[i] - 80) * 2.4); return [k * .35, k * .55, k]; });
        art.v = plot(hw, i => { const k = clip((v.back[i] - 80) * 2.4); return [k, k * .4, k * .32]; });
        art.rgb = plot(W, i => { const a = 76284 * (y.back[i] - 16), b = wide(u.back, i) - 128, c = wide(v.back, i) - 128; return [clip((a + 104595 * c) / 65536), clip((a - 25624 * b - 53281 * c) / 65536), clip((a + 132251 * b) / 65536)]; });
        art.kept = y.kept;
        root.querySelector('[data-zeros]').textContent = `${Math.round(zeros / (W * H * 2) * 100)}%`;
      },
      texture(s, c) {
        const [cv, g] = sheet(W * 2, H * 2);
        g.imageSmoothingEnabled = false;
        if (s.id !== 'numbers') { g.drawImage(art[s.id], 0, 0, s.half ? W : W * 2, H * 2); return cv; }
        g.fillStyle = c.ink;
        art.kept.forEach((z, i) => { if (z) { g.globalAlpha = Math.min(1, .3 + Math.log2(Math.abs(z) + 1) / 6); g.fillRect(i % W * 2, (i / W | 0) * 2, 2, 2); } });
        return cv;
      },
    };
  };

  // The pacemaker rig. Blocks are grouped by what they do; the lit ones follow the shield's switch settings for each step.
  scenes.pace = root => {
    const W = 1200, H = 560, buttons = [...root.querySelectorAll('.ap-steps button')], notes = [...root.querySelectorAll('.ap-steps p')];
    let step = 'listen';
    // [x, y, w, h, label, steps in which it is working]
    const R = {
      board: [[430, 170, 340, 220, 'Microcontroller', 'listen charge pace drain'], [60, 220, 200, 120, 'USB to PC', ''], [900, 220, 230, 120, 'Motion sensor', '']],
      pacing: [[60, 95, 230, 130, 'Step up to 5 V', 'charge'], [370, 95, 200, 130, 'Smooth', 'charge'], [650, 95, 200, 130, 'Charge switch', 'charge'], [930, 95, 210, 130, 'C22 pulse store', 'charge pace'],
        [930, 335, 210, 130, 'Pace switch', 'pace'], [330, 335, 260, 130, 'C21 balance store', 'pace drain'], [660, 335, 210, 130, 'Ground switch', 'pace drain']],
      sensing: [[60, 95, 220, 130, 'Protect', 'listen'], [350, 95, 220, 130, 'Switch', 'listen'], [640, 95, 220, 130, 'Amplify ×10', 'listen'], [930, 95, 210, 130, 'Filter', 'listen'],
        [930, 335, 210, 130, 'Rectify', 'listen'], [600, 335, 250, 130, 'Compare', 'listen'], [250, 335, 270, 130, 'Beat detected', 'listen']],
      heart: [[130, 180, 400, 200, 'Atrium lead', 'listen'], [670, 180, 400, 200, 'Ventricle lead', 'listen pace drain']],
    };
    const joins = { pacing: [[290, 160, 370, 160, 'charge'], [570, 160, 650, 160, 'charge'], [850, 160, 930, 160, 'charge'], [1035, 225, 1035, 335, 'pace'], [660, 400, 590, 400, 'pace drain']],
      sensing: [[280, 160, 350, 160, 'listen'], [570, 160, 640, 160, 'listen'], [860, 160, 930, 160, 'listen'], [1035, 225, 1035, 335, 'listen'], [930, 400, 850, 400, 'listen'], [600, 400, 520, 400, 'listen']] };
    return {
      aspect: H / W, turn: -30, fill: .355,
      sheets: [{ id: 'board', name: 'Board' }, { id: 'pacing', name: 'Pacing' }, { id: 'sensing', name: 'Sensing' }, { id: 'heart', name: 'Leads' }],
      start(redraw) {
        const set = v => { step = v; buttons.forEach(b => b.setAttribute('aria-pressed', b.value === v)); notes.forEach(n => { n.hidden = n.dataset.step !== v; }); redraw(true); };
        buttons.forEach(b => b.addEventListener('click', () => set(b.value))); set(step);
      },
      async ready() { await document.fonts?.ready; },
      texture(s, c) {
        const [cv, g] = sheet(W, H), on = list => list.split(' ').includes(step);
        g.lineWidth = 5; g.lineCap = 'round';
        if (s.id !== 'heart') for (let i = 0; i < 26; i++) { g.fillStyle = c.line; g.fillRect(120 + i * 38, 22, 20, 20); g.fillRect(120 + i * 38, H - 42, 20, 20); }   // header pins
        for (const [x0, y0, x1, y1, when] of joins[s.id] || []) { g.strokeStyle = on(when) ? c.accent : c.line; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
        g.textAlign = 'center'; g.textBaseline = 'middle';
        for (const [x, y, w, h, label, when] of R[s.id]) {
          const lit = when && on(when);
          g.beginPath(); g.roundRect(x, y, w, h, 16); g.fillStyle = lit ? c.accent : c.tint; g.fill(); g.lineWidth = 4; g.strokeStyle = lit ? c.accent : c.ink2; g.stroke();
          g.fillStyle = lit ? c.paper : c.ink; g.font = '600 34px Geist, system-ui, sans-serif';
          const words = label.split(' '), lines = g.measureText(label).width < w - 24 ? [label] : [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')];
          lines.forEach((l, i) => g.fillText(l, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * 40));
        }
        return cv;
      },
    };
  };

  // The 3D scanner, as solids: at(u, v, z) puts a point on screen. The parts are the ones its code drives; the mount is simplified.
  scenes.scanner = () => {
    const box = (g, at, c, x0, y0, x1, y1, z0, z1, top = c.paper) => {
      for (const [fill, pts] of [[c.tint, [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]]], [c.line, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]], [top, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]]]) {
        g.beginPath(); pts.forEach(q => g.lineTo(...at(...q))); g.closePath(); g.fillStyle = fill; g.fill(); g.stroke();
      }
    };
    const drum = (g, at, c, x, y, r, z0, z1, top = c.paper) => {
      const ring = z => Array.from({ length: 48 }, (_, i) => at(x + r * Math.cos(i * Math.PI / 24), y + r / A * Math.sin(i * Math.PI / 24), z));
      const low = ring(z0), high = ring(z1), xs = low.map(q => q[0]), l = xs.indexOf(Math.min(...xs)), m = xs.indexOf(Math.max(...xs));
      const shape = q => { g.beginPath(); q.forEach(o => g.lineTo(...o)); g.closePath(); };
      shape(low); g.fillStyle = c.line; g.fill(); g.stroke();
      g.beginPath(); g.moveTo(...low[l]); g.lineTo(...high[l]); g.lineTo(...high[m]); g.lineTo(...low[m]); g.fill(); g.stroke();
      shape(high); g.fillStyle = top; g.fill(); g.stroke();
    };
    const A = .62;
    return {
      aspect: A, turn: -32, rise: .3, stretch: 1.16,
      sheets: [
        { id: 'board', name: 'Board', lift: 0, tag: [.04, .5, .01], solid(g, at, c) {
          box(g, at, c, .04, .1, .96, .9, 0, .018);
          for (const y of [.2, .76]) box(g, at, c, .2, y, .8, y + .05, .018, .05, c.ink2);
          box(g, at, c, .42, .4, .6, .6, .018, .035, c.ink); box(g, at, c, 0, .42, .1, .56, .018, .05, c.line);
        } },
        { id: 'driver', name: 'Driver', lift: .05, tag: [.3, .5, .007], solid(g, at, c) {
          box(g, at, c, .3, .26, .7, .74, 0, .014);
          for (let i = 0; i < 4; i++) drum(g, at, c, .58 - i * .065, .35, .013, .014, .035, c.accent);
          box(g, at, c, .36, .48, .54, .58, .014, .04, c.ink); box(g, at, c, .6, .46, .66, .64, .014, .06);
        } },
        { id: 'motor', name: 'Motor', lift: .11, tag: [.36, .56, .07], solid(g, at, c) {
          box(g, at, c, .28, .44, .72, .56, .13, .145);
          drum(g, at, c, .5, .5, .15, 0, .15); drum(g, at, c, .5, .5, .035, .15, .165); drum(g, at, c, .5, .5, .016, .165, .235, c.line);
        } },
        { id: 'sensor', name: 'Sensor', lift: .28, tag: [.4, .53, .12], solid(g, at, c) {
          drum(g, at, c, .5, .5, .06, 0, .03); box(g, at, c, .4, .5, .6, .53, .03, .17);
          const lens = (x, w) => { g.beginPath(); [[x, .07], [x + w, .07], [x + w, .11], [x, .11]].forEach(([u, z]) => g.lineTo(...at(u, .53, z))); g.closePath(); g.fillStyle = c.ink; g.fill(); };
          lens(.46, .09);
          g.save(); g.strokeStyle = c.accent; g.setLineDash([6, 5]); g.lineWidth = 2; g.beginPath(); g.moveTo(...at(.505, .53, .09)); g.lineTo(...at(.505, 1.12, .09)); g.stroke(); g.restore();
        } },
      ],
      async ready() {},
    };
  };

  document.querySelectorAll('.apart').forEach(root => {
    const scene = scenes[root.dataset.apart](root), { sheets, aspect } = scene, n = sheets.length;
    const canvas = root.querySelector('.ap-view'), slider = root.querySelector('.ap-pull input'), flat = root.querySelector('.ap-flat');
    const picks = [...root.querySelectorAll('.ap-list button')], texts = [...root.querySelectorAll('.ap-text > div')];
    const now = { open: 0, flat: 0, show: sheets.map(() => 1) }, want = { open: 0, flat: 0 };
    let sel = -1, c = colors(), ready = false, raf = 0, last = 0, faces = [], place = [];

    const layout = (w, h, labels) => {
      const a = scene.turn * Math.PI / 180, e = 1 - (1 - now.flat) ** 2, cos = Math.cos(a), sin = -Math.sin(a);
      const wide = cos + aspect * sin, rise = scene.rise || 0, tall = .5 * (sin + aspect * cos) + rise;
      const size = Math.min((w - 24 - labels) / wide, h * (scene.fill || .56) / tall), room = h - 36 - size * tall;
      const big = Math.min(w - 8, (h - 12) / aspect), W = mix(size, big, e), t = mix(a, 0, e), sq = mix(.5, 1, e);
      const ux = Math.cos(t), uy = Math.sin(t) * sq, vx = -Math.sin(t), vy = Math.cos(t) * sq;
      const wider = scene.stretch || 1, gap = Math.max(scene.rise ? 0 : 5, room / (n - 1) * now.open * wider) * (1 - e), mid = (n - 1) / 2;
      return sheets.map((s, i) => {
        const cx = w / 2 + labels / 2 * (1 - e), cy = h / 2 + (rise * W / 2 - (wider - 1) * room / 2 * now.open - (s.lift || 0) * W) * (1 - e) - (i - mid) * gap, ox = cx - W / 2 * (ux + aspect * vx), oy = cy - W / 2 * (uy + aspect * vy);
        return { W, ux, uy, vx, vy, ox, oy, gap, e, at: (u, v, z = 0) => [ox + W * (u * ux + v * aspect * vx), oy + W * (u * uy + v * aspect * vy - z * (1 - e))] };
      });
    };
    const draw = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(2, devicePixelRatio || 1), g = canvas.getContext('2d');
      if (!w || !ready) return;
      if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
      const labels = w < 520 ? 0 : 84;
      place = layout(w, h, labels); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
      sheets.forEach((s, i) => {
        const p = place[i], half = s.half ? .5 : 1, u0 = 0, show = now.show[i], own = sel === i;
        const outline = dy => { g.beginPath(); [[u0, 0], [u0 + half, 0], [u0 + half, 1], [u0, 1]].forEach(([u, v]) => { const [x, y] = p.at(u, v); g.lineTo(x, y + dy); }); g.closePath(); };
        if (show < .02) return;
        g.lineJoin = 'round'; g.lineWidth = own ? 2 : 1;
        if (s.solid) { g.globalAlpha = Math.max(show, .1); g.strokeStyle = own ? c.accent : c.ink; s.solid(g, p.at, c); } else {
        g.globalAlpha = show; g.fillStyle = c.line; if (p.e < .98) { outline(3); g.fill(); }
        g.fillStyle = c.paper; outline(0); g.fill();
        const f = faces[i] ??= scene.texture(s, c);
        g.save(); g.transform(p.W * p.ux / f.width, p.W * p.uy / f.width, p.W * aspect * p.vx / f.height, p.W * aspect * p.vy / f.height, p.ox, p.oy);
        g.imageSmoothingQuality = 'high'; g.drawImage(f, 0, 0); g.restore();
        g.globalAlpha = Math.max(show, .3 * (1 - p.e)); g.strokeStyle = own ? c.accent : c.ink2; outline(0); g.stroke();
        }
        g.globalAlpha = 1; if (show > .5 && scene.over) scene.over(g, s, p.at, c, p.e > .5);
        if (w >= 520 && now.open > .35) {
          const [x, y] = s.tag ? [labels, p.at(...s.tag)[1]] : p.at(0, 0); g.globalAlpha = (1 - p.e) * Math.min(1, (now.open - .35) * 3);
          g.font = `${own ? 600 : 500} 14px Geist, system-ui, sans-serif`; g.textAlign = 'right'; g.fillStyle = own ? c.accent : c.ink2; g.fillText(s.name, x - 10, y + 5);
          if (s.tag) { g.beginPath(); g.moveTo(x, y); g.lineTo(p.at(...s.tag)[0] - 6, y); g.strokeStyle = own ? c.accent : c.line; g.lineWidth = 1; g.stroke(); }
        }
        g.globalAlpha = 1;
      });
    };
    const goal = i => want.flat ? (sel < 0 ? (i === n - 1 ? 1 : 0) : i === sel ? 1 : 0) : sel < 0 || i <= sel ? 1 : .07;
    const step = t => {
      raf = 0; const k = still.matches ? 1 : 1 - Math.exp(-Math.min(50, t - last) / 110); last = t; let moving = false;
      const ease = (o, key, to) => { o[key] += (to - o[key]) * k; if (Math.abs(to - o[key]) < .003) o[key] = to; else moving = true; };
      ease(now, 'open', want.open); ease(now, 'flat', want.flat); sheets.forEach((_, i) => ease(now.show, i, goal(i)));
      draw(); if (moving) raf = requestAnimationFrame(step);
    };
    const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
    const select = i => {
      sel = i; const id = i < 0 ? 'all' : sheets[i].id;
      picks.forEach(b => b.setAttribute('aria-pressed', b.value === id)); texts.forEach(t => { t.hidden = t.dataset.sheet !== id; }); go();
    };
    const hit = e => {
      const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      for (let i = n - 1; i >= 0; i--) {
        if (now.show[i] < .5 || !place[i]) continue;
        const { W, ux, uy, vx, vy, ox, oy } = place[i], q = W * (ux * vy - uy * vx), u = ((x - ox) * vy - (y - oy) * vx) / q, v = ((y - oy) * ux - (x - ox) * uy) / q / aspect;
        if (u >= 0 && u <= (sheets[i].half ? .5 : 1) && v >= 0 && v <= 1) return i;
      }
      return -1;
    };
    picks.forEach(b => b.addEventListener('click', () => select(sheets.findIndex(s => s.id === b.value))));
    canvas.addEventListener('click', e => { if (!want.flat) { const i = hit(e); select(i === sel ? -1 : i); } });
    canvas.addEventListener('pointermove', e => { canvas.style.cursor = !want.flat && hit(e) >= 0 ? 'pointer' : ''; });
    slider.addEventListener('input', () => { want.open = slider.value / 100; go(); });
    flat.addEventListener('click', () => { want.flat = +!want.flat; flat.setAttribute('aria-pressed', !!want.flat); go(); });
    select(-1);
    const refresh = () => { c = colors(); faces = []; scene.recolor?.(); go(); };
    scene.start?.(fresh => { if (fresh) faces = []; go(); });
    // fetch the sheets just before they are needed, then open the stack once, as it arrives
    new IntersectionObserver(async ([e], io) => { if (!e.isIntersecting) return; io.disconnect(); try { await scene.ready(); } catch { root.classList.add('ap-failed'); return; } ready = true; go(); }, { rootMargin: '600px' }).observe(root);
    new IntersectionObserver(([e], io) => { if (!e.isIntersecting) return; io.disconnect(); if (!want.open) { want.open = 1; slider.value = 100; } go(); }, { threshold: .35 }).observe(canvas);
    addEventListener('resize', go);
    new MutationObserver(refresh).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', refresh);
  });

  // one view at a time; a link to #take-chip and the like opens the right one
  document.querySelectorAll('.ap-switch').forEach(bar => {
    const tabs = [...bar.querySelectorAll('button')], view = v => document.getElementById('take-' + v);
    const show = v => tabs.forEach(b => { b.setAttribute('aria-pressed', b.value === v); view(b.value).hidden = b.value !== v; });
    const follow = () => { const v = location.hash.replace('#take-', ''); if (tabs.some(b => b.value === v)) { show(v); view(v).scrollIntoView(); } };
    tabs.forEach(b => b.addEventListener('click', () => show(b.value)));
    show(tabs[0].value); addEventListener('hashchange', follow); follow();
  });
})();
