import { describe, expect, it } from 'vitest';
import {
  acceptedEnvidoPoints,
  calculateEnvido,
  envidoWinner,
  faltaEnvidoPoints,
  easyRules,
  nextEnvidoCalls,
  normalRules,
  rejectedEnvidoPoints,
} from '../src/engine';
import { cards } from './helpers';

describe('cálculo de tantos', () => {
  it.each([
    [['7e', '6e', '1b'], 33],
    [['12o', '11o', '4c'], 20],
    [['7e', '5e', '6e'], 33],
    [['1e', '2b', '3o'], 3],
    [['10e', '11b', '12o'], 0],
    [['7c', '12c', '4b'], 27],
  ])('%j = %i', (hand, expected) => {
    expect(calculateEnvido(cards(...hand))).toBe(expected);
  });

  it('en empate gana el mano', () => {
    expect(envidoWinner([28, 28], 1)).toBe(1);
    expect(envidoWinner([30, 28], 1)).toBe(0);
  });
});

describe('cadena de cantos', () => {
  it('limita las combinaciones válidas', () => {
    expect(nextEnvidoCalls([])).toEqual(['envido', 'realEnvido', 'faltaEnvido']);
    expect(nextEnvidoCalls(['envido', 'envido'])).toEqual(['realEnvido', 'faltaEnvido']);
    expect(nextEnvidoCalls(['realEnvido'])).toEqual(['faltaEnvido']);
    expect(nextEnvidoCalls(['faltaEnvido'])).toEqual([]);
  });

  it('suma lo querido', () => {
    expect(acceptedEnvidoPoints(['envido'], 0)).toBe(2);
    expect(acceptedEnvidoPoints(['envido', 'envido'], 0)).toBe(4);
    expect(acceptedEnvidoPoints(['envido', 'realEnvido'], 0)).toBe(5);
    expect(acceptedEnvidoPoints(['envido', 'envido', 'realEnvido'], 0)).toBe(7);
    expect(acceptedEnvidoPoints(['envido', 'faltaEnvido'], 12)).toBe(12);
  });

  it('no quiero paga lo anterior o 1', () => {
    expect(rejectedEnvidoPoints(['envido'])).toBe(1);
    expect(rejectedEnvidoPoints(['realEnvido'])).toBe(1);
    expect(rejectedEnvidoPoints(['envido', 'realEnvido'])).toBe(2);
    expect(rejectedEnvidoPoints(['envido', 'envido', 'realEnvido'])).toBe(4);
    expect(rejectedEnvidoPoints(['envido', 'envido', 'realEnvido', 'faltaEnvido'])).toBe(7);
  });
});

describe('falta envido', () => {
  it('en malas gana el partido', () => {
    expect(faltaEnvidoPoints([5, 10], 0, normalRules)).toBe(25);
    expect(faltaEnvidoPoints([5, 10], 1, normalRules)).toBe(20);
  });

  it('en buenas da lo que le falta al que va ganando', () => {
    expect(faltaEnvidoPoints([20, 10], 1, normalRules)).toBe(10);
    expect(faltaEnvidoPoints([20, 10], 0, normalRules)).toBe(10);
  });

  it('en modo fácil siempre lo que le falta al que va ganando', () => {
    expect(faltaEnvidoPoints([3, 6], 0, easyRules)).toBe(9);
  });
});
