/** Disposición de las pintas, común a todos los mazos. */
import type { Suit } from '../../../engine';
import { isLong, type Emblems } from './types';

type Spot = readonly [x: number, y: number];
const grid: Record<number, readonly Spot[]> = {
  2: [[50, 50], [50, 108]],
  3: [[50, 40], [50, 80], [50, 120]],
  4: [[31, 50], [69, 50], [31, 108], [69, 108]],
  5: [[31, 46], [69, 46], [50, 79], [31, 112], [69, 112]],
  6: [[35, 46], [67, 46], [35, 81], [67, 81], [35, 116], [67, 116]],
  7: [[35, 46], [67, 46], [35, 82], [67, 82], [35, 118], [67, 118], [51, 64]],
};

export function pip(emblems: Emblems, suit: Suit, x: number, y: number, size: number, turn = 0): string {
  return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${emblems[suit]}</g>`;
}

export function pips(emblems: Emblems, suit: Suit, value: number): string {
  const at = (x: number, y: number, size: number, turn = 0) => pip(emblems, suit, x, y, size, turn);
  const long = isLong(suit);
  if (value === 1) return at(52, 79, long ? 1.9 : 1.85);
  if (long && value === 2) return at(50, 80, 1.55, -30) + at(50, 80, 1.55, 30);
  if (long && value === 3) return at(50, 80, 1.5, -28) + at(50, 80, 1.5, 28) + at(50, 80, 1.6);
  const size = long ? (value < 4 ? 0.7 : 0.55) : value < 4 ? 0.92 : value < 6 ? 0.78 : 0.68;
  return grid[value].map(([x, y]) => at(x, y, size)).join('');
}
