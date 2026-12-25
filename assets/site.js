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

// Segmented buttons: one pressed at a time; returns the pressed button's data value to a callback.
const segment = (group, key, onChange) => {
  const btns = [...group.querySelectorAll('button')];
  btns.forEach(b => b.addEventListener('click', () => {
    btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    onChange(b.dataset[key]);
  }));
};

// One-pedal driving demo (Automotive). Simplified: values are each motor's share of its own maximum.
(() => {
  const ev = document.getElementById('ev');
  if (!ev) return;
  const COAST = 25; // pedal % where the car neither drives nor regenerates
  const pedal = document.getElementById('evPedal');
  const state = document.getElementById('evState');
  const meter = axle => ev.querySelector(`.ev-meter[data-axle="${axle}"]`);
  let mode = 'rwd';
  const pct = v => `${Math.round(Math.abs(v) * 100)}%`;
  function split(p) {
    if (p > COAST) {
      const d = (p - COAST) / (100 - COAST);
      if (mode === 'rwd') return { front: 0, rear: d };
      // AWD: the rear motor works alone at light load, the front motor blends in above 40% demand.
      return { front: Math.max(d - 0.4, 0) / 0.6, rear: Math.min(d, 0.4) / 0.4 * 0.7 + Math.max(d - 0.4, 0) / 0.6 * 0.3 };
    }
    const r = (COAST - p) / COAST;
    return mode === 'rwd' ? { front: 0, rear: -r } : { front: -0.8 * r, rear: -0.8 * r };
  }
  function render() {
    const p = +pedal.value;
    const s = split(p);
    for (const axle of ['front', 'rear']) {
      const v = s[axle], m = meter(axle), bar = m.querySelector('i');
      const off = axle === 'front' && mode === 'rwd';
      bar.style.transform = `scaleX(${v})`;
      bar.classList.toggle('regen', v < 0);
      m.querySelector('output').textContent = off ? 'None' : Math.abs(v) < 0.005 ? '0%' : `${v < 0 ? 'Regen ' : ''}${pct(v)}`;
      ev.querySelectorAll(`.ev-wheel[data-axle="${axle}"]`).forEach(w => {
        w.style.fill = Math.abs(v) < 0.02 ? '' : v > 0 ? `color-mix(in srgb, var(--accent) ${30 + v * 70}%, var(--line))` : `color-mix(in srgb, var(--regen) ${30 - v * 70}%, var(--line))`;
      });
      const motor = ev.querySelector(`.ev-motor[data-axle="${axle}"]`);
      motor.classList.toggle('off', off);
      motor.style.stroke = Math.abs(v) < 0.02 ? '' : v > 0 ? 'var(--accent)' : 'var(--regen)';
    }
    pedal.setAttribute('aria-valuetext', `${p}% pedal`);
    if (Math.abs(p - COAST) <= 2) state.innerHTML = '<strong>Coasting.</strong> Neither motor is pushing or braking.';
    else if (p > COAST) state.innerHTML = mode === 'awd' && s.front > 0
      ? `<strong>Driving with both motors.</strong> Above about 40% demand the front motor blends in (${pct(s.front)}) and the rear eases off.`
      : `<strong>Driving.</strong> The rear motor is at ${pct(s.rear)}${mode === 'awd' ? '. At light load it works alone because that wastes less energy.' : '.'}`;
    else state.innerHTML = `<strong>Regenerating.</strong> Lifting off slows the car and sends energy back to the battery, with no brake pedal${mode === 'awd' ? '. With two motors, more of it can be recovered.' : '.'}`;
  }
  pedal.addEventListener('input', render);
  segment(ev.querySelector('.seg'), 'mode', m => { mode = m; render(); });
  render();
})();

// UART frame decoder (Hardware): 8 data bits, even parity, 1 stop bit, sent least significant bit first.
(() => {
  const root = document.getElementById('uartDemo');
  if (!root) return;
  const $ = id => document.getElementById(id);
  const input = $('uartChar'), bitsBox = $('uartBits');
  const NAMES = ['Start', 'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'Parity', 'Stop'];
  let sent = [], wire = [];
  const frame = code => {
    const data = [...Array(8)].map((_, i) => (code >> i) & 1);
    return [0, ...data, data.reduce((a, b) => a ^ b, 0), 1];
  };
  const show = code => code >= 32 && code < 127 ? `'${String.fromCharCode(code)}' 0x${code.toString(16).toUpperCase().padStart(2, '0')}` : `0x${code.toString(16).toUpperCase().padStart(2, '0')}`;
  const buttons = NAMES.map((n, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<small>${n}</small><b></b>`;
    if (i === 0 || i > 8) b.classList.add('frame');
    b.addEventListener('click', () => { wire[i] ^= 1; render(); });
    bitsBox.append(b);
    return b;
  });
  function render() {
    // Waveform: idle high, then one cell per bit, then idle high again (viewBox 660 wide: 30 idle, 11 x 54, 36 idle).
    const y = v => (v ? 22 : 88);
    const pts = [[0, 22], [30, 22]];
    wire.forEach((v, i) => { const x = 30 + i * 54; pts.push([x, y(v)], [x + 54, y(v)]); });
    pts.push([624, 22], [660, 22]);
    $('uartLine').setAttribute('points', pts.map(p => p.join(',')).join(' '));
    $('uartFlips').innerHTML = wire.map((v, i) => v !== sent[i] ? `<rect class="uart-flip" x="${30 + i * 54}" y="0" width="54" height="110"/>` : '').join('');
    buttons.forEach((b, i) => {
      b.querySelector('b').textContent = wire[i];
      b.classList.toggle('flipped', wire[i] !== sent[i]);
      b.setAttribute('aria-label', `${NAMES[i]} bit, ${wire[i]}${wire[i] !== sent[i] ? ', flipped' : ''}. Click to flip.`);
    });
    const data = wire.slice(1, 9), got = data.reduce((a, v, i) => a | (v << i), 0);
    const sentCode = sent.slice(1, 9).reduce((a, v, i) => a | (v << i), 0);
    const parityOk = (data.reduce((a, b) => a ^ b, 0)) === wire[9];
    const stopOk = wire[10] === 1, startOk = wire[0] === 0;
    const flips = wire.filter((v, i) => v !== sent[i]).length;
    const dataFlips = data.filter((v, i) => v !== sent[i + 1]).length;
    $('uartSent').textContent = show(sentCode);
    $('uartGot').textContent = startOk ? show(got) : 'Nothing';
    $('uartParity').innerHTML = !startOk ? '&ndash;' : parityOk ? '<span class="ok">OK</span>' : '<span class="bad">Error</span>';
    $('uartStop').innerHTML = !startOk ? '&ndash;' : stopOk ? '<span class="ok">OK</span>' : '<span class="bad">Framing error</span>';
    let msg;
    if (!flips) msg = 'Clean frame. The parity and stop bits both check out.';
    else if (!startOk) msg = 'With the start bit stuck high, the line looks idle, so the receiver never sees the frame begin.';
    else if (!stopOk) msg = 'Framing error: the stop bit arrived low, so the receiver knows the frame is broken.';
    else if (!parityOk) msg = 'Parity error: the count of 1s came out odd, so the receiver flags the byte as corrupt.';
    else if (dataFlips) msg = `Two flipped bits cancel out: the receiver got ${show(got)} and parity still passed. One parity bit can only catch an odd number of errors, which is why a testbench has to aim for these corner cases.`;
    else msg = 'The bits that changed cancel out, so the frame still checks out.';
    $('uartMsg').textContent = msg;
  }
  function load() {
    const code = (input.value || ' ').charCodeAt(0);
    if (code > 255) { $('uartMsg').textContent = 'Pick a character from a standard keyboard.'; return; }
    sent = frame(code);
    wire = [...sent];
    render();
  }
  input.addEventListener('input', load);
  input.addEventListener('focus', () => input.select());
  $('uartReset').addEventListener('click', () => { wire = [...sent]; render(); });
  $('uartNoise').addEventListener('click', () => { const i = 1 + Math.floor(Math.random() * 8); wire[i] ^= 1; render(); });
  load();
})();

// Timeline filter (Home).
(() => {
  const group = document.querySelector('.j-filter'), journey = document.querySelector('.journey');
  if (group && journey) segment(group, 'f', f => { journey.dataset.filter = f; });
})();

// Keyboard shortcuts: H, E, L, A to move between pages (/ or ? opens the command palette).
(() => {
  const go = { h: '/', e: '/engineering', l: '/legal', a: '/about' };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea, select, [contenteditable]')) return;
    const to = go[e.key.toLowerCase()];
    if (to && location.pathname.replace(/\/$/, '') !== to.replace(/\/$/, '')) location.href = to;
  });
})();

// Email buttons copy the address too (for visitors whose mail app opens nothing), then show a sealed envelope.
const copyEmail = a => {
  const status = document.querySelector('.copy-status'), address = a.href.replace('mailto:', '').split('?')[0];
  if (!navigator.clipboard) return;
  navigator.clipboard.writeText(address).then(() => {
    a.classList.add('copied');
    if (status) status.textContent = `Copied ${address} to your clipboard.`;
    clearTimeout(a._t);
    a._t = setTimeout(() => { a.classList.remove('copied'); if (status) status.textContent = ''; }, 2400);
  }, () => {});
};
document.querySelectorAll('.mail-btn').forEach(a => a.addEventListener('click', () => copyEmail(a)));

// Light/dark toggle. Follows the device until clicked; the choice is saved. Engineering pages default to dark.
(() => {
  const btn = document.querySelector('.theme-toggle');
  if (!btn) return;
  const root = document.documentElement;
  const osDark = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : osDark.matches;
  // The browser's toolbar takes this page's own background, and follows the toggle.
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  const sync = () => {
    root.classList.toggle('is-dark', isDark());
    const bg = getComputedStyle(document.body).getPropertyValue('--paper').trim();
    if (bg) metas.forEach((m) => m.setAttribute('content', bg));
    btn.setAttribute('aria-label', isDark() ? 'Switch to light mode' : 'Switch to dark mode');
    dispatchEvent(new Event('themechange'));
  };
  btn.hidden = false;
  sync();
  osDark.addEventListener('change', sync);
  btn.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    const apply = () => {
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch {}
      sync();
    };
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply();
    // A circle grows from the button to reveal the new colours.
    const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(() => {
      root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 550, easing: 'cubic-bezier(.16,1,.3,1)', pseudoElement: '::view-transition-new(root)' });
    });
  });
})();

// Hero photo flip on Home: hover on desktop, tap on touch screens.
(() => {
  const fig = document.querySelector('.portrait.flip');
  if (fig) fig.addEventListener('click', () => fig.classList.toggle('flipped'));
})();

// Toronto clock in the contact band.
(() => {
  const el = document.querySelector('.local-time');
  if (!el) return;
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', minute: '2-digit', weekday: 'short', hour12: true });
  const STATUS = [ // [from hour, weekday line, weekend line]
    [0, 'Probably asleep.', 'Probably asleep.'],
    [7, 'Probably on my first coffee.', 'Probably still asleep.'],
    [9, 'Probably in class.', 'Probably on the soccer field.'],
    [12, 'Probably grabbing lunch.', 'Probably grabbing lunch.'],
    [13, 'Probably in the library.', 'Probably out with friends.'],
    [17, 'Probably at the gym.', 'Probably playing FIFA.'],
    [19, 'Probably reading cases.', 'Probably watching a Nolan film.'],
    [23, 'Probably still reading cases.', 'Probably still up.'],
  ];
  const tick = () => {
    const parts = Object.fromEntries(fmt.formatToParts(new Date()).map(p => [p.type, p.value]));
    const h24 = (+parts.hour % 12) + (parts.dayPeriod.toLowerCase().startsWith('p') ? 12 : 0);
    const weekend = parts.weekday === 'Sat' || parts.weekday === 'Sun';
    const row = STATUS.filter(s => s[0] <= h24).pop();
    el.textContent = `It's ${parts.hour}:${parts.minute} ${parts.dayPeriod.toLowerCase().replace(/\./g, '')} in Toronto. ${row[weekend ? 2 : 1]}`;
  };
  el.hidden = false;
  tick();
  setInterval(tick, 30000);
})();

// Penalty game (About): five shots, the keeper guesses a side.
(() => {
  const pk = document.getElementById('pk');
  if (!pk) return;
  const keeper = pk.querySelector('.pk-keeper'), ball = pk.querySelector('.pk-ball'), score = pk.querySelector('.pk-score');
  const shots = [...pk.querySelectorAll('[data-side]')], again = pk.querySelector('.pk-again');
  const X = { left: -120, centre: 0, right: 120 };
  // Shots land at mid-height in the corners; a full-stretch dive covers that spot (keeper pivots at the feet).
  const DIVE = { left: 'translate(-70px,-20px) rotate(-75deg)', centre: 'translateY(-6px)', right: 'translate(70px,-20px) rotate(75deg)' };
  let taken = 0, goals = 0;
  const reset = () => { keeper.style.transform = ''; ball.style.transform = ''; };
  shots.forEach(b => b.addEventListener('click', () => {
    const side = b.dataset.side, guess = ['left', 'centre', 'right'][Math.floor(Math.random() * 3)];
    shots.forEach(s => (s.disabled = true));
    reset();
    requestAnimationFrame(() => {
      keeper.style.transform = DIVE[guess];
      ball.style.transform = `translate(${X[side]}px,-90px)`;
    });
    taken++;
    const saved = guess === side;
    if (!saved) goals++;
    if (saved) setTimeout(() => { ball.style.transform = `translate(${X[side] * 0.45}px,-28px)`; }, 430); // parried back out
    setTimeout(() => {
      const line = saved ? 'Saved!' : 'Goal.';
      if (taken < 5) {
        score.textContent = `${line} You've scored ${goals} of ${taken}.`;
        shots.forEach(s => (s.disabled = false));
      } else {
        score.textContent = `${line} Final: you scored ${goals} of 5. ${goals >= 4 ? 'You got the better of me.' : goals <= 2 ? 'Clean sheet energy.' : 'Not bad.'}`;
        again.hidden = false;
        again.focus();
      }
    }, 600);
  }));
  again.addEventListener('click', () => {
    taken = goals = 0; reset(); again.hidden = true;
    shots.forEach(s => (s.disabled = false));
    score.textContent = 'Five shots. Pick a corner.';
    shots[0].focus();
  });
})();

/* photo albums: thumbnail stack opens a shared lightbox */
(() => {
  const dlg = document.getElementById('lightbox');
  if (!dlg || !dlg.showModal) return;
  const img = dlg.querySelector('.lb-img'), cap = dlg.querySelector('.lb-cap'),
        count = dlg.querySelector('.lb-count'), title = dlg.querySelector('.lb-title');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const vt = fn => (document.startViewTransition && !still.matches) ? document.startViewTransition(fn) : (fn(), null);
  let set = [], i = 0;

  function show(n, dir = 0) {
    i = (n + set.length) % set.length;
    const t = set[i];
    img.src = t.dataset.full; img.alt = t.alt;
    cap.textContent = t.dataset.cap || t.alt;
    count.textContent = `${i + 1} / ${set.length}`;
    if (dir && !still.matches) img.animate([{ opacity: 0, transform: `translateX(${dir * 32}px)` }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' });
  }

  let fromOutside = false; // opened from somewhere other than the stack (e.g. the globe): close without morphing back
  function open(btn, from) {
    set = [...btn.querySelectorAll('img')];
    set.forEach(t => { new Image().src = t.dataset.full; });
    title.textContent = btn.dataset.title;
    dlg.classList.toggle('single', set.length < 2);
    fromOutside = !!from;
    const first = from || set[0], pre = new Image();
    pre.src = set[0].dataset.full;
    // wait for the big image so the morph has something to land on
    (pre.decode ? pre.decode() : Promise.resolve()).catch(() => {}).then(() => {
      first.style.viewTransitionName = 'album-photo';
      const t = vt(() => { first.style.viewTransitionName = ''; img.style.viewTransitionName = 'album-photo'; show(0); dlg.showModal(); });
      const done = () => { img.style.viewTransitionName = ''; };
      t ? t.finished.finally(done) : done();
    });
  }
  document.querySelectorAll('.album-btn').forEach(btn => {
    btn.addEventListener('click', () => open(btn));
    btn.addEventListener('album:open', e => open(btn, e.detail && e.detail.from));
  });

  function close() {
    if (fromOutside) return dlg.close();
    const thumb = set[i];
    img.style.viewTransitionName = 'album-photo';
    const t = vt(() => { img.style.viewTransitionName = ''; thumb.style.viewTransitionName = 'album-photo'; dlg.close(); });
    const done = () => { thumb.style.viewTransitionName = ''; img.style.viewTransitionName = ''; };
    t ? t.finished.finally(done) : done();
  }

  dlg.querySelector('.lb-prev').addEventListener('click', () => show(i - 1, -1));
  dlg.querySelector('.lb-next').addEventListener('click', () => show(i + 1, 1));
  dlg.querySelector('.lb-close').addEventListener('click', close);
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
  dlg.addEventListener('click', e => { if (swiped) { swiped = false; return; } if (e.target === dlg || e.target.classList.contains('lb-stage')) close(); });
  dlg.addEventListener('keydown', e => {
    if (set.length < 2) return;
    if (e.key === 'ArrowRight') show(i + 1, 1);
    else if (e.key === 'ArrowLeft') show(i - 1, -1);
  });
  let x0 = null, swiped = false;
  dlg.addEventListener('pointerdown', e => { x0 = e.clientX; swiped = false; });
  dlg.addEventListener('pointerup', e => {
    if (x0 === null || set.length < 2) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) swiped = true, show(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
})();

// Remember where a link was clicked: the next page grows out of that spot, and Back shrinks it into the same spot
// (pagereveal script in <head>).
const growFrom = (href, x, y, back = true) => {
  const to = new URL(href, location.href).pathname.replace(/\/$/, ''), home = location.pathname.replace(/\/$/, '');
  x = Math.round(x); y = Math.round(y);
  try {
    sessionStorage.setItem('grow', JSON.stringify({ x, y, to, t: Date.now() }));
    if (back) sessionStorage.setItem('back', JSON.stringify({ x, y, to, home }));
  } catch {}
};
const plainClick = e => !(e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);

// 404: click the blown fuse to fix it, then go home.
(() => {
  const f = document.querySelector('.fuse');
  if (!f) return;
  f.addEventListener('click', e => {
    if (!plainClick(e)) return;
    e.preventDefault();
    if (f.classList.contains('fixed')) return;
    f.classList.add('fixed');
    const r = f.querySelector('.fuse-glass').getBoundingClientRect();
    growFrom(f.href, r.left + r.width / 2, r.top + r.height / 2);
    setTimeout(() => { location.href = f.href; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1000);
  });
})();

// Timeline: one line runs down the Engineering lane and crosses to the Law lane where the law work starts.
(() => {
  const j = document.querySelector('.journey');
  if (!j) return;
  j.insertAdjacentHTML('afterbegin', '<svg class="j-track" aria-hidden="true"><defs><linearGradient id="j-grad" gradientUnits="userSpaceOnUse" x1="0" x2="0">'
    + '<stop class="theme-eng" offset="0"/><stop class="theme-law" offset="1"/></linearGradient></defs><path pathLength="1" stroke="url(#j-grad)"/></svg>');
  const path = j.querySelector('.j-track path'), grad = j.querySelector('#j-grad');
  const draw = () => {
    const box = j.getBoundingClientRect(), rows = [...j.querySelectorAll('.j-row:not(.j-head)')];
    const lawRow = rows.find(r => r.querySelector('[data-lane="Law"]:not(:empty)'));
    if (!rows.length || !lawRow) return;
    const eng = rows[0].querySelector('[data-lane="Engineering"]').getBoundingClientRect();
    const law = lawRow.querySelector('[data-lane="Law"]').getBoundingClientRect();
    const half = parseFloat(getComputedStyle(rows[0]).columnGap) / 2;
    const ex = eng.left - box.left - half, lx = law.left - box.left - half;
    // cross in the padding between the last engineering-only row and the first row with law work
    const edge = lawRow.getBoundingClientRect().top - box.top, top = eng.top - box.top + 6;
    const y1 = Math.max(top, edge - 16), y2 = edge + 16, mid = edge;
    const bottom = rows.at(-1).getBoundingClientRect().bottom - box.top - 22;
    path.setAttribute('d', `M${ex} ${top}V${y1}C${ex} ${mid} ${lx} ${mid} ${lx} ${y2}V${bottom}`);
    grad.setAttribute('y1', y1); grad.setAttribute('y2', y2);
  };
  new ResizeObserver(draw).observe(j);
})();

// Home chooser: the sheet folds open (with the scroll on a laptop, by itself on a phone), the two buildings draw
// themselves outward from the shared door, and walking in opens that door and grows the next page out of it.
(() => {
  const split = document.querySelector('.chooser');
  if (!split) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)'), roomy = matchMedia('(min-width: 761px) and (min-height: 760px)');
  const stage = split.querySelector('.split-stage');
  let mode = '', raf = 0, io;
  const reveal = () => { split.classList.add('open'); split.classList.add('drawn'); };
  const onScroll = () => {
    raf = 0;
    const top = parseFloat(getComputedStyle(stage).top) || 0, r = split.getBoundingClientRect();
    const run = Math.max(1, split.offsetHeight - stage.offsetHeight - 40);
    const o = Math.min(1, Math.max(0, (top - r.top) / (run * .6)));
    split.style.setProperty('--o', o.toFixed(3));
    if (o > .3) split.classList.add('drawn');
    split.classList.toggle('open', o >= .99);
  };
  const tick = () => { if (!raf) raf = requestAnimationFrame(onScroll); };
  // Pinned, the whole stage has to fit on screen: size the façade from what is left after the heading and captions.
  const facade = split.querySelector('.facade');
  const fit = () => {
    if (mode !== 'scroll') return split.style.removeProperty('--stage-w');
    let w = 0;
    for (let i = 0; i < 2; i++) {   // the captions rewrap at the new width, so measure twice
      const top = parseFloat(getComputedStyle(stage).top) || 0, rest = stage.offsetHeight - facade.offsetHeight;
      w = (innerHeight - top - rest - 24) * 1200 / 520;
      split.style.setProperty('--stage-w', Math.max(560, w) + 'px');
    }
    return w;
  };

  const setMode = () => {
    let next = still.matches ? 'none' : roomy.matches ? 'scroll' : 'view';
    if (next === 'scroll') {   // pinned only when the whole stage fits on screen at a readable size
      const was = mode; mode = split.dataset.fold = 'scroll';
      if (fit() < 760) next = 'view';
      mode = was; split.dataset.fold = was;
    }
    if (next === mode) return fit();
    mode = next; split.dataset.fold = mode;
    removeEventListener('scroll', tick); io?.disconnect();
    split.style.removeProperty('--o'); fit();
    if (mode === 'none') return reveal();
    if (split.classList.contains('open') && mode === 'view') return;
    if (mode === 'scroll') { split.classList.remove('open'); fit(); addEventListener('scroll', tick, { passive: true }); onScroll(); return; }
    io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect(); split.classList.add('open');
      setTimeout(() => split.classList.add('drawn'), 150);
    }, { threshold: .3 });
    io.observe(split.querySelector('.facade'));
  };
  setMode();
  still.addEventListener('change', setMode); roomy.addEventListener('change', setMode);
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { setMode(); if (mode === 'scroll') tick(); }, 150); });

  // Walking in: that side's door swings open, then the next page grows out of the doorway.
  split.querySelectorAll('.door-link, .cap').forEach(a => a.addEventListener('click', e => {
    if (!plainClick(e)) return;
    e.preventDefault();
    const side = a.matches('.door-e, .cap-e') ? 'e' : 'l';
    reveal();
    split.classList.add('enter-' + side);
    const r = split.querySelector('.leaf-' + side).getBoundingClientRect();
    growFrom(a.href, r.left + r.width / 2, r.top + r.height / 2);
    // the other half folds shut (.4s), the chosen building unfolds whole (.55s from .36s), then we walk in
    setTimeout(() => { location.href = a.href; }, still.matches ? 0 : 1050);
  }));
  // coming Back from the bfcache: the door stands open, so close it again
  addEventListener('pageshow', e => { if (e.persisted) split.classList.remove('enter-e', 'enter-l'); });
})();

// Home hero: the photo develops over its blueprint tracing once it has loaded, and "Two tracks." shears apart on scroll.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pf = document.querySelector('.portrait.flip'), photo = pf && pf.querySelector('picture img');
  if (photo) {
    // develops once the photo has loaded and the portrait is on screen (on a phone it sits below the fold)
    const loaded = new Promise(r => { if (photo.complete) r(); else { photo.addEventListener('load', r, { once: true }); photo.addEventListener('error', r, { once: true }); } });
    const seen = new Promise(r => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); r(); } }, { threshold: .35 }); io.observe(pf); });
    Promise.all([loaded, seen]).then(() => setTimeout(() => pf.classList.add('developed'), still ? 0 : 350));
  }
  const line = document.querySelector('.split-line'), hero = line && line.closest('section');
  if (!line || still) return;
  let raf = 0;
  const shear = () => {
    raf = 0;
    const r = hero.getBoundingClientRect();
    if (r.bottom < 0) return;
    // the full shear is 64px on a laptop and about 16px on a small phone
    line.style.setProperty('--hs', (Math.min(1, Math.max(0, -r.top / r.height)) * Math.min(64, innerWidth * .05)).toFixed(1));
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(shear); }, { passive: true });
  shear();
})();

// Command palette: / or Ctrl/⌘+K (or ?), or the search button in the header. Jumps to pages, sections,
// timeline entries and photo albums; the index is built with the site (assets/search.json).
(() => {
  const dlg = document.getElementById('cmdk');
  if (!dlg?.showModal) return;
  const q = dlg.querySelector('input'), list = dlg.querySelector('.cmdk-list'), empty = dlg.querySelector('.cmdk-empty');
  const mail = document.querySelector('.nav-cta.mail-btn');
  const actions = [
    { t: 'Copy email address', s: 'Action', top: 1, run: () => mail && copyEmail(mail) },
    { t: 'View resume', s: 'Action', top: 1, k: 'cv', run: () => showResume() },
    { t: 'Download resume (PDF)', s: 'Action', k: 'cv', run: () => { const a = document.createElement('a'); a.href = '/assets/George-Wahba-Resume.pdf'; a.download = ''; a.click(); } },
    { t: 'Switch light or dark mode', s: 'Action', top: 1, k: 'theme dark light', run: () => document.querySelector('.theme-toggle')?.click() },
    { t: 'LinkedIn', s: 'Link', h: 'https://www.linkedin.com/in/george-wahba-/' },
  ];
  let items = null, shown = [], at = 0;
  const load = () => items ? Promise.resolve() : fetch('/assets/search.json').then(r => r.json())
    .then(d => { items = d.concat(actions); }, () => { items = actions; });
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const select = n => {
    at = n;
    [...list.children].forEach((li, i) => li.setAttribute('aria-selected', i === at));
    const li = list.children[at];
    if (li) { q.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); } else q.removeAttribute('aria-activedescendant');
  };
  const render = () => {
    const v = norm(q.value.trim()), words = v.replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
    shown = !v ? items.filter(i => i.top) : items
      .filter(i => { const hay = ' ' + norm(`${i.t} ${i.s || ''} ${i.k || ''}`).replace(/[^a-z0-9]+/g, ' '); return words.every(w => hay.includes(' ' + w)); })
      .sort((a, b) => norm(b.t).startsWith(v) - norm(a.t).startsWith(v)).slice(0, 12);
    list.replaceChildren(...shown.map((i, n) => {
      const li = document.createElement('li');
      li.id = `cmdk-${n}`; li.setAttribute('role', 'option');
      li.innerHTML = '<span class="cmdk-t"></span><span class="cmdk-s"></span>';
      li.firstChild.textContent = i.t; li.lastChild.textContent = i.s || '';
      if (i.key) li.insertAdjacentHTML('beforeend', `<kbd aria-hidden="true">${i.key.toUpperCase()}</kbd>`);
      li.addEventListener('pointermove', () => at !== n && select(n));
      li.addEventListener('click', () => choose(n));
      return li;
    }));
    empty.textContent = v && !shown.length ? `Nothing matches “${q.value.trim()}”. Try a page, a place or a year.` : '';
    select(0);
  };
  const reveal = hash => {
    const el = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!el) return scrollTo({ top: 0 });
    if (el.matches('.album-btn')) { el.scrollIntoView({ block: 'center' }); el.click(); } else el.scrollIntoView();
  };
  const choose = n => {
    const i = shown[n], li = list.children[n];
    if (!i) return;
    if (i.run) { dlg.close(); return i.run(); }
    const u = new URL(i.h, location.href);
    if (u.origin !== location.origin) { dlg.close(); return open(u, '_blank', 'noopener'); }
    dlg.close();
    if (u.pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) { history.replaceState(null, '', u.hash || u.pathname); return reveal(u.hash); }
    const r = li.getBoundingClientRect();
    growFrom(u.href, r.left + 40, r.top + r.height / 2, false);
    location.href = u.href;
  };
  const show = () => {
    if (dlg.open) return;
    q.value = ''; dlg.showModal(); q.focus();
    load().then(render);
  };
  q.addEventListener('input', render);
  q.addEventListener('keydown', e => {
    const n = list.children.length;
    if (e.key === 'ArrowDown' && n) { e.preventDefault(); select((at + 1) % n); }
    else if (e.key === 'ArrowUp' && n) { e.preventDefault(); select((at - 1 + n) % n); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(at); }
  });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); dlg.open ? dlg.close() : show(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === '/' || e.key === '?') { e.preventDefault(); show(); }
  });
  document.querySelectorAll('.cmdk-btn, .cmdk-open').forEach(b => { b.hidden = false; b.addEventListener('click', show); });
  // links like /about#album-italy (from the palette) open the album on arrival
  if (location.hash.startsWith('#album-')) addEventListener('load', () => reveal(location.hash));
})();

// Resume quick view: .resume-open links show the resume in a dialog (without JS they just open the PDF).
const resumeView = document.getElementById('resume-view');
const showResume = () => { if (!resumeView?.showModal) return false; resumeView.showModal(); return true; };
if (resumeView) {
  const img = resumeView.querySelector('img');
  document.querySelectorAll('.resume-open').forEach(a => {
    a.addEventListener('click', e => { if (plainClick(e) && showResume()) e.preventDefault(); });
    // start loading the page image as soon as someone heads for the link
    ['pointerenter', 'focus', 'touchstart'].forEach(t => a.addEventListener(t, () => { img.loading = 'eager'; }, { once: true, passive: true }));
  });
  resumeView.querySelector('.rv-close').addEventListener('click', () => resumeView.close());
  resumeView.addEventListener('click', e => { if (e.target === resumeView) resumeView.close(); });
}

// Print everything: open the disclosures (project details, job bullets) before the print dialog lays out the page.
addEventListener('beforeprint', () => document.querySelectorAll('details.diagram').forEach(d => { d.open = true; }));
