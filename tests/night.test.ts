import { describe, expect, it } from 'vitest';
import { easyRules, normalRules, type HandAction } from '../src/engine';
import { canRescue, Night, progress, readTell } from '../src/game/night/story';
import { Replay } from '../src/game/night/replay';
import { cards } from './helpers';

describe('Una sola noche', () => {
  it.each([15, 30])('siete sellos y reloj monótono a %i', (goal) => {
    const steps = Array.from({ length: goal + 1 }, (_, i) => progress([0, i], goal));
    const clocks = steps.map((p) => p.time);
    expect(clocks).toEqual([...clocks].sort());
    expect(new Set(steps.map((p) => p.seal)).size).toBe(7);
    expect(clocks[0]).toBe('00:00');
    expect(clocks.at(-1)).toBe('05:00');
    expect(progress([0, 0], goal, true).time).toBe('05:00');
    expect(progress([goal, 0], goal, true).time).toBe('06:00');
  });
  it('ofrece una pausa al cruzar varios hitos y no la repite al empatar', () => {
    const n = new Night('M', 30);
    n.closeHand([4, 1], null, 0);
    expect(n.pause).toBe(false);
    n.closeHand([11, 1], null, 0);
    expect(n.pause).toBe(true);
    n.closeHand([11, 10], null, 1);
    expect(n.pause).toBe(false);
    n.closeHand([11, 15], null, 1);
    expect(n.pause).toBe(true);
    n.closeHand([30, 15], 0, 0);
    expect(n.pause).toBe(false);
  });
  it('terminar directamente por falta no ofrece descanso ni revela el duelo', () => {
    const n = new Night('R', 30);
    n.closeHand([30, 0], 0, 0);
    expect(n.pause).toBe(false);
    expect(canRescue(n, 0)).toBe(false);
  });
  it.each(['R', 'M'] as const)('la ruta de Alfredo requiere todas las pruebas en %s', (sister) => {
    for (let mask = 0; mask < 8; mask++) {
      const n = new Night(sister, 15);
      if (mask & 1) n.clues.add(0);
      if (mask & 2) n.clues.add(3);
      if (mask & 4) n.accuse(true);
      expect(canRescue(n, null)).toBe(false);
      expect(canRescue(n, 1)).toBe(false);
      expect(canRescue(n, 0)).toBe(mask === 7);
      n.startRescue();
      expect(canRescue(n, 0)).toBe(false);
    }
  });
  it('las pruebas de otra partida y acusar por azar no sirven', () => {
    const n = new Night('M', 30);
    n.clues.add(0);
    n.clues.add(3);
    n.accuse(false);
    expect(n.soul).toBe(90);
    expect(canRescue(n, 0)).toBe(false);
    n.accuse(true);
    expect(n.soul).toBe(100);
    expect(canRescue(new Night('M', 30), 0)).toBe(false);
  });
  it('el gesto inicial es honesto y más tarde puede mentir', () => {
    const hand = cards('7o', '5b', '1c');
    expect(readTell('R', hand, 1, 8, 0).honest).toBe(true);
    const lie = readTell('M', hand, 4, 0, 0);
    expect(lie.honest).toBe(false);
    expect(lie.evidence).toContain('Tenía');
  });
  it('la apuesta y las pistas afectan el alma sin desbordes', () => {
    const n = new Night('R', 15);
    n.bet = true;
    n.closeHand([0, 4], null, 1);
    expect(n.soul).toBe(85);
    expect(n.bet).toBe(false);
    n.changeSoul(-100);
    expect(n.soul).toBe(0);
    n.changeSoul(200);
    expect(n.soul).toBe(100);
  });
  it('separa los destinos según vidas y objeto personal', () => {
    const n = new Night('R', 30);
    expect(n.ending(false)[0]).toBe('El primer colectivo');
    n.attempts--;
    n.clues.add(2);
    n.accuse(true);
    expect(n.ending(true)[0]).toBe('La letra chica');
    n.clues.add(1);
    expect(n.ending(true)[0]).toBe('Una silla a tu lado');
  });
  it.each([normalRules, easyRules])('restaura marcador y mano alternada tras envido y mazo', (rules) => {
    const replay = new Replay(rules),
      match = replay.create();
    const apply = (a: HandAction) => {
      match.apply(a);
      replay.add(a);
    };
    apply({ type: 'envido', player: 0, call: 'envido' });
    apply({ type: 'noQuiero', player: 1 });
    apply({ type: 'mazo', player: 0 });
    replay.checkpoint();
    match.startNextHand();
    replay.next();
    apply({ type: 'mazo', player: 1 });
    const back = replay.restore();
    expect(back.score).toEqual([1, 1]);
    expect(back.hand.actor).toBe(1);
    expect(back.handCount).toBe(2);
    expect(back.hand.getView().remainingCards[0]).toHaveLength(3);
  });
});

describe('Fin de partido', () => {
  it('una falta querida puede cerrar sin handFinished y sin una mano extra', () => {
    const match = new Replay(normalRules).create();
    match.apply({ type: 'envido', player: 0, call: 'faltaEnvido' });
    const events = match.apply({ type: 'quiero', player: 1 });
    expect(match.winner).not.toBeNull();
    expect(events.some((e) => e.type === 'matchFinished')).toBe(true);
    expect(events.some((e) => e.type === 'handFinished')).toBe(false);
    const n = new Night('R', 30);
    n.closeHand(match.score, match.winner, match.winner!);
    expect(n.pause).toBe(false);
    expect(canRescue(n, match.winner)).toBe(false);
  });
});
