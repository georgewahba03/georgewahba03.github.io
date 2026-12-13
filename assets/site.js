// Header border once the page scrolls, the phone menu, and the MIPS datapath demo.
(() => {
  const header = document.querySelector('.site-header');
  const onScroll = () => header.classList.toggle('is-stuck', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const btn = document.querySelector('.menu-btn');
  const nav = document.getElementById('site-nav');
  const setMenu = open => {
    btn.setAttribute('aria-expanded', open);
    btn.querySelector('.label').textContent = open ? 'Close' : 'Menu';
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
  };
  btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); btn.focus(); } });
  matchMedia('(min-width: 761px)').addEventListener('change', e => e.matches && setMenu(false));

  const dp = document.getElementById('datapath');
  if (!dp) return;
  const stages = [...dp.querySelectorAll('.dp-stage')];
  const wires = [...dp.querySelectorAll('.dp-wire')];
  const instrs = [
    { name: 'add $t0, $s1, $s2', steps: ['PC → IM[PC]', 'Read $s1, $s2; Decode', 'ALU: $s1 + $s2', '— (no mem)', 'Write $t0'] },
    { name: 'lw $t1, 0($s3)',    steps: ['PC → IM[PC]', 'Read $s3; offset=0', 'ALU: $s3 + 0', 'Mem[$s3+0] → MDR', 'MDR → $t1'] },
    { name: 'sw $t2, 4($s4)',    steps: ['PC → IM[PC]', 'Read $s4, $t2', 'ALU: $s4 + 4', '$t2 → Mem[$s4+4]', '— (no WB)'] },
    { name: 'beq $s1, $s2, L1',  steps: ['PC → IM[PC]', 'Read $s1, $s2', 'ALU: $s1 - $s2; Z?', 'Update PC if Z=1', '— (no WB)'] },
  ];
  const $ = id => document.getElementById(id);
  const play = $('dpPlay');
  let cycle = 0, instr = 0, timer = null;

  const render = () => {
    const active = cycle - 1; // cycle 1 = IF
    stages.forEach((s, i) => s.classList.toggle('on', i === active));
    wires.forEach((w, i) => w.classList.toggle('on', i === active - 1));
    $('dpInstr').textContent = instrs[instr].name;
    $('dpCycle').textContent = cycle;
    $('dpStepText').textContent = cycle === 0 ? 'Press Step to fetch the instruction.' : instrs[instr].steps[cycle - 1];
    $('dpStep').disabled = cycle >= 5;
  };
  const stop = () => { clearInterval(timer); timer = null; play.setAttribute('aria-pressed', 'false'); play.textContent = 'Play'; };
  const step = () => { if (cycle < 5) { cycle++; render(); } if (cycle >= 5) stop(); };

  $('dpStep').addEventListener('click', () => { stop(); step(); });
  $('dpNext').addEventListener('click', () => { stop(); cycle = 0; instr = (instr + 1) % instrs.length; render(); });
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (cycle >= 5) cycle = 0;
    play.setAttribute('aria-pressed', 'true'); play.textContent = 'Pause';
    step(); timer = setInterval(step, 900);
  });
  render();
})();

// Song previews. One shared Audio element: browsers only allow sound after a click or tap,
// and reusing the element a click unlocked lets later hovers play (Safari included).
(() => {
  const covers = document.querySelectorAll('.cover[data-src]');
  if (!covers.length) return;
  const audio = new Audio();
  audio.volume = 0.6;
  let cur = null;
  const stop = () => {
    audio.pause();
    if (cur) cur.setAttribute('aria-pressed', 'false');
    cur = null;
  };
  const play = b => {
    stop();
    cur = b;
    b.setAttribute('aria-pressed', 'true');
    audio.muted = false;
    audio.src = b.dataset.src;
    // Browsers refuse sound until the visitor clicks, taps or types somewhere on the page; say so on the cover.
    audio.play().then(() => b.classList.remove('needs-click'))
      .catch(() => { if (cur === b) { stop(); b.classList.add('needs-click'); } });
  };
  // The first click, tap or key press anywhere on the page unlocks the shared player with a silent clip,
  // so hovering works afterwards without clicking a cover first.
  const SILENT = 'data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
  const unlock = e => {
    document.removeEventListener('pointerdown', unlock, true);
    document.removeEventListener('keydown', unlock, true);
    if (cur || e.target.closest?.('.cover')) return; // a cover click plays for real
    audio.muted = true;
    audio.src = SILENT;
    audio.play().then(() => { if (!cur) audio.pause(); }).catch(() => {});
    covers.forEach(c => c.classList.remove('needs-click'));
  };
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('keydown', unlock, true);
  audio.addEventListener('ended', stop);
  covers.forEach(b => {
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && cur !== b) play(b); });
    b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && cur === b) stop(); });
    b.addEventListener('click', () => (cur === b ? stop() : play(b)));
  });
})();

// Cursor spotlight on the dark engineering pages (mouse only).
if (document.body.classList.contains('theme-eng') && matchMedia('(hover: hover)').matches) {
  const spot = document.createElement('div');
  spot.className = 'spotlight';
  document.body.append(spot);
  addEventListener('pointermove', e => {
    spot.style.setProperty('--mx', `${e.clientX}px`);
    spot.style.setProperty('--my', `${e.clientY}px`);
  }, { passive: true });
}

// Section index: underline the section currently in view.
(() => {
  const links = [...document.querySelectorAll('.page-index a')];
  if (!links.length) return;
  const byId = new Map(links.map(a => [a.hash.slice(1), a]));
  const seen = new Set();
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => (e.isIntersecting ? seen.add(e.target.id) : seen.delete(e.target.id)));
    const first = [...byId.keys()].find(id => seen.has(id));
    if (!first) return;
    const cur = byId.get(first);
    links.forEach(a => a.setAttribute('aria-current', String(a === cur)));
    cur.parentElement.parentElement.scrollLeft = cur.offsetLeft - 20; // keep the active item visible on phones
  }, { rootMargin: '-30% 0px -60% 0px' }); // the band 30-40% down the screen decides
  byId.forEach((a, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
})();
