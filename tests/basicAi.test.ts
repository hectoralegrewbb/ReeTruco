import { describe, expect, it } from 'vitest';
import { BasicAi } from '../src/ai/basicAi';
import { normalRules, TrucoHand, TrucoMatch } from '../src/engine';
import { c, cards } from './helpers';

const noBluff = new BasicAi({ rng: () => 0.99 });

function handWith(p1: string[]) {
  return new TrucoHand({ mano: 0, cards: [cards('4c', '5o', '6b'), cards(...p1)], faltaEnvidoResolver: () => 30 });
}

describe('IA básica', () => {
  it('quiere el envido con muchos tantos y no quiere con pocos', () => {
    const strong = handWith(['7e', '6e', '4b']);
    strong.apply({ type: 'envido', player: 0, call: 'envido' });
    expect(noBluff.decide(strong.getView(), strong.legalActions(1), 1).type).not.toBe('noQuiero');

    const weak = handWith(['12e', '4b', '5o']);
    weak.apply({ type: 'envido', player: 0, call: 'envido' });
    expect(noBluff.decide(weak.getView(), weak.legalActions(1), 1).type).toBe('noQuiero');
  });

  it('gana la baza con la carta más baja que alcanza', () => {
    const hand = handWith(['1e', '3o', '12b']);
    hand.apply({ type: 'playCard', player: 0, card: c('6b') });
    const action = noBluff.decide(hand.getView(), hand.legalActions(1).filter((a) => a.type === 'playCard'), 1);
    expect(action).toEqual({ type: 'playCard', player: 1, card: c('12b') });
  });

  it('siempre devuelve una acción legal en partidos completos', () => {
    let seed = 3;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let game = 0; game < 20; game++) {
      const match = new TrucoMatch({ rules: normalRules, rng });
      const ai = new BasicAi({ rng });
      let guard = 0;
      while (match.winner === null && guard++ < 5000) {
        if (match.hand.isFinished) {
          match.startNextHand();
          continue;
        }
        const actor = match.hand.actor!;
        const action = ai.decide(match.hand.getView(), match.hand.legalActions(actor), actor);
        expect(match.hand.isLegal(action)).toBe(true);
        match.apply(action);
      }
      expect(match.winner).not.toBe(null);
    }
  });
});
