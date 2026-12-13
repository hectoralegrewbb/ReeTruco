import { describe, expect, it } from 'vitest';
import { actorPlacement, room, stageLayout } from '../src/game/night/stageLayout';

const screens = [
  [1672, 941],
  [844, 390],
  [390, 800],
  [768, 1024],
  [2560, 1080],
] as const;

describe('geometría de la mesa', () => {
  it.each(screens)('%i×%i: sin estirar el fondo y la rival entera sobre el borde', (w, h) => {
    const view = stageLayout(w, h);
    expect(view.roomY).toBeLessThanOrEqual(0);
    expect(view.edge - view.actorSize * 0.93).toBeGreaterThanOrEqual(0);
    if (w >= h * 0.85) expect(room.width * view.scale).toBeGreaterThanOrEqual(w - 0.01);
  });

  it('oculta el corte de los bustos detrás de la mesa', () => {
    const view = stageLayout(1672, 941);
    const bust = actorPlacement('RA1', view);
    expect(bust.bottom - bust.size * bust.crop).toBeCloseTo(view.edge);
    expect(actorPlacement('RB3', view).crop).toBe(0);
  });
});
