import { describe, expect, it, vi } from 'vitest';
import { TableScene } from '../src/game/scenes/tableScene';

vi.mock('phaser', () => ({ Scene: class {} }));

// Sin lienzo ni temporizadores. Solo se sustituyen el dibujo y la espera de la IA.
function table() {
  const scene = new TableScene();
  scene.init({ rival: 'R' });
  scene['render'] = vi.fn();
  scene['scheduleAi'] = vi.fn();
  return scene;
}

describe('Regreso a la mesa', () => {
  it.each(['menu', 'book'] as const)('un doble toque en %s reanuda la misma mano', (panel) => {
    const scene = table();
    const hand = scene['match'].hand;
    scene['popup'](panel);
    expect(scene['panel']).toBe(panel);
    scene['popup'](panel);
    expect(scene['panel']).toBe('play');
    expect(scene['match'].hand).toBe(hand);
  });

  it.each(['play', 'room', 'wager', 'end', 'soul'] as const)(
    'conserva el origen %s al cambiar de panel',
    (origin) => {
      const scene = table();
      scene['open'](origin);
      scene['popup']('menu');
      scene['open']('help');
      scene['popup']('book');
      scene['popup']('menu');
      scene['open']('quit');
      scene['popup']('menu');
      expect(scene['previous']).toBe(origin);
      scene['popup']('menu');
      expect(scene['panel']).toBe(origin);
    },
  );
});
