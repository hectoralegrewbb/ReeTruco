import { describe, expect, it } from 'vitest';
import { crossing, crossings, Tail } from '../src/game/night/tail';
import { hasTail } from '../src/game/night/tailArt';

describe('Colas de las hermanas', () => {
  it.each(Object.keys(crossings) as (keyof typeof crossings)[])(
    '%s gira sin saltos y con arrastre',
    (kind) => {
      for (const s of [0, 0.5, 1]) {
        expect(crossing(kind, 0, s).side).toBe(1);
        expect(crossing(kind, 1, s).side).toBe(-1);
        expect(crossing(kind, 1, s).lift).toBeCloseTo(0);
        let prior = 1;
        for (let t = 0; t <= 100; t++) {
          const { side } = crossing(kind, t / 100, s);
          expect(Math.abs(prior - side)).toBeLessThan(0.13);
          prior = side;
        }
      }
      expect(crossing(kind, 0.55, 0).side).not.toBeCloseTo(crossing(kind, 0.55, 1).side);
    },
  );

  it('distingue los cuatro recorridos', () => {
    expect(crossing('sweep', 0.5, 0).lift).toBeGreaterThan(0);
    expect(crossing('arch', 0.5, 0).lift).toBeLessThan(0);
    expect(crossing('feint', 0.24, 0).side).toBeLessThan(crossing('feint', 0.44, 0).side);
    expect(crossing('whip', 0.75, 0).side).toBe(-1);
  });

  it.each([false, true])('recorre los ocho cruces incluso con cambios de gesto, Melina = %s', (m) => {
    const t = new Tail(m);
    const poses = m ? ['MB3', 'MB9', 'MD3', 'MB8'] : ['RB3', 'RE2', 'RE4', 'RD4'];
    const seen = new Set<string>();
    let prior = 1,
      flips = 0;
    let minY = 0,
      maxY = -400,
      maxX = 0;
    const cycle = Object.values(crossings).reduce(
      (sum, { rest, duration }) => sum + 2 * (rest + duration),
      0,
    );
    for (let i = 0; i < Math.ceil(cycle * (m ? 1.12 : 1) * 30) + 1; i++) {
      const f = t.sample(poses[Math.floor(i / 40) % 4], 1 / 30, 185);
      if (f.progress > 0) seen.add(f.kind + f.direction);
      if (!f.progress && prior !== f.direction) {
        flips++;
        prior = f.direction;
        expect(Math.sign(f.x)).toBe(prior);
      }
      maxX = Math.max(maxX, Math.abs(f.x + 44 * Math.cos(f.angle)));
      for (const { x, y } of f.points) {
        maxX = Math.max(maxX, Math.abs(x));
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
    expect(seen.size).toBe(8);
    expect(flips).toBe(8);
    expect(maxX).toBeLessThan(185);
    expect(minY).toBeGreaterThan(-400);
    expect(maxY).toBeLessThanOrEqual(-9.99);
  });

  it('no avanza en movimiento reducido ni salta al volver de otra pestaña', () => {
    const t = new Tail(false);
    const first = t.sample('RB3', 0, 250, true);
    expect(t.sample('RB3', 60, 250, true)).toEqual(first);
    expect(t.sample('RB3', 60, 250).progress).toBe(0);
  });

  it('reserva la capa para poses de las hermanas, incluidos cantos y furia', () => {
    for (const sheet of ['RA', 'RB', 'RC', 'RD', 'RE', 'RF', 'MB', 'MC', 'MD', 'ME']) {
      for (let i = 1; i <= (['RA', 'MB', 'MC'].includes(sheet) ? 9 : 6); i++)
        expect(hasTail(sheet + i)).toBe(true);
    }
    for (const id of ['MA6', 'MA7', 'MA8', 'ira']) expect(hasTail(id)).toBe(true);
    for (const id of ['DB3', 'AB3', 'DE5', 'AC1', 'unknown', 'constructor']) expect(hasTail(id)).toBe(false);
  });
});
