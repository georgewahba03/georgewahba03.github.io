/**
 * Package: an FPGA package taken apart into its three layers, the substrate
 * with its ring of pads, the die with its grid of logic tiles, and the lid
 * with its pin-one dot. The pointer's x opens the stack on a spring; its y
 * picks a layer, which takes the bright edge. At rest the stack sits a little
 * open and the pin-one dot is the bright mark. The slider is the widest gap.
 *
 * The pattern: scrub and pick. A spring for the gap, a choice tested against
 * the target pose (never the pose on screen), dashed drops behind the lid.
 */
const {
  Cam, clamp, extremes, facing, fit, lerp, prism, proj, rings, seg, spring, stepS,
  flatDot, mk, place, pointer, put, register, disposer, solid,
} = HL;

const SUB = 128, SUBH = 4, DIE = 58, DIEH = 3, LID = 92, LIDH = 6;
const REST = 16, MIN = 4, WIDEST = 40, C0 = SUB / 2;
const NAMES = ["base", "silicon chip", "lid"];

/** The base height of each layer when the gap is g. */
const bases = (g) => [0, SUBH + g, SUBH + g + DIEH + g];
const HEIGHT = [SUBH, DIEH, LIDH];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let widest = value;

  // Fitted to the stack at the slider's widest gap, so nothing leaves the frame.
  const C = Cam(45, 0.5, 1.52);
  const tall = bases(WIDEST)[2] + LIDH;
  fit(C, [[0, 0, 0], [SUB, SUB, 0], [SUB, 0, 0], [0, SUB, 0], [C0 - LID / 2, C0 - LID / 2, tall], [C0 + LID / 2, C0 + LID / 2, tall]], 200, 166);
  const P = proj(C), front = facing(C);
  const square = (s, r, b) => rings(C0 - s / 2, C0 - s / 2, C0 + s / 2, C0 + s / 2, r, b);
  const shapes = [square(SUB, 7, 1.8), square(DIE, 3, 1), square(LID, 8, 2.2)];

  const g = mk("g", {}, svg);
  const sub = solid(g);
  put(sub, prism(P, front, shapes[0][0], shapes[0][1], 0, SUBH));

  // Pads round the substrate's rim: they never move.
  const pads = [];
  for (let side = 0; side < 4; side++) for (let k = 0; k < 5; k++) {
    const t = 26 + k * 19, e = 8;
    const xy = [[t, e], [SUB - e, t], [SUB - t, SUB - e], [e, SUB - t]][side];
    const d = flatDot(g, C, 0.7, "dot off");
    place(d, P(xy[0], xy[1], SUBH));
    pads.push(d);
  }

  // Dashed drops from the lid's left and right edges to the substrate, painted before the die and lid.
  const drops = mk("path", { class: "dash nf" }, g);
  const ends = extremes(P, shapes[2][0]).slice(0, 2);

  const die = solid(g), tiles = [];
  for (let k = 0; k < 25; k++) tiles.push(flatDot(g, C, 0.75, "dot off"));
  const lid = solid(g);
  const pin = flatDot(g, C, 1.1, "dot");
  const solids = [sub, die, lid];

  const gap = spring(REST, { eps: 0.02 });
  let drawn = NaN, pick = -1;

  function draw() {
    if (gap.x === drawn) return;
    drawn = gap.x;
    const z = bases(gap.x);
    put(die, prism(P, front, shapes[1][0], shapes[1][1], z[1], z[1] + DIEH));
    put(lid, prism(P, front, shapes[2][0], shapes[2][1], z[2], z[2] + LIDH));
    tiles.forEach((el, k) => place(el, P(C0 + ((k % 5) - 2) * 9, C0 + (Math.floor(k / 5) - 2) * 9, z[1] + DIEH)));
    place(pin, P(C0 + LID / 2 - 11, C0 - LID / 2 + 11, z[2] + LIDH));
    drops.setAttribute("d", ends.map((q) => seg(P(q.u, q.v, z[2]), P(q.u, q.v, SUBH))).join(""));
  }

  const B = register(stage, (dt) => {
    const moving = stepS(gap, dt);
    draw();
    return moving;
  });
  bag.add(B.unregister);
  draw();

  /** The layer whose middle, in the target pose, sits nearest the pointer's height on screen; -1 when none is near. */
  function layerAt(y) {
    const z = bases(gap.t);
    let best = -1, dist = 34;
    for (let i = 0; i < 3; i++) {
      const d = Math.abs(P(C0, C0, z[i] + HEIGHT[i] / 2)[1] - y);
      if (d < dist) { dist = d; best = i; }
    }
    return best;
  }

  function choose(i) {
    pick = i;
    solids.forEach((s, k) => s.sil.classList.toggle("hi", k === i));
    pin.setAttribute("class", i === -1 || i === 2 ? "dot" : "dot m");
    tiles.forEach((el) => el.setAttribute("class", i === 1 ? "dot" : "dot off"));
    pads.forEach((el) => el.setAttribute("class", i === 0 ? "dot" : "dot off"));
    read.textContent = i < 0 ? "rest" : NAMES[i];
  }

  bag.add(pointer(stage, {
    move: (p) => {
      gap.t = lerp(MIN, widest, clamp((p[0] - 90) / 220, 0, 1));
      const i = layerAt(p[1]);
      if (i !== pick) choose(i);
      B.wake();
    },
    leave: () => { gap.t = REST; choose(-1); B.wake(); },
  }));
  choose(-1);
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { widest = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "package",
  means: "A chip package opens into substrate, die and lid as the pointer moves across; height picks the layer.",
  rules: [1, 4, 5, 8],
  range: [20, 30, 40],
  tour: [[160, 210], [250, 160], [300, 105], null],
  mount,
});
