import { describe, expect, it } from 'vitest';
import { easyRules, normalRules, TrucoMatch, type Dealer } from '../src/engine';
import { cards } from './helpers';

const fixedDealer: Dealer = () => [cards('7c', '6c', '4o'), cards('1e', '1b', '12o')];

describe('partido', () => {
  it('suma puntos y alterna el mano', () => {
    const match = new TrucoMatch({ rules: normalRules, dealer: fixedDealer });
    expect(match.hand.mano).toBe(0);
    match.apply({ type: 'mazo', player: 0 });
    expect(match.score).toEqual([0, 1]);
    match.startNextHand();
    expect(match.hand.mano).toBe(1);
    expect(match.handCount).toBe(2);
  });

  it('no arranca otra mano si la actual sigue', () => {
    const match = new TrucoMatch({ rules: normalRules, dealer: fixedDealer });
    expect(() => match.startNextHand()).toThrow();
  });

  it('falta envido en malas termina el partido al instante', () => {
    const match = new TrucoMatch({ rules: normalRules, dealer: fixedDealer });
    match.apply({ type: 'envido', player: 0, call: 'faltaEnvido' });
    const events = match.apply({ type: 'quiero', player: 1 });
    expect(match.score).toEqual([30, 0]);
    expect(match.winner).toBe(0);
    expect(events.at(-1)).toEqual({ type: 'matchFinished', winner: 0 });
    expect(() => match.apply({ type: 'mazo', player: 0 })).toThrow();
  });

  it('modo fácil termina a 15', () => {
    const match = new TrucoMatch({ rules: easyRules, dealer: fixedDealer });
    let hands = 0;
    while (match.winner === null) {
      if (match.hand.isFinished) {
        match.startNextHand();
        continue;
      }
      if (match.hand.actor === 1) {
        match.apply({ type: 'mazo', player: 1 });
        hands++;
      } else {
        match.apply(match.hand.legalActions(0)[0]);
      }
    }
    expect(hands).toBe(15);
    expect(match.score).toEqual([15, 0]);
    expect(match.winner).toBe(0);
  });

  it('un partido aleatorio jugado al azar siempre termina', () => {
    let seed = 7;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const match = new TrucoMatch({ rules: normalRules, rng });
    let guard = 0;
    while (match.winner === null && guard++ < 5000) {
      if (match.hand.isFinished) {
        match.startNextHand();
        continue;
      }
      const actor = match.hand.actor!;
      const options = match.hand.legalActions(actor);
      match.apply(options[Math.floor(rng() * options.length)]);
    }
    expect(match.winner).not.toBe(null);
    expect(Math.max(...match.score)).toBe(30);
  });
});
