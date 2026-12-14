import { describe, expect, it } from 'vitest';
import {
  dealDelay,
  dealDuration,
  dealStep,
  flight,
  intensity,
  landing,
  poseAt,
  release,
} from '../src/game/night/choreography';
import { actorPlacement, stageLayout } from '../src/game/night/stageLayout';
import { idlePose, playPose } from '../src/game/night/rivalHand';

describe('Animación de la mesa', () => {
  it.each([0, 1])('alterna las seis cartas desde el jugador mano %i', (mano) => {
    const order = [0, 1, 2].flatMap((i) => [dealDelay(i, mano, mano), dealDelay(i, 1 - mano, mano)]);
    expect(order).toEqual([0, 1, 2, 3, 4, 5].map((i) => i * dealStep));
    expect(order[5] + dealDuration).toBeLessThan(820);
  });
  it.each(['R', 'M', 'D'] as const)('%s elige antes de soltar y respeta la cantidad restante', (id) => {
    const first = playPose(id, 2);
    expect(poseAt(first, release - 1, false)).toBe(id + 'B4');
    expect(poseAt(first, release, false)).toBe(id + 'B5');
    expect(landing).toBe(release + flight);
    expect(poseAt(first, 0, true)).toBe(first);
    for (const count of [2, 1, 0]) expect(idlePose(id, count)).not.toBe(id + 'B3');
  });
  it('la impaciencia termina y no vuelve al reiniciarse el ciclo', () => {
    expect(poseAt('RB3', 18100, false)).toBe('RF1');
    for (const time of [17000, 21000, 30000, 47000]) expect(poseAt('RB3', time, false)).toBe('RB3');
    expect(poseAt('RB3', 18100, true)).toBe('RB3');
  });
  it.each(['ira', 'ME5', 'DE5'])('entrada, sostén y salida de %s sin destellos', (id) => {
    expect([0, 280, 1100, 1840, 2100].map((t) => intensity(id, t, false))).toEqual([0, 1, 1, 1, 0]);
    expect(poseAt(id, 900, false)).toBe(id);
    expect(intensity(id, 0, true)).toBe(1);
    expect(poseAt(id, 0, true)).toBe(id);
    expect(intensity('MB3', 900, false)).toBe(0);
  });
  it.each([
    [320, 568],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1877, 934],
    [740, 360],
  ])('apoyo de las poses en %i x %i', (w, h) => {
    const view = stageLayout(w, h);
    for (const id of ['AB3', 'RB3', 'RB5', 'MB3', 'MB5', 'DB3', 'DB5', 'RE1', 'MD2', 'DE5', 'ira']) {
      const pose = actorPlacement(id, view);
      expect(pose.bottom - pose.size).toBeGreaterThan(0);
      expect(pose.bottom).toBeGreaterThan(view.edge);
      expect(pose.bottom - view.edge).toBeLessThanOrEqual(pose.size * 0.14);
    }
  });
});
