import { describe, expect, it } from 'vitest';
import { handWinner, type TrickResult } from '../src/engine';

describe('ganador de la mano por bazas', () => {
  const cases: [TrickResult[], 0 | 1, 0 | 1 | null][] = [
    [[0], 0, null],
    [[0, 0], 1, 0],
    [[0, 1], 1, null],
    [[0, 1, 1], 0, 1],
    [[0, 1, 'parda'], 1, 0],
    [['parda', 1], 0, 1],
    [['parda', 'parda'], 0, null],
    [['parda', 'parda', 1], 0, 1],
    [['parda', 'parda', 'parda'], 1, 1],
    [[1, 'parda'], 0, 1],
  ];

  it.each(cases)('%j con mano %i -> %s', (results, mano, expected) => {
    expect(handWinner(results, mano)).toBe(expected);
  });
});
