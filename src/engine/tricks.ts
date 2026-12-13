import { compareCards } from './card';
import type { Card, PlayerId } from './types';

/** Resultado de una baza: el ganador o 'parda'. */
export type TrickResult = PlayerId | 'parda';

export function resolveTrick(cards: readonly [Card, Card]): TrickResult {
  const diff = compareCards(cards[0], cards[1]);
  if (diff === 0) return 'parda';
  return diff > 0 ? 0 : 1;
}

/**
 * Decide el ganador de la mano según las bazas jugadas, o null si sigue.
 * - Parda en primera: define la segunda (o la tercera si también es parda).
 * - Parda en segunda o tercera: gana quien ganó la primera.
 * - Tres pardas: gana el mano.
 */
export function handWinner(results: readonly TrickResult[], mano: PlayerId): PlayerId | null {
  if (results.length < 2) return null;
  const [first, second, third] = results;

  if (first === 'parda') {
    if (second !== 'parda') return second;
    if (third === undefined) return null;
    return third === 'parda' ? mano : third;
  }

  if (second === 'parda' || second === first) return first;
  if (third === undefined) return null;
  return third === 'parda' ? first : third;
}
