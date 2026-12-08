// Travel globe on the About page: visited countries in the accent colour, drag to turn.
(async () => {
  const canvas = document.getElementById('globe');
  if (!canvas) return;
  const VISITED = new Set(['Canada', 'Egypt', 'United States of America', 'Italy', 'Mexico', 'Spain', 'United Kingdom',
    'Dominican Rep.', 'Cuba', 'Turkey', 'Bahamas']);
  const DOTS = [[-63.05, 18.04]]; // Sint Maarten: too small for the map data, shown as a dot
  const css = getComputedStyle(document.body);
  const c = n => css.getPropertyValue(n).trim();
  const colors = { sea: c('--tint'), land: c('--line'), visited: c('--accent'), edge: c('--paper'), ink: c('--ink-2') };

  const world = await (await fetch('/assets/world.json')).json();
  const ctx = canvas.getContext('2d');
  const projection = d3.geoOrthographic().clipAngle(90).precision(0.5);
  const path = d3.geoPath(projection, ctx);
  const graticule = d3.geoGraticule10();
  let rotate = [30, -25]; // starts over the Atlantic: the Americas, Europe and Egypt in view

  function size() {
    const w = canvas.clientWidth, dpr = devicePixelRatio || 1;
    canvas.width = canvas.height = Math.round(w * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    projection.translate([w / 2, w / 2]).scale(w / 2 - 2);
    draw();
  }
  function draw() {
    const w = canvas.clientWidth;
    projection.rotate(rotate);
    ctx.clearRect(0, 0, w, w);
    ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = colors.sea; ctx.fill();
    ctx.beginPath(); path(graticule); ctx.strokeStyle = colors.land; ctx.lineWidth = 0.5; ctx.stroke();
    for (const f of world.features) {
      ctx.beginPath(); path(f);
      ctx.fillStyle = VISITED.has(f.properties.n) ? colors.visited : colors.land; ctx.fill();
      ctx.strokeStyle = colors.edge; ctx.lineWidth = 0.6; ctx.stroke();
    }
    for (const p of DOTS) {
      if (d3.geoDistance(p, projection.invert([w / 2, w / 2])) > Math.PI / 2) continue;
      const [x, y] = projection(p);
      ctx.beginPath(); ctx.arc(x, y, 4, 0, 2 * Math.PI); ctx.fillStyle = colors.visited; ctx.fill();
      ctx.strokeStyle = colors.edge; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }

  // Drag (mouse or touch) and arrow keys turn the globe.
  let start = null;
  canvas.addEventListener('pointerdown', e => { start = [e.clientX, e.clientY, ...rotate]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!start) return;
    const k = 180 / canvas.clientWidth;
    rotate = [start[2] + (e.clientX - start[0]) * k, Math.max(-80, Math.min(80, start[3] - (e.clientY - start[1]) * k))];
    draw();
  });
  canvas.addEventListener('pointerup', () => { start = null; });
  canvas.addEventListener('pointercancel', () => { start = null; });
  canvas.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
    if (!d) return;
    e.preventDefault();
    rotate = [rotate[0] - d[0], Math.max(-80, Math.min(80, rotate[1] + d[1]))];
    draw();
  });

  new ResizeObserver(size).observe(canvas);
})();
