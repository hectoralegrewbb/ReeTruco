import type { Card, CardValue, Suit } from './types';

export const suits: readonly Suit[] = ['espada', 'basto', 'oro', 'copa'];
export const cardValues: readonly CardValue[] = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];

/**
 * Jerarquía del truco. Mayor número = carta más fuerte.
 * 1E > 1B > 7E > 7O > 3 > 2 > 1 falsos > 12 > 11 > 10 > 7 falsos > 6 > 5 > 4
 */
export function trucoRank(card: Card): number {
  const { suit, value } = card;
  if (value === 1 && suit === 'espada') return 14;
  if (value === 1 && suit === 'basto') return 13;
  if (value === 7 && suit === 'espada') return 12;
  if (value === 7 && suit === 'oro') return 11;
  switch (value) {
    case 3: return 10;
    case 2: return 9;
    case 1: return 8;
    case 12: return 7;
    case 11: return 6;
    case 10: return 5;
    case 7: return 4;
    case 6: return 3;
    case 5: return 2;
    case 4: return 1;
  }
}

/** Compara dos cartas: >0 si gana a, <0 si gana b, 0 si es parda. */
export function compareCards(a: Card, b: Card): number {
  return trucoRank(a) - trucoRank(b);
}

/** Valor de la carta para el envido: las figuras (10, 11, 12) valen 0. */
export function envidoValue(card: Card): number {
  return card.value >= 10 ? 0 : card.value;
}

export function sameCard(a: Card, b: Card): boolean {
  return a.suit === b.suit && a.value === b.value;
}

export function cardLabel(card: Card): string {
  return `${card.value} de ${card.suit}`;
}
