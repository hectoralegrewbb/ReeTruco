/** La posición es una fracción del tramo recorrible, incluso después de rotar el teléfono. */
export function offsetFor(fraction: number, width: number, viewport: number) {
  const normalized = Number.isFinite(fraction) ? Math.max(0, Math.min(1, fraction)) : 0;
  return normalized * Math.max(0, width - viewport);
}

/** Se monta sobre un único panel. El arrastre no puede activar la pista que hay debajo. */
export function panorama(
  root: HTMLElement,
  start: number,
  remember: (position: number) => void,
  moved: () => void,
) {
  const strip = root.querySelector<HTMLElement>('.pan')!;
  const prev = root.querySelector<HTMLButtonElement>('.panPrev')!;
  const next = root.querySelector<HTMLButtonElement>('.panNext')!;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let position = start;
  let max = 0;
  let width = 0;
  let dragging = false;
  let anchor: { id: number; x: number; offset: number } | undefined;

  function sync() {
    prev.disabled = strip.scrollLeft < 1;
    next.disabled = strip.scrollLeft >= max - 1;
    if (max > 0) {
      position = Math.max(0, Math.min(1, strip.scrollLeft / max));
      remember(position);
    }
  }
  function resize() {
    width = strip.clientWidth;
    max = strip.scrollWidth - width;
    strip.scrollLeft = offsetFor(position, strip.scrollWidth, width);
    sync();
  }
  function shift(direction: number) {
    moved();
    strip.scrollBy({ left: direction * width * 0.67, behavior: reduce.matches ? 'instant' : 'smooth' });
  }
  prev.onclick = () => shift(-1);
  next.onclick = () => shift(1);
  const keys = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    shift(e.key === 'ArrowLeft' ? -1 : 1);
  };
  document.addEventListener('keydown', keys);
  strip.onscroll = () => {
    // Un cambio de ancho dispara scroll antes de que llegue ResizeObserver.
    if (width === strip.clientWidth && max === strip.scrollWidth - width) sync();
  };
  strip.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    dragging = false;
    anchor = { id: e.pointerId, x: e.clientX, offset: strip.scrollLeft };
  };
  strip.onpointermove = (e) => {
    if (anchor?.id !== e.pointerId) return;
    const delta = anchor.x - e.clientX;
    if (!dragging) {
      if (Math.abs(delta) < 6) return;
      dragging = true;
      strip.setPointerCapture(e.pointerId);
      strip.classList.add('dragging');
      moved();
    }
    strip.scrollLeft = anchor.offset + delta;
  };
  strip.onpointerup = strip.onpointercancel = strip.onlostpointercapture = (e) => {
    if (e.type === 'lostpointercapture' && e.target !== strip) return;
    if (anchor?.id !== e.pointerId) return;
    anchor = undefined;
    strip.classList.remove('dragging');
  };
  strip.addEventListener('click', (e) => {
    if (dragging && e.detail) e.stopPropagation();
  }, true);
  const observer = new ResizeObserver(resize);
  observer.observe(strip);
  resize();
  return () => {
    observer.disconnect();
    document.removeEventListener('keydown', keys);
  };
}
