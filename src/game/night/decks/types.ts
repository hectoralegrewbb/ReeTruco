import type { Card, Suit } from '../../../engine';

/** Un mazo sabe dibujar el interior de una carta en un viewBox de 100×155. */
export interface Deck {
  /** Color de trazo por defecto del SVG. */
  ink: string;
  art(card: Card): string;
}

export type Emblems = Record<Suit, string>;
export const isLong = (suit: Suit) => suit === 'espada' || suit === 'basto';
