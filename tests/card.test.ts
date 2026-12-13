import { describe, expect, it } from 'vitest';
import { compareCards, createDeck, dealHands, seededRng, shuffle, trucoRank } from '../src/engine';
import { c } from './helpers';

describe('mazo', () => {
  it('tiene 40 cartas únicas sin 8 ni 9', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(40);
    expect(new Set(deck.map((card) => `${card.value}${card.suit}`)).size).toBe(40);
    expect(deck.some((card) => (card.value as number) === 8 || (card.value as number) === 9)).toBe(false);
  });

  it('mezcla de forma reproducible con semilla', () => {
    const a = shuffle(createDeck(), seededRng(42));
    const b = shuffle(createDeck(), seededRng(42));
    expect(a).toEqual(b);
    expect(a).not.toEqual(createDeck());
  });

  it('reparte 3 y 3 empezando por el mano', () => {
    const deck = createDeck();
    const [p0, p1] = dealHands(deck, 1);
    expect(p1[0]).toEqual(deck[0]);
    expect(p0[0]).toEqual(deck[1]);
    expect(p0).toHaveLength(3);
    expect(p1).toHaveLength(3);
  });
});

describe('jerarquía', () => {
  const order = ['1e', '1b', '7e', '7o', '3c', '2c', '1c', '12c', '11c', '10c', '7c', '6c', '5c', '4c'];

  it('respeta el orden del truco', () => {
    for (let i = 0; i < order.length - 1; i++) {
      expect(trucoRank(c(order[i]))).toBeGreaterThan(trucoRank(c(order[i + 1])));
    }
  });

  it('los falsos empatan entre sí', () => {
    expect(compareCards(c('1c'), c('1o'))).toBe(0);
    expect(compareCards(c('7c'), c('7b'))).toBe(0);
    expect(compareCards(c('3e'), c('3o'))).toBe(0);
  });
});
