/**
 * Casebook: an open casebook, nine leaves on one spine between two covers,
 * with a ribbon bookmark lying out past the foot of the pages. Where the
 * pointer sits across the book picks a leaf, which stands up; the leaves
 * before it fall to the left and the ones after it to the right, staggered
 * outwards from it. At rest the book lies open with one leaf mid-turn and the
 * ribbon is the bright mark. The slider is the stagger, in ms.
 *
 * The pattern: one of many. Tweens on the 700ms lift curve, a stagger by
 * distance, a pick on the ground plane, and leaves repainted far to near.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 9, W = 66, L = 92, Z = 3, FAN = 1.3, LEFT = 176, RIGHT = 4, TURN = 5, MID = 124;
const flat = (i, a) => (i < a ? LEFT - i * FAN : RIGHT + (N - 1 - i) * FAN);
const restAngle = (i) => (i === TURN ? MID : flat(i, TURN));
const LEAF = rrect(0, 0, W, L, 3, 4);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;

  // Fitted to the open book with a leaf standing and the ribbon out, so no pose leaves the frame.
  const C = Cam(45, 0.5, 1.58);
  fit(C, [[-W - 4, -3, 0], [W + 4, L + 3, 0], [-W - 4, L + 3, 0], [W + 4, -3, 0], [0, 0, Z + W], [0, L, Z + W], [12, L + 18, Z]], 200, 172);
  const P = proj(C), front = facing(C);

  /** A point on a leaf at angle th degrees round the spine: u across the page, v along it. */
  const on = (th, u, v) => P(u * Math.cos(rad(th)), v, Z + u * Math.sin(rad(th)));

  const g = mk("g", {}, svg);
  const cover = (x0, x1) => { const [r, i] = rings(x0, -3, x1, L + 3, 4, 1.2); put(solid(g), prism(P, front, r, i, 0, Z - 0.8)); };
  cover(-W - 4, -1);
  const [sr, si] = rings(-1.6, -3, 1.6, L + 3, 1.5, 0.5);
  put(solid(g), prism(P, front, sr, si, 0, Z));
  cover(1, W + 4);

  // The ribbon lies between the pages on the right and out past their foot; leaves painted after it cover its upper end.
  const rib = [[3, L - 34], [8, L - 34], [12, L + 18], [9.6, L + 14], [7, L + 19]].map(([x, y]) => P(x, y, Z));
  const ribbon = mk("path", { d: poly(rib), class: "sil hi" }, g);

  const leaves = [];
  for (let i = 0; i < N; i++) {
    const grp = mk("g", {}, g);
    const face = mk("path", { class: "sil" }, grp), lines = mk("path", { class: "nf lo" }, grp);
    leaves.push({ i, grp, face, lines, a: tween(restAngle(i)), drawn: NaN });
  }

  function drawLeaf(lf, th) {
    if (th === lf.drawn) return;
    lf.drawn = th;
    lf.face.setAttribute("d", poly(LEAF.map((q) => on(th, q.u, q.v))));
    // two columns of type, as dim rules: no words in the drawing
    let d = "";
    for (const v of [16, 24, 32, 40, 48, 56, 64, 72]) d += seg(on(th, 8, v), on(th, W / 2 - 3, v)) + seg(on(th, W / 2 + 3, v), on(th, W - 8, v));
    lf.lines.setAttribute("d", d);
  }

  let order = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    const th = leaves.map((lf) => tval(lf.a, now));
    leaves.forEach((lf, i) => { drawLeaf(lf, th[i]); if (!tdone(lf.a, now)) moving = true; });
    // far to near: a leaf lying left reaches away from the viewer, so the largest angle paints first
    const byDepth = leaves.slice().sort((p, q) => th[q.i] - th[p.i]);
    const key = byDepth.map((lf) => lf.i).join();
    if (key !== order) { order = key; byDepth.forEach((lf) => g.appendChild(lf.grp)); }
    return moving;
  });
  bag.add(B.unregister);

  let act = -1;
  /** The leaf picked by where the pointer lands on the ground plane, which never moves; -1 off the book. */
  function hit(p) {
    const [x, y] = unproj(C, p[0], p[1], Z);
    if (Math.abs(x) > W + 14 || y < -14 || y > L + 22) return -1;
    return clamp(Math.round(((W - x) / (2 * W)) * (N - 1)), 0, N - 1);
  }

  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    leaves.forEach((lf, i) => {
      const th = a < 0 ? restAngle(i) : i === a ? 90 : flat(i, a);
      tset(lf.a, th, now, Math.abs(i - from) * stag);
      lf.face.classList.toggle("hi", i === a);
    });
    ribbon.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : "p " + String(a + 1).padStart(2, "0");
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { stag = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "casebook",
  means: "An open casebook: the leaf under the pointer stands up, and the pages before and after it fall away in turn.",
  rules: [1, 2, 5, 10],
  range: [0, 40, 90],
  tour: [[270, 175], [200, 160], [130, 150], null],
  mount,
});
