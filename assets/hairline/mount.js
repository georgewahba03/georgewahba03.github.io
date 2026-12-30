// Mounts one Hairline figure (lucasmarkes/hairline, MIT; see LICENSE here) into the page's .hl-fig slot.
// It is the package bench's window.hairline without the bench's slider and play controls: the figure
// runs at the middle of its range, and its read-out goes to the slot's .hl-read line.
window.hairline = (figure) => {
  const slot = document.querySelector(`.hl-fig[data-hl="${figure.name}"]`);
  if (!slot || !window.HL) return;
  HL.inject(document);
  const stage = document.createElement('div');
  stage.setAttribute('data-hairline', figure.name);
  stage.setAttribute('role', 'img');
  stage.setAttribute('aria-label', figure.means);
  slot.prepend(stage);
  const svg = HL.mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
  const out = slot.querySelector('.hl-read');
  let text = null;
  const read = {
    get textContent() { return text; },
    // the read-out names what the pointer is on; at rest it says how to ask
    set textContent(value) { text = value == null ? '' : String(value); if (out) out.textContent = text === 'rest' ? out.dataset.rest : text[0].toUpperCase() + text.slice(1); },
  };
  figure.mount({ stage, svg, read }, figure.range[1]);
  if (text === null) read.textContent = 'rest';
};
