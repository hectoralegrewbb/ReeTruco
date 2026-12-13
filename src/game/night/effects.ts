/** Efectos de interfaz: cartel de canto, sacudón y fundido entre pantallas. */
import type { HandAction } from '../../engine';
import { lowMotion } from './stage';

const trucoNames: Record<number, string> = { 2: 'Truco', 3: 'Retruco', 4: 'Vale cuatro' };
const envidoNames: Record<string, string> = {
  envido: 'Envido',
  realEnvido: 'Real envido',
  faltaEnvido: 'Falta envido',
};

export function callLabel(action: HandAction, trucoLevel: number): string {
  if (action.type === 'playCard') return '';
  if (action.type === 'envido') return envidoNames[action.call];
  if (action.type === 'truco') return trucoNames[trucoLevel] ?? 'Truco';
  if (action.type === 'quiero') return 'Quiero';
  if (action.type === 'mazo') return 'Al mazo';
  return 'No quiero';
}

/** El cartel cuelga fuera del HUD para sobrevivir a los re-render. */
export function stamp(layer: HTMLElement, text: string, fromRival: boolean) {
  layer.parentElement?.querySelectorAll('.stamp').forEach((old) => old.remove());
  const node = document.createElement('div');
  node.className = 'stamp ' + (fromRival ? 'them' : 'us');
  node.textContent = '¡' + text + '!';
  layer.parentElement?.append(node);
  node.addEventListener('animationend', () => node.remove());
}

export function shake(layer: HTMLElement) {
  if (lowMotion()) return;
  const steps = [0, -7, 6, -4, 3, 0].map((x) => ({ transform: `translateX(${x}px)` }));
  layer.parentElement?.animate(steps, { duration: 280, easing: 'ease-out' });
}

export function fadeIn(layer: HTMLElement) {
  if (lowMotion()) return;
  layer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
}
