import { t } from '../i18n';
/** Baraja infantil de Malena: colores planos y figuras simpáticas. */
import type { Card, Suit } from '../../../engine';
import { pip, pips } from './layout';
import { isLong, type Deck, type Emblems } from './types';

const ink = '#4a2a17';
/** Cada pinta se dibuja centrada en (0,0), dentro de 40×40 (oro y copa) o 20×64 (espada y basto). */
const emblems: Emblems = {
  espada: `<path fill="#b9cfdc" d="M0-32 6-23 4 12h-8l-2-35z"/><path stroke="#3d6a8a" stroke-width="1.5" d="M0-25v35"/><path fill="#d8a13a" d="M-13 11q13 7 26 0v6q-13 6-26 0z"/><path fill="#a52c2c" d="M-3 17h6v11h-6z"/><circle cy="30" r="4" fill="#d8a13a"/><path fill="none" stroke="#a52c2c" stroke-width="2.6" d="M-3 19q-9 3-6 12M3 22q8 0 7 9"/>`,
  basto: `<path fill="#4f8a3f" d="M-4 30-6 4l-3-13q0-21 9-22 11 1 9 22L6 4 5 30q-4 4-9 0z"/><path fill="#d9b24a" d="M-6-27q6-8 12 0-6 5-12 0zM-4 29q4-4 9 0-4 6-9 0z"/><path fill="#6faa4d" d="M-7-6q-10-2-9-12 9 1 9 12zM7 8q11 0 10-11-9 0-10 11z"/><path fill="none" stroke="#a52c2c" stroke-width="2.6" d="M-6 14q7 6 12 0M-5 16l-6 10M5 16l5 11"/>`,
  oro: `<circle r="19" fill="#e2a233"/><circle r="14.5" fill="#ffd45c"/><circle r="10.5" fill="none" stroke-dasharray="2 2.6"/><path fill="#d8942a" d="M-4 9q1-5 3-6-6-4-3-10 4-6 10-2 3 3 2 7l3 3-3 1q0 5-4 4l-1 3z"/>`,
  copa: `<path fill="#e0a233" d="M-17-13h34L13 5 4 10v8l9 4v4h-26v-4l9-4v-8l-9-5z"/><path fill="#b8332c" d="M-15-8h30l-3 9h-24z"/><ellipse cy="-13" rx="17" ry="4.5" fill="#f7cd66"/><path fill="none" stroke="#7d1f1b" stroke-width="1.6" d="M-9-4q9 8 18 0"/>`,
};

const skin = '#f0c091';
const head = `<circle cx="50" cy="55" r="13" fill="${skin}"/><path fill="none" d="M45 53h2m7 0h2m-10 8q4 3 8 0"/>`;
const robe = (color: string) =>
  `<path fill="${color}" d="M30 132q2-52 20-60 18 8 20 60z"/><path fill="#d8a13a" d="M40 72h20l-4 8H44zM33 112h34v6H33z"/>`;
/** 10 sota, 11 caballo, 12 rey. */
const figures: Record<number, (color: string) => string> = {
  10: (color) =>
    robe(color) + head + `<path fill="${color}" d="M34 46q16-20 32 0z"/><path fill="#d8a13a" d="M62 38q14-14 18-6-9 0-13 10z"/>`,
  11: (color) =>
    `<path fill="#d9c7ab" d="M27 134q-4-40 14-56l-3-20 13 12q28 4 30 34l-10 9-18-11q2 18 12 32z"/><path fill="${color}" d="M44 68q-10 22-12 46l8-8q0-24 14-34z"/><circle cx="56" cy="87" r="2.6" fill="${ink}"/><path fill="none" d="M56 108q8-6 15-2"/>`,
  12: (color) =>
    robe(color) +
    head +
    `<path fill="#f4e8d0" d="M37 58q13 30 26 0-13 10-26 0z"/><path fill="#e2a233" d="m34 46-3-20 11 10 8-15 8 15 11-10-3 20z"/>`,
};

const colors: Record<Suit, string> = { espada: '#285b80', basto: '#2f6b37', oro: '#a5651a', copa: '#a5292b' };
const corner = 'M7 22V12q0-5 5-5h10M9 16q9 2 8-7';

function art({ value, suit }: Card): string {
  const color = colors[suit];
  const figure = figures[value];
  const body = figure
    ? figure(color) + pip(emblems, suit, 79, 70, isLong(suit) ? 0.75 : 0.62, 12)
    : pips(emblems, suit, value);
  return `<g fill="none" stroke="${color}" stroke-width="1.8"><path d="${corner}"/><path d="${corner}" transform="matrix(-1 0 0 1 100 0)"/><path d="${corner}" transform="matrix(1 0 0 -1 0 155)"/><path d="${corner}" transform="rotate(180 50 77.5)"/></g>
    ${body}
    <text x="9" y="31" style="font:700 27px Georgia,serif" fill="#241108" stroke="#fbeecb" stroke-width="4" paint-order="stroke">${value}</text>
    <text x="50" y="148" text-anchor="middle" style="font:700 10px Georgia,serif;letter-spacing:.12em" fill="${color}" stroke="none">${t(suit).toUpperCase()}</text>`;
}

export const malenaDeck: Deck = { ink, art };
