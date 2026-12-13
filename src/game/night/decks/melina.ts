/** Baraja tradicional de Melina: marco con "pintas", grabado sobrio y figuras serias. */
import type { Card, Suit } from '../../../engine';
import { pip, pips } from './layout';
import { isLong, type Deck, type Emblems } from './types';

const ink = '#1d140f';
const red = '#8f231d';
const blue = '#1f3a5f';
const gold = '#c99a2e';
const green = '#3f5c2e';
const flesh = '#e8bd93';

const rays = Array.from({ length: 16 }, (_, i) => `<path d="M0-10.5V-6.5" transform="rotate(${i * 22.5})"/>`).join('');

const emblems: Emblems = {
  espada: `<path fill="#c9d3d8" d="M0-33 5-24 3.5 12h-7L-5-24z"/><path fill="none" stroke="${blue}" d="M-1.6-25v36M1.6-25v36"/><path fill="${gold}" d="M-14 8q3 6 9 4h10q6 2 9-4 3 9-7 9H-7q-10 0-7-9z"/><path fill="${red}" d="M-3 17h6v11h-6z"/><path fill="none" d="M-3 20l6 2m-6 2 6 2"/><circle cy="31" r="3.6" fill="${gold}"/>`,
  basto: `<path fill="${green}" d="M-3.5 31-5 8l-4-6 3-4-3-16q1-14 9-15 9 1 9 14l-4 17 4 5-4 3-2 25z"/><path fill="${gold}" d="M-5-26q5-7 10 0-5 3-10 0zM-3.5 31q3.5-3 7 0-3.5 4-7 0z"/><path fill="none" stroke="#d9c58a" stroke-width="1" d="M-3-20q-2 10 1 20t0 26M3-19q1 8-1 14"/><ellipse cx="-6.5" cy="-9" rx="2.5" ry="3.5" fill="${red}"/><ellipse cx="6.5" cy="10" rx="2.5" ry="3.5" fill="${red}"/>`,
  oro: `<circle r="19" fill="${gold}"/><circle r="15" fill="#e9c65c"/><g stroke-width="1">${rays}</g><circle r="6.5" fill="${red}"/><circle r="2.6" fill="#e9c65c"/><circle r="17" fill="none" stroke-dasharray="1 2.4" stroke-width="1"/>`,
  copa: `<path fill="${gold}" d="M-16-14h32q0 17-13 21v4l4 3-4 3v4q9 1 11 7h-28q2-6 11-7v-4l-4-3 4-3V7q-13-4-13-21z"/><path fill="${red}" d="M-13-8h26q-2 9-13 11-11-2-13-11z"/><path fill="${gold}" d="M-16-14q4-9 16-9t16 9z"/><circle cy="-25" r="3" fill="${red}"/><path fill="none" stroke-width="1" d="M-8-8v7M0-8V2M8-8v7M-10 24h20"/>`,
};

const face = `<path fill="${flesh}" d="M42 42q8-6 16 0v11q-2 9-8 11-6-2-8-11z"/><path fill="none" stroke-width="1.1" d="M44 48l4 1m4 0 4-1M50 50v6l-2 1M46 60h8"/>`;
const legs = `<path fill="${blue}" d="M38 100h10l-2 30h-8zM52 100h10v30h-8z"/><path fill="${ink}" d="M34 130h13v7H32zM53 130h13l2 7H53z"/>`;
const tunic = (color: string) =>
  `<path fill="${color}" d="M37 66 50 62l13 4 7 22-8 3-3-10 4 28H37l4-28-3 10-8-3z"/><path fill="${gold}" d="M39 92h22v5H39z"/><path fill="none" stroke="${gold}" d="M50 66v24M39 104h22"/>`;

/** 10 sota, 11 caballo, 12 rey. */
const figures: Record<number, (color: string) => string> = {
  10: (color) =>
    legs +
    tunic(color) +
    face +
    `<path fill="#6b4324" d="M40 48q-4 10 2 17v-17zm20 0q4 10-2 17v-17z"/><path fill="${red}" d="M38 43q2-13 12-12 14-2 14 12-13-6-26 0z"/><path fill="${gold}" d="M60 35q8-12 17-10-9 3-12 13z"/>`,
  11: (color) =>
    `<path fill="#ded4c4" d="M20 92q-2-10 9-12l13 8h24q14 2 14 18l5 16-7 3-7-13-4 25h-7l1-21H47l-8 22h-7l5-27-6-13-9 1z"/><path fill="${ink}" d="M80 100q10 8 5 26-2-14-8-18zM29 80l3-8 4 10zM33 82q10 4 9 16l-6-10z"/><circle cx="28" cy="88" r="1.6" fill="${ink}"/><path fill="${red}" d="M45 90h20l-3 18H49z"/><path fill="none" stroke="${gold}" stroke-width="2" d="M23 93 46 80"/>` +
    `<g transform="translate(12 -4) scale(.9)"><path fill="${color}" d="M39 66l11-4 11 4 3 30H36z"/>${face}<path fill="${blue}" d="M39 43q4-14 22 0-11-4-22 0z"/><path fill="${gold}" d="M37 43h26v3H37z"/></g>`,
  12: (color) =>
    `<path fill="${red}" d="M36 64q-16 30-14 73h56q2-43-14-73z"/><path fill="#f3ead6" d="M22 126q28 10 56 0v11H22z"/><path fill="none" stroke-width="2.4" d="M28 131v3m9-1v3m9-2v3m9-3v3m9-4v3m9-5v3"/>` +
    tunic(color) +
    face +
    `<path fill="#d9d2c3" d="M42 55q0 22 8 24 8-2 8-24-8 9-16 0z"/><path fill="${gold}" d="m38 43-3-18 9 9 6-13 6 13 9-9-3 18z"/><circle cx="50" cy="37" r="2.4" fill="${red}"/>`,
};

const colors: Record<Suit, string> = { espada: blue, basto: green, oro: '#8a6114', copa: red };
/** El corte del marco identifica el palo, como en la baraja clásica. */
const breaks: Record<Suit, number> = { oro: 0, copa: 1, espada: 2, basto: 3 };

function frame(suit: Suit): string {
  const gaps = breaks[suit];
  const width = 56 / (gaps + 1);
  const line = (y: number) =>
    Array.from({ length: gaps + 1 }, (_, i) => `M${22 + i * width + (i ? 3 : 0)} ${y}H${22 + (i + 1) * width - (i < gaps ? 3 : 0)}`).join('');
  return `<path fill="none" stroke-width="1.4" d="${line(5)}${line(150)}M22 5H5v145h17M78 5h17v145H78"/><path fill="none" stroke-width=".6" d="M8 30v95M92 30v95"/>`;
}

function art({ value, suit }: Card): string {
  const figure = figures[value];
  const color = colors[suit];
  const body = figure
    ? figure(color) + pip(emblems, suit, 79, 68, isLong(suit) ? 0.72 : 0.6, 10)
    : pips(emblems, suit, value);
  const number = (turn: string) =>
    `<text x="10" y="24" ${turn} style="font:700 20px 'Times New Roman',serif" fill="${ink}" stroke="#efe6cf" stroke-width="3.5" paint-order="stroke">${value}</text>`;
  return frame(suit) + body + number('') + number('transform="rotate(180 50 77.5)"');
}

export const melinaDeck: Deck = { ink, art };
