import type { Card, CardValue, Suit } from '../src/engine';

const suitCodes: Record<string, Suit> = { e: 'espada', b: 'basto', o: 'oro', c: 'copa' };

/** c('1e') -> 1 de espada */
export function c(code: string): Card {
  const suit = suitCodes[code.slice(-1)];
  const value = Number(code.slice(0, -1)) as CardValue;
  return { suit, value };
}

export const cards = (...codes: string[]): Card[] => codes.map(c);
