import { t } from '../i18n';
/** Baraja del Diablo: hueso sobre negro, filos, ojos que miran y sangre seca. */
import type { Card, Suit } from '../../../engine';
import { pip, pips } from './layout';
import { isLong, type Deck, type Emblems } from './types';

const ink = '#050203';
const bone = '#d9cbaa';
const blood = '#8e1116';
const ember = '#ffb12e';
const shade = '#2a1a20';

const eye = (x: number, y: number, size = 1) =>
  `<g transform="translate(${x} ${y}) scale(${size})" stroke="none"><ellipse rx="6" ry="3.4" fill="${ember}" opacity=".25"/><path fill="${ember}" d="M-4 0q4-3.4 8 0-4 3-8 0z"/><path fill="${ink}" d="M-.7-1.8h1.4v3.6h-1.4z"/></g>`;

const emblems: Emblems = {
  espada: `<path fill="#3b3440" stroke="${bone}" stroke-width="1" d="M0-34 7-22 3-18l5 6-5 4 4 7-4 4 1 9h-8l1-13-4-5 5-5-4-7z"/><path stroke="${blood}" stroke-width="1.6" d="M0-27v36"/><path fill="${bone}" d="M-16 6q8 8 16 6 8 2 16-6-1 11-9 12H-7q-8-1-9-12z"/><path fill="${blood}" d="M-3 18h6v10h-6z"/><path fill="${bone}" d="M-5 28h10L0 36z"/>`,
  basto: `<path fill="${bone}" d="M-4-21C-12-22-13-32-6-33q4-1 6 3 2-4 6-3c7 1 6 11-2 12l-1 40c8 1 9 11 2 12q-4 1-6-3-2 4-6 3c-7-1-6-11 2-12z"/><path fill="none" stroke="${shade}" stroke-width="1.1" d="M0-22 1-9l-3 6M-1 8l2 11"/><path fill="none" stroke="${blood}" stroke-width="2.6" d="M-4-14q9 2 8 7t-8 7q0 6 8 9"/><path fill="${blood}" stroke="none" d="m4-10 7-3-5 6zM-4-1l-7-1 6 5zM4 9l7 0-6 4z"/>`,
  oro: `<circle r="19" fill="#8a6a1f"/><circle r="15" fill="none" stroke="${bone}" stroke-width="1" stroke-dasharray="3 2 1 2"/><path fill="${bone}" d="M-13 0Q0-13 13 0 0 13-13 0z"/><circle r="6.5" fill="${blood}"/><path fill="${ink}" d="M0-7q3 7 0 14-3-7 0-14z"/><path fill="none" stroke="${ink}" stroke-width="1.2" d="m-19-3 6 3m32-3-6 3M0-19v7m0 24v7"/>`,
  copa: `<path fill="${bone}" d="M-17-14h34q-1 16-13 21l-1 9q2 3 10 6l2 6h-30l2-6q8-3 10-6l-1-9q-12-5-13-21z"/><path fill="${blood}" d="M-17-15q17 7 34 0 0 4-3 4l-1 9q-2 3-3-1l-1-6-6 1-2 14q-3 4-4-1l-1-13-6-2-1 7q-3 3-3-2z"/><circle cx="-4.5" cy="-1" r="2.6" fill="${ink}"/><circle cx="4.5" cy="-1" r="2.6" fill="${ink}"/><path fill="${ink}" d="m0 2-1.6 3.4h3.2z"/>`,
};

const cloak = `<path fill="${shade}" stroke="${bone}" stroke-width=".9" d="M50 30q21 4 20 34l12 74-9-6-5 9-8-9-8 9-7-8-8 9-6-9-12 6 11-75q-1-30 20-34z"/>`;

/** 10 encapuchado, 11 caballo de hueso, 12 rey sin rostro. */
const figures: Record<number, string> = {
  10:
    cloak +
    `<path fill="${ink}" d="M50 40q14 5 12 26-4 12-12 14-8-2-12-14-2-21 12-26z"/>` +
    eye(45, 58, 0.8) +
    eye(55, 58, 0.8) +
    `<path fill="${bone}" d="m40 96 8-4 2 8 2-8 8 4-4 3 5 5-8-3-3 9-3-9-8 3 5-5z"/>`,
  11:
    `<path fill="${shade}" stroke="${blood}" stroke-width="1.2" d="M64 36q22 10 18 38l8-4-7 20 8 4-12 10 6 10-14 4 3 16H44q12-30 6-50z"/>` +
    `<path fill="${bone}" d="M62 40 66 26l4 17q9 12 3 28L60 90q-4 16-14 34l-12 8-12-6 4-10q10-12 12-30 2-20 14-34l2-16z"/><path fill="${ink}" d="M37 62q10-8 15 2-4 9-13 7zM26 116q4-3 6 2-4 4-6-2z"/><path fill="none" stroke="${shade}" stroke-width="1.3" d="M58 50q-4 22-14 40t-13 30M62 74l-8 3m1 9-9 2M27 126l4-5 2 7 4-6 2 7 4-5"/>` +
    eye(45, 66, 1.1),
  12:
    cloak +
    `<path fill="${bone}" d="M38 48q-20-2-18-30 4 20 22 20zm24 0q20-2 18-30-4 20-22 20z"/><path fill="${ink}" d="M50 42q13 2 12 20-3 17-12 20-9-3-12-20-1-18 12-20z"/><path fill="${blood}" d="m37 44-2-16 8 8 7-14 7 14 8-8-2 16z"/>` +
    eye(45, 61, 0.85) +
    eye(55, 61, 0.85) +
    `<path fill="none" stroke="${ember}" stroke-width=".8" d="m50 46-3 8 4 5-2 7m1 6-4 6"/>`,
};

const accents: Record<Suit, string> = { espada: '#9db4c8', basto: '#8fa86a', oro: '#d9a93a', copa: '#d0474b' };
const thorn = 'M6 40V10q0-4 4-4h30M6 20l7 3-7 3M20 6l3 7 3-7M10 10l9 9';

function art({ value, suit }: Card): string {
  const figure = figures[value];
  const body = figure
    ? figure + pip(emblems, suit, 78, 116, isLong(suit) ? 0.7 : 0.6, 12)
    : pips(emblems, suit, value);
  return `<g fill="none" stroke="#7d6a3c" stroke-width="1.1"><path d="${thorn}"/><path d="${thorn}" transform="matrix(-1 0 0 1 100 0)"/><path d="${thorn}" transform="matrix(1 0 0 -1 0 155)"/><path d="${thorn}" transform="rotate(180 50 77.5)"/></g>
    <circle cx="50" cy="78" r="33" fill="${blood}" opacity=".22" stroke="none"/>
    ${body}
    <text x="10" y="31" style="font:700 27px Georgia,serif" fill="${bone}" stroke="${ink}" stroke-width="4" paint-order="stroke">${value}</text>
    <text x="50" y="148" text-anchor="middle" style="font:700 10px Georgia,serif;letter-spacing:.18em" fill="${accents[suit]}" stroke="none">${t(suit).toUpperCase()}</text>`;
}

export const diabloDeck: Deck = { ink, art };
