import { describe, expect, it } from 'vitest';
import { IllegalActionError, TrucoHand, type HandEvent, type PlayerId } from '../src/engine';
import { c, cards } from './helpers';

// Jugador 0: 33 de envido, cartas medias. Jugador 1: 1 de espada y 1 de basto.
const p0 = cards('7c', '6c', '4o');
const p1 = cards('1e', '1b', '12o');

function newHand(mano: PlayerId = 0, falta = 99): TrucoHand {
  return new TrucoHand({ mano, cards: [p0, p1], faltaEnvidoResolver: () => falta });
}

const finished = (events: HandEvent[]) => events.find((e) => e.type === 'handFinished');

describe('mano de truco', () => {
  it('sin cantos gana quien gana dos bazas y vale 1', () => {
    const hand = newHand();
    hand.apply({ type: 'playCard', player: 0, card: c('7c') });
    hand.apply({ type: 'playCard', player: 1, card: c('1e') });
    expect(hand.actor).toBe(1);
    hand.apply({ type: 'playCard', player: 1, card: c('1b') });
    const events = hand.apply({ type: 'playCard', player: 0, card: c('6c') });
    expect(finished(events)).toEqual({ type: 'handFinished', winner: 1, points: 1, reason: 'tricks' });
    expect(hand.isFinished).toBe(true);
  });

  it('no deja jugar fuera de turno ni cartas ajenas', () => {
    const hand = newHand();
    expect(() => hand.apply({ type: 'playCard', player: 1, card: c('1e') })).toThrow(IllegalActionError);
    expect(() => hand.apply({ type: 'playCard', player: 0, card: c('1e') })).toThrow(IllegalActionError);
  });

  it('envido querido da puntos al de más tantos', () => {
    const hand = newHand();
    hand.apply({ type: 'envido', player: 0, call: 'envido' });
    expect(hand.actor).toBe(1);
    const [event] = hand.apply({ type: 'quiero', player: 1 });
    expect(event).toMatchObject({ type: 'envidoResolved', winner: 0, points: 2, envidoPoints: [33, 1] });
    expect(hand.actor).toBe(0);
  });

  it('envido no querido da 1 al que cantó', () => {
    const hand = newHand();
    hand.apply({ type: 'envido', player: 0, call: 'envido' });
    hand.apply({ type: 'envido', player: 1, call: 'realEnvido' });
    const [event] = hand.apply({ type: 'noQuiero', player: 0 });
    expect(event).toMatchObject({ winner: 1, points: 2, accepted: false });
  });

  it('falta envido usa el valor del partido', () => {
    const hand = newHand(0, 17);
    hand.apply({ type: 'envido', player: 0, call: 'faltaEnvido' });
    const [event] = hand.apply({ type: 'quiero', player: 1 });
    expect(event).toMatchObject({ winner: 0, points: 17 });
  });

  it('el pie puede cantar envido después de que el mano tiró', () => {
    const hand = newHand();
    hand.apply({ type: 'playCard', player: 0, card: c('4o') });
    expect(hand.legalActions(1).some((a) => a.type === 'envido')).toBe(true);
    hand.apply({ type: 'playCard', player: 1, card: c('12o') });
    expect(hand.legalActions(0).some((a) => a.type === 'envido')).toBe(false);
  });

  it('el envido está primero ante el truco', () => {
    const hand = newHand();
    hand.apply({ type: 'truco', player: 0 });
    hand.apply({ type: 'envido', player: 1, call: 'envido' });
    hand.apply({ type: 'quiero', player: 0 });
    // Vuelve a responder el truco el mismo jugador.
    expect(hand.getView().pendingCall).toEqual({ kind: 'truco', caller: 0 });
    expect(hand.actor).toBe(1);
  });

  it('truco no querido paga 1, retruco no querido paga 2', () => {
    const first = newHand();
    first.apply({ type: 'truco', player: 0 });
    expect(finished(first.apply({ type: 'noQuiero', player: 1 }))).toMatchObject({ winner: 0, points: 1 });

    const second = newHand();
    second.apply({ type: 'truco', player: 0 });
    second.apply({ type: 'truco', player: 1 });
    expect(finished(second.apply({ type: 'noQuiero', player: 0 }))).toMatchObject({ winner: 1, points: 2 });
  });

  it('solo quien quiso puede subir y el vale cuatro es el tope', () => {
    const hand = newHand();
    hand.apply({ type: 'truco', player: 0 });
    hand.apply({ type: 'quiero', player: 1 });
    expect(hand.legalActions(0).some((a) => a.type === 'truco')).toBe(false);
    hand.apply({ type: 'playCard', player: 0, card: c('7c') });
    hand.apply({ type: 'truco', player: 1 });
    hand.apply({ type: 'truco', player: 0 });
    expect(hand.getView().trucoPendingLevel).toBe(4);
    expect(hand.legalActions(1).some((a) => a.type === 'truco')).toBe(false);
    hand.apply({ type: 'quiero', player: 1 });
    expect(hand.getView().trucoLevel).toBe(4);
  });

  it('después de querer el truco ya no hay envido', () => {
    const hand = newHand();
    hand.apply({ type: 'truco', player: 0 });
    hand.apply({ type: 'quiero', player: 1 });
    expect(hand.legalActions(0).some((a) => a.type === 'envido')).toBe(false);
  });

  it('irse al mazo da lo querido al rival', () => {
    const hand = newHand();
    hand.apply({ type: 'truco', player: 0 });
    hand.apply({ type: 'quiero', player: 1 });
    expect(finished(hand.apply({ type: 'mazo', player: 0 }))).toMatchObject({ winner: 1, points: 2, reason: 'mazo' });
  });

  it('en parda la siguiente baza la empieza el mano', () => {
    const hand = new TrucoHand({
      mano: 1,
      cards: [cards('3e', '4e', '5e'), cards('3o', '6o', '7o')],
      faltaEnvidoResolver: () => 0,
    });
    hand.apply({ type: 'playCard', player: 1, card: c('3o') });
    hand.apply({ type: 'playCard', player: 0, card: c('3e') });
    expect(hand.getView().trickResults).toEqual(['parda']);
    expect(hand.actor).toBe(1);
  });
});
