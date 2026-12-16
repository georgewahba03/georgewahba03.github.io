// Travel globe on the About page: visited countries in the accent colour, drag to turn.
(async () => {
  const canvas = document.getElementById('globe');
  if (!canvas) return;
  const VISITED = new Set(['Canada', 'Egypt', 'United States of America', 'Italy', 'Mexico', 'Spain', 'United Kingdom',
    'Dominican Rep.', 'Cuba', 'Turkey', 'Bahamas', 'United Arab Emirates', 'Panama', 'Israel', 'Palestine']);
  const DOTS = [[-63.05, 18.04]]; // Sint Maarten: too small for the map data, shown as a dot
  const NAMES = { 'United States of America': 'United States', 'Dominican Rep.': 'Dominican Republic', 'Dem. Rep. Congo': 'DR Congo',
    'Central African Rep.': 'Central African Republic', 'Bosnia and Herz.': 'Bosnia and Herzegovina', 'S. Sudan': 'South Sudan',
    'Eq. Guinea': 'Equatorial Guinea', 'W. Sahara': 'Western Sahara', 'Solomon Is.': 'Solomon Islands', 'Falkland Is.': 'Falkland Islands',
    'Fr. S. Antarctic Lands': 'French Southern Lands', 'N. Cyprus': 'Northern Cyprus' };
  const css = getComputedStyle(document.body);
  const c = n => css.getPropertyValue(n).trim();
  const colors = { sea: c('--tint'), land: c('--line'), visited: c('--accent'), edge: c('--paper'), ink: c('--ink-2') };
  addEventListener('themechange', () => { // re-read the palette when the light/dark toggle changes it
    const cs = getComputedStyle(document.body);
    Object.assign(colors, { sea: cs.getPropertyValue('--tint').trim(), land: cs.getPropertyValue('--line').trim(), visited: cs.getPropertyValue('--accent').trim(), edge: cs.getPropertyValue('--paper').trim(), ink: cs.getPropertyValue('--ink-2').trim() });
    draw();
  });

  const world = await (await fetch('/assets/world.json')).json();
  const ctx = canvas.getContext('2d');
  const projection = d3.geoOrthographic().clipAngle(90).precision(0.5);
  const path = d3.geoPath(projection, ctx);
  const graticule = d3.geoGraticule10();
  let rotate = [30, -25]; // starts over the Atlantic: the Americas, Europe and Egypt in view
  // One line per country, shown when a visitor clicks it, e.g. 'Egypt': 'Cairo and Alexandria, 2019'.
  const NOTES = {};
  // Countries with a photo album: a polaroid of the first photo is pinned to the country, and clicking opens the album.
  const pins = {};
  for (const btn of document.querySelectorAll('.album-btn[data-album]')) {
    const dot = btn.dataset.album === 'sint maarten'; // too small for the map data, so it pins to the dot
    const f = dot ? 'dot' : world.features.find(f => f.properties.n.toLowerCase() === btn.dataset.album);
    if (!f) continue;
    const im = new Image();
    im.onload = () => draw();
    im.src = btn.querySelector('img').src;
    pins[dot ? 'Sint Maarten' : f.properties.n] = { btn, f, im, centre: dot ? DOTS[0] : d3.geoCentroid(f), box: null };
  }
  const pinList = Object.values(pins);
  const pinOf = hit => hit && pins[hit === 'dot' ? 'Sint Maarten' : hit.properties.n];
  let asked = null; // touch: the pin whose "see the photos?" question is showing, so a second tap opens it
  // Shown and named as one area with no line between them (the map's border there is disputed);
  // each still has its own album, opened from its pin.
  const JOINT = new Set(['Israel', 'Palestine']);
  let pinHit = null, hoverPin = null; // the pin under the pointer, and the one being previewed
  let hover = null; // feature or 'dot' under the pointer
  const tip = document.createElement('p');
  tip.className = 'globe-tip';
  tip.hidden = true;
  canvas.after(tip);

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
      ctx.strokeStyle = JOINT.has(f.properties.n) ? ctx.fillStyle : colors.edge; ctx.lineWidth = 0.6; ctx.stroke();
    }
    if (hover && hover !== 'dot' && !JOINT.has(hover.properties.n)) {
      ctx.beginPath(); path(hover); ctx.strokeStyle = colors.ink; ctx.lineWidth = 1.5; ctx.stroke();
    }
    for (const p of DOTS) {
      if (d3.geoDistance(p, projection.invert([w / 2, w / 2])) > Math.PI / 2) continue;
      const [x, y] = projection(p);
      ctx.beginPath(); ctx.arc(x, y, 4, 0, 2 * Math.PI); ctx.fillStyle = colors.visited; ctx.fill();
      ctx.strokeStyle = colors.edge; ctx.lineWidth = 1.5; ctx.stroke();
    }
    const centre = projection.invert([w / 2, w / 2]);
    // Lay the photos out at their base size first, nudging sideways any that would overlap a pin already placed
    // (Turkey, Egypt and Israel/Palestine sit close together), then draw with the stalk angled back to the country.
    const B = 28, placed = [];
    for (const p of pinList) {
      p.box = null;
      if (d3.geoDistance(p.centre, centre) > Math.PI / 2 - 0.3) continue; // on the far side, or too close to the edge to read
      const [x, y] = projection(p.centre), top = y - 12 - B - 7;
      const clear = px => placed.every(b => px - B / 2 - 4 > b[2] + 2 || px + B / 2 + 4 < b[0] - 2 || top > b[3] + 2 || top + B + 11 < b[1] - 2);
      let px = x;
      for (const d of [0, 1, -1, 2, -2, 3, -3]) if (clear(x + d * (B + 12))) { px = x + d * (B + 12); break; }
      p.box = [px - B / 2 - 4, top, px + B / 2 + 4, top + B + 11];
      placed.push(p.box);
      p.at = [x, y, px];
    }
    for (const p of pinList) {
      if (!p.box) continue;
      const [x, y, px] = p.at, s = hoverPin === p ? 34 : B, cy = y - 12 - B / 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(px, cy + B / 2); ctx.strokeStyle = colors.ink; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 3, 0, 2 * Math.PI); ctx.fillStyle = colors.ink; ctx.fill();
      ctx.save(); ctx.translate(px, cy); ctx.rotate(-0.12);
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      ctx.fillStyle = '#fff'; ctx.fillRect(-s / 2 - 3, -s / 2 - 3, s + 6, s + 9);
      ctx.shadowColor = 'transparent';
      if (p.im.naturalWidth) ctx.drawImage(p.im, -s / 2, -s / 2, s, s);
      ctx.restore();
    }
  }

  // What is under the pointer: the Sint Maarten dot, a country, or nothing (sea or off the globe).
  function pick(e) {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, w = canvas.clientWidth;
    pinHit = pinList.find(p => p.box && x >= p.box[0] && x <= p.box[2] && y >= p.box[1] && y <= p.box[3]) || null;
    if (pinHit) return pinHit.f;
    if (Math.hypot(x - w / 2, y - w / 2) > w / 2 - 2) return null;
    for (const p of DOTS) {
      const [dx, dy] = projection(p);
      if (d3.geoDistance(p, projection.invert([w / 2, w / 2])) < Math.PI / 2 && Math.hypot(x - dx, y - dy) < 9) return 'dot';
    }
    const ll = projection.invert([x, y]);
    return world.features.find(f => d3.geoContains(f, ll)) || null;
  }
  // The album a hit opens: its pin, or the country's own album, except in the joint area where only the pins open albums.
  const pinFor = hit => pinHit || (hit && hit !== 'dot' && JOINT.has(hit.properties.n) ? null : pinOf(hit));
  function showTip(e, force) {
    const hit = force ? force.f : pick(e), pin = force || pinFor(hit);
    if (hit !== hover || pin !== hoverPin) { hover = hit; hoverPin = pin; draw(); }
    if (!hit) { tip.hidden = true; return; }
    const name = hit === 'dot' ? 'Sint Maarten' : !pin && JOINT.has(hit.properties.n) ? 'Israel and Palestine' : NAMES[hit.properties.n] || hit.properties.n;
    const been = hit === 'dot' || VISITED.has(hit.properties.n);
    tip.classList.toggle('been', been);
    tip.classList.toggle('postcard', !!pin);
    if (pin) {
      const touch = e.pointerType !== 'mouse';
      tip.innerHTML = `<img src="${pin.im.src}" alt="" width="44" height="44"><span><strong>${name}</strong> Want to see the photos?<small>${touch ? 'Tap again to open' : 'Click to open'}</small></span>`;
      asked = touch ? pin : null;
    } else {
      tip.textContent = been ? `${name} \u00b7 visited${NOTES[name] ? ` \u00b7 ${NOTES[name]}` : ''}` : name;
    }
    const pr = tip.parentElement.getBoundingClientRect();
    tip.style.left = `${e.clientX - pr.left}px`;
    tip.style.top = `${e.clientY - pr.top}px`;
    tip.hidden = false;
  }
  // Clicking a visited country turns the globe to centre it and pins its label there.
  function spinTo(hit, then, pin) {
    const [lon, lat] = hit === 'dot' ? DOTS[0] : d3.geoCentroid(hit);
    const from = rotate.slice(), dLon = ((-lon - from[0] + 540) % 360) - 180, toLat = Math.max(-80, Math.min(80, -lat));
    const dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700, t0 = performance.now();
    const tick = now => {
      const k = dur ? Math.min((now - t0) / dur, 1) : 1, e = 1 - Math.pow(1 - k, 3);
      rotate = [from[0] + dLon * e, from[1] + (toLat - from[1]) * e];
      draw();
      if (k < 1) return requestAnimationFrame(tick);
      const w = canvas.clientWidth;
      showTip({ clientX: canvas.getBoundingClientRect().left + w / 2, clientY: canvas.getBoundingClientRect().top + w / 2, pointerType: then ? 'mouse' : 'touch' }, pin);
      if (then) then();
    };
    requestAnimationFrame(tick);
  }
  function hideTip() { tip.hidden = true; asked = null; if (hover || hoverPin) { hover = hoverPin = null; draw(); } }
  // The photo grows out of the postcard's thumbnail into the lightbox (site.js listens for album:open).
  const openPhotos = pin => pin.btn.dispatchEvent(new CustomEvent('album:open', { detail: { from: tip.querySelector('img') } }));

  // Drag (mouse or touch) and arrow keys turn the globe. Hovering, or tapping without dragging, names a country.
  let start = null, moved = false;
  canvas.addEventListener('pointerdown', e => { start = [e.clientX, e.clientY, ...rotate]; moved = false; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!start) { if (e.pointerType === 'mouse') showTip(e); return; }
    if (Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 4) { moved = true; hideTip(); }
    if (!moved) return;
    const k = 180 / canvas.clientWidth;
    rotate = [start[2] + (e.clientX - start[0]) * k, Math.max(-80, Math.min(80, start[3] - (e.clientY - start[1]) * k))];
    draw();
  });
  canvas.addEventListener('pointerup', e => {
    start = null;
    if (moved && e.pointerType !== 'mouse') return;
    const hit = pick(e);
    const pin = !moved && pinFor(hit);
    if (pin && (e.pointerType === 'mouse' || asked === pin)) spinTo(hit, () => openPhotos(pin), pin);
    else if (!moved && hit && (hit === 'dot' || VISITED.has(hit.properties.n))) spinTo(hit, null, pin || null);
    else showTip(e);
  });
  canvas.addEventListener('pointerleave', e => { if (!start && e.pointerType === 'mouse') hideTip(); });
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
