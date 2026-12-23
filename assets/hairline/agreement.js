/**
 * Agreement: a small device lying slightly taken apart, its five layers from
 * the bottom up being the case, the circuit board, the battery, a signed
 * sheet and the screen. At rest the sheet sticks out of the stack and is the
 * one bright edge: the agreement is a part of the product. The pointer's
 * height picks a layer, which slides out of the stack on the long ease while
 * the layers above it lift, staggered outwards from it. The slider is how
 * far the chosen layer slides.
 *
 * The pattern: one of many, by height. Picks tested against the rest pose,
 * tweens on the 700ms curve, a stagger by distance, and layers painted
 * bottom to top so a slid layer always passes behind the ones above it.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const L = 112, W = 62, OPEN = 10, PEEK = 30, STEP = 40, NAMES = ["case", "board", "battery", "agreement", "screen"];
// Each layer: its footprint [x0, y0, x1, y1, radius, crease inset], its thickness, and its resting base height (uneven gaps).
const LAYERS = [
  { f: [0, 0, L, W, 12, 2.5], h: 7, z: 0 },
  { f: [5, 5, L - 5, W - 5, 5, 1], h: 2, z: 16 },
  { f: [34, 10, L - 12, W - 10, 4, 1.2], h: 5, z: 25 },
  { f: [6, 4, L - 6, W - 4, 1.5, 0.6], h: 0.8, z: 38 },
  { f: [0, 0, L, W, 12, 2.5], h: 4, z: 49.8 },
];
const SHEET = 3, restSlide = (i) => (i === SHEET ? PEEK : 0);

/** An open polyline through screen points. */
const line = (pts) => pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let slide = value;

  // Fitted to the stack fully lifted with a layer slid out at the slider's far end, so no pose leaves the frame.
  const C = Cam(45, 0.5, 1.5), FAR = 60, top = LAYERS[4].z + OPEN + LAYERS[4].h;
  fit(C, [[0, 0, 0], [L, 0, 0], [0, W, 0], [L, W, 0], [0, -FAR, LAYERS[1].z], [L, -FAR, LAYERS[1].z], [0, -FAR, top], [L, -FAR, top], [L, W, top], [0, 0, top]], 212, 168);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const layers = LAYERS.map((spec, i) => {
    const grp = mk("g", {}, g), body = solid(grp), marks = [];
    return { spec, grp, body, marks, s: tween(restSlide(i)), z: tween(spec.z), drawn: "" };
  });

  // What each layer really has on it: a chip and connector pads, battery terminals, lines of text and a signature, the screen's edge.
  const [board, batt, sheet, screen] = [layers[1], layers[2], layers[3], layers[4]];
  const chip = solid(board.grp), pads = [];
  for (let k = 0; k < 6; k++) pads.push(flatDot(board.grp, C, 0.8, "dot off"));
  const terms = [flatDot(batt.grp, C, 0.9, "dot off"), flatDot(batt.grp, C, 0.9, "dot off")];
  const text = mk("path", { class: "nf lo" }, sheet.grp), sign = mk("path", { class: "nf lo" }, sheet.grp);
  const glass = mk("path", { class: "nf lo" }, screen.grp);

  function draw(ly, s, z) {
    const key = s.toFixed(2) + "," + z.toFixed(2);
    if (key === ly.drawn) return;
    ly.drawn = key;
    const [x0, y0, x1, y1, r, b] = ly.spec.f, zt = z + ly.spec.h;
    const [ring, inner] = rings(x0, y0 - s, x1, y1 - s, r, b);
    put(ly.body, prism(P, front, ring, inner, z, zt));
    const at = (x, y) => P(x, y - s, zt);
    if (ly === board) {
      const [cr, ci] = rings(44, 18 - s, 64, 38 - s, 2, 0.8);
      put(chip, prism(P, front, cr, ci, zt, zt + 2.5));
      pads.forEach((d, k) => place(d, at(16 + k * 7, W - 11)));
    } else if (ly === batt) {
      place(terms[0], at(L - 18, W / 2 - 6)); place(terms[1], at(L - 18, W / 2 + 6));
    } else if (ly === sheet) {
      let d = "";
      for (const x of [16, 23, 30, 37, 44, 51, 58, 65, 72]) d += seg(at(x, 11), at(x, x % 2 ? W - 16 : W - 11));
      text.setAttribute("d", d);
      // a signature over its line, near the foot of the page
      const curl = [[91, 9], [84, 12], [92, 15], [83, 19], [91, 22], [85, 26], [90, 29], [87, 33]];
      sign.setAttribute("d", seg(at(94, 7), at(94, 34)) + line(curl.map(([x, y]) => at(x, y))));
    } else if (ly === screen) {
      glass.setAttribute("d", line(rrect(6, 6, L - 6, W - 6, 8, 4).concat([{ u: 6, v: 14 }]).map((q) => at(q.u, q.v))));
    }
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    layers.forEach((ly) => {
      draw(ly, tval(ly.s, now), tval(ly.z, now));
      if (!tdone(ly.s, now) || !tdone(ly.z, now)) moving = true;
    });
    return moving;
  });
  bag.add(B.unregister);

  // The pick reads fixed bands: each layer's middle in the rest pose, never the pose on screen.
  const mid = LAYERS.map((sp) => P(L / 2, W / 2, sp.z + sp.h / 2));
  const xs = [P(0, W, 0)[0], P(L, -FAR, 0)[0]];
  function layerAt(p) {
    if (p[0] < xs[0] - 10 || p[0] > xs[1] + 10) return -1;
    let best = -1, dist = 22;
    mid.forEach((m, i) => { const d = Math.abs(m[1] - p[1]); if (d < dist) { dist = d; best = i; } });
    return best;
  }

  let act = -2;
  function choose(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : SHEET;
    act = a;
    layers.forEach((ly, i) => {
      const s = a < 0 ? restSlide(i) : i === a ? clamp(slide, 0, FAR) : 0;
      const z = ly.spec.z + (a >= 0 && i > a ? OPEN : 0);
      const delay = Math.abs(i - from) * STEP;
      tset(ly.s, s, now, delay); tset(ly.z, z, now, delay);
      ly.body.sil.classList.toggle("hi", a < 0 ? i === SHEET : i === a);
    });
    pads.forEach((d) => d.setAttribute("class", a === 1 ? "dot" : "dot off"));
    terms.forEach((d) => d.setAttribute("class", a === 2 ? "dot" : "dot off"));
    read.textContent = a < 0 ? "rest" : NAMES[a];
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => choose(layerAt(p)), leave: () => choose(-1) }));
  choose(-1);
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { slide = v; if (act >= 0) { const a = act; act = -2; choose(a); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "agreement",
  means: "A device taken apart: the layer under the pointer slides out, and the signed sheet inside is one of its parts.",
  rules: [1, 2, 5, 6],
  range: [30, 45, 60],
  tour: [[220, 175], [220, 203], [220, 158], null],
  mount,
});
