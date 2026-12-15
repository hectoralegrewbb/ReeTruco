import { t } from './i18n';

export const duration = 24000;
const blinks = [
  [0, 0, 240, 600],
  [830, 1000, 1090, 1390],
  [3560, 3730, 3910, 4220],
  [7250, 7430, 7830, 8170],
  [11270, 11470, 11760, 12160],
  [15460, 15580, 15690, 16000],
  [18810, 19220, 19990, 20890],
];
const captions = [
  [1500, 3500, 'call1'],
  [4400, 7000, 'call2'],
  [8400, 10900, 'call3'],
  [13000, 15400, 'call4'],
  [16100, 18800, 'call5'],
  [21100, 23600, 'wake'],
] as const;
export function openingFrame(ms: number, reduced: boolean) {
  let closed = 0;
  for (const [a, b, d, e] of blinks)
    if (ms >= a && ms < e) closed = ms < b ? (ms - a) / (b - a) : ms <= d ? 1 : 1 - (ms - d) / (e - d);
  const scene = ms < 7600 ? 'street' : ms < 11600 ? 'touch' : ms < 19600 ? 'blood' : 'tavern';
  const line = captions.find(([a, b]) => ms >= a && ms < b)?.[2] ?? '';
  return {
    scene,
    line,
    closed: reduced ? 0 : closed * closed * (3 - 2 * closed),
    done: ms >= duration,
  } as const;
}

export function prologue(
  layer: HTMLElement,
  reduced: boolean,
  finish: (heard: boolean) => void,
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
    finish(elapsed >= 18800);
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
      label.textContent = frame.line ? '???' : '';
      if (frame.line) label.setAttribute('aria-label', t(frame.line === 'wake' ? 'manVoice' : 'kid'));
      else label.removeAttribute('aria-label');
      caption.textContent = frame.line ? t(frame.line) : '';
      if (frame.line && !reduced)
        caption.parentElement?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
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
