import { t } from './i18n';

export const duration = 13000;
const blinks = [
  [0, 0, 170, 980],
  [2610, 2850, 3080, 3510],
  [5570, 5800, 6090, 6540],
  [8160, 8290, 8380, 8630],
  [9130, 9550, 10120, 11040],
];

export function openingFrame(ms: number, reduced: boolean) {
  let closed = 0;
  for (const [start, shut, hold, end] of blinks) {
    if (ms < start || ms >= end) continue;
    closed = ms < shut ? (ms - start) / (shut - start) : ms < hold ? 1 : 1 - (ms - hold) / (end - hold);
  }
  const scene = ms < 2950 ? 'street' : ms < 5920 ? 'touch' : ms < 9750 ? 'blood' : 'tavern';
  const line =
    ms < 700
      ? ''
      : ms < 2830
        ? 'call1'
        : ms < 3300
          ? ''
          : ms < 5770
            ? 'call2'
            : ms < 6320
              ? ''
              : ms < 9520
                ? 'call3'
                : ms < 10600
                  ? ''
                  : 'wake';
  return { scene, line, closed: reduced ? 0 : closed, done: ms >= duration } as const;
}

export function prologue(
  layer: HTMLElement,
  reduced: boolean,
  finish: () => void,
  source: (key: string) => unknown,
) {
  layer.innerHTML = `<section class="awakening ${reduced ? 'still' : ''}" data-beat="street">
    <div class="street"></div><div class="rain"></div><div class="coat"></div><div class="palm"></div>
    <div class="tavern"></div><div class="wakingHands"></div><div class="vignette"></div>
    <div class="lid upper"></div><div class="lid lower"></div>
    <div class="caption" aria-live="polite"><small></small><span></span></div>
    <button class="skip">${t('skip')} <span aria-hidden="true">»</span></button></section>`;
  const el = layer.querySelector<HTMLElement>('.awakening')!;
  // Phaser ya decodificó estas imágenes. Clonar la URL blob revocada fallaría sin caché.
  const art = { street: 'calle', palm: 'pulso', tavern: 'mesa', wakingHands: 'manos' };
  for (const [slot, key] of Object.entries(art)) {
    const img = source(key);
    if (img instanceof HTMLImageElement) {
      img.alt = '';
      el.querySelector('.' + slot)!.append(img);
    }
  }
  const skip = el.querySelector('button')!;
  const label = el.querySelector('small')!;
  const caption = el.querySelector<HTMLElement>('.caption span')!;
  let last = '',
    elapsed = 0,
    stopped = false,
    request = 0,
    previous = performance.now();
  function stop() {
    stopped = true;
    cancelAnimationFrame(request);
    document.removeEventListener('keydown', key);
    document.removeEventListener('visibilitychange', visibility);
  }
  function complete() {
    if (stopped) return;
    stop();
    skip.disabled = true;
    finish();
  }
  function key(e: KeyboardEvent) {
    if (e.key === 'Escape') complete();
  }
  function visibility() {
    previous = performance.now();
    el.classList.toggle('paused', document.hidden);
  }
  function tick(now: number) {
    if (stopped) return;
    if (!document.hidden) elapsed += Math.max(0, Math.min(100, now - previous));
    previous = now;
    const frame = openingFrame(elapsed, reduced);
    if (frame.done) {
      complete();
      return;
    }
    if (el.dataset.beat !== frame.scene) el.dataset.beat = frame.scene;
    el.style.setProperty('--shut', String(frame.closed));
    if (last !== frame.line) {
      last = frame.line;
      label.textContent = frame.line === 'wake' ? 'Don Alfredo' : frame.line ? t('kid') : '';
      caption.textContent = frame.line ? t(frame.line) : '';
    }
    request = requestAnimationFrame(tick);
  }
  skip.onclick = complete;
  document.addEventListener('keydown', key);
  document.addEventListener('visibilitychange', visibility);
  skip.focus({ preventScroll: true });
  tick(previous);
  return () => {
    stop();
    // La textura sigue viva al volver al menú. Soltamos su nodo al cerrar la escena.
    el.querySelectorAll('img').forEach((img) => img.remove());
  };
}
