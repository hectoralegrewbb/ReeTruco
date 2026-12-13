export type PlayerId = 0 | 1;

export type Suit = 'espada' | 'basto' | 'oro' | 'copa';

/** Valores de la baraja española de 40 cartas (sin 8 ni 9). */
export type CardValue = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 10 | 11 | 12;

export interface Card {
  readonly suit: Suit;
  readonly value: CardValue;
}

export type Rng = () => number;

export const otherPlayer = (player: PlayerId): PlayerId => (player === 0 ? 1 : 0);
