import { t } from './i18n';
/** Piezas del HUD. Sólo arman HTML a partir de datos; no conocen la partida. */
import { escapeText } from './cards';

const svg = (body: string, cls = 'icon') =>
  `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;

export const icons = {
  book: svg('<path d="M8 4h17v24H8zM12 4v24M5 9h5M5 16h5M5 23h5M16 10h5"/>'),
  gear: svg(
    '<circle cx="16" cy="16" r="4.5"/><path d="M14 3h4l1 4 3 1 3.500-2 3 3-2 4 1 2 3.500 1v4l-4 1-1 2 2 3.500-3 3-3.500-2-2.500 1-1 3.500h-4l-1-4-2.500-1L6.500 28l-3-3 2-3.500L4 19l-2-1v-4l4-1 1-3-2-3.500 3-3L11.500 6 13 5z" transform="translate(1.600 1.600) scale(.9)"/>',
  ),
  eye: svg('<path d="M2 16q14-16 28 0-14 16-28 0z"/><circle cx="16" cy="16" r="4" fill="currentColor"/>'),
};

const heart =
  '<svg class="heart" viewBox="0 0 32 28" aria-hidden="true"><path fill="#c3173c" stroke="#f0c27d" stroke-width="1.6" d="M16 26 2 10l5-8h6l3 4 3-4h6l5 8z"/><path fill="#ff6f86" d="m7 3 6 1-4 7-5-1zm9 6 6 1-6 12z" opacity=".7"/></svg>';

export interface TopBarData {
  readonly soul: number;
  readonly attempts: number;
  readonly clock: string;
  readonly seals: number;
  readonly buttons: string;
}

export function topBar({ soul, attempts, clock, seals, buttons }: TopBarData): string {
  return `<header>
    <div class="soul">${heart}<div><b>${t('soul')} ${soul}</b><span class="bar"><i style="width:${soul}%"></i></span><small>${t('lives', attempts)}</small></div></div>
    <div class="nightTitle"><b>${t('night')}</b><small>${clock} · ${t('seal')} ${seals}/7</small></div>
    <div class="corner">${buttons}</div>
  </header>`;
}

/** Palitos argentinos: cuatro lados del cuadrado y la diagonal. */
const strokes = ['M3 3v18', 'M3 3h18', 'M21 3v18', 'M3 21h18', 'M3 21 21 3'];

export function tally(points: number): string {
  let groups = '';
  for (let left = points; left > 0; left -= 5)
    groups += `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${strokes.slice(0, Math.min(5, left)).join('')}"/></svg>`;
  return `<div class="tally">${groups}</div>`;
}

export function scoreSheet(
  score: readonly number[],
  rivalName: string,
  goal: number,
  handCount: number,
  alias = '',
): string {
  const column = (name: string, points: number) =>
    `<div><em>${escapeText(name)}</em>${tally(points)}<b>${points}</b></div>`;
  return `<section class="sheet" aria-label="${escapeText(alias || t('you'))} ${score[0]}, ${escapeText(rivalName)} ${score[1]}. ${t('goal', goal)}">
    ${column((alias || t('you')).toUpperCase(), score[0])}${column(rivalName.toUpperCase(), score[1])}<small>${t('goal', goal)} · ${t('hand')} ${handCount}</small></section>`;
}

export function tableProps(): string {
  return '<div class="prop vela"></div><div class="prop mate"></div><div class="prop mazo"></div>';
}
