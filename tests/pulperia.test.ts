import { describe, expect, it, vi } from 'vitest';
import { TableScene } from '../src/game/scenes/tableScene';
import { offsetFor } from '../src/game/night/panorama';
import { canRescue } from '../src/game/night/story';
import { t } from '../src/game/night/i18n';

vi.mock('phaser', () => ({ Scene: class {} }));

function table() {
  const scene = new TableScene();
  scene.init({ rival: 'R', heard: true });
  scene['render'] = vi.fn();
  scene['scheduleAi'] = vi.fn();
  return scene;
}

describe('Recorrer la pulpería', () => {
  it('conserva el punto de vista al girar y acota el desplazamiento', () => {
    expect(offsetFor(0.5, 920, 320)).toBe(300);
    expect(offsetFor(0.5, 1280, 1024)).toBe(128);
    expect(offsetFor(1, 300, 320)).toBe(0);
    expect(offsetFor(-1, 600, 400)).toBe(0);
    expect(offsetFor(2, 600, 400)).toBe(200);
    expect(offsetFor(NaN, 600, 400)).toBe(0);
  });

  it('al volver desde el menú mantiene un canto pendiente, las cartas y la evidencia previa', () => {
    const s = table();
    const match = s['match'];
    match.apply({ type: 'truco', player: match.hand.actor! });
    const before = match.hand.getView();
    expect(before.pendingCall?.kind).toBe('truco');
    s['memo'] = 'pista de la mano';
    s['popup']('menu');
    s['explore']();
    expect(s['panel']).toBe('room');
    s['knocks'] = 1;
    s['leaveRoom']();
    expect(s['panel']).toBe('room');
    s['leaveRoom']();
    expect(s['panel']).toBe('play');
    expect(s['match'].hand.getView()).toEqual(before);
    expect(s['memo']).toBe('pista de la mano');
    expect(s['night'].pause).toBe(false);
  });

  it('permite explorar desde la primera mano cerrada sin avanzar ni simular un descanso', () => {
    const s = table();
    const match = s['match'];
    match.apply({ type: 'mazo', player: match.hand.actor! });
    const hand = match.hand;
    const score = match.score;
    const actions = s['buttonSpecs']();
    expect(actions.map((a) => a.label)).toEqual([t('explore'), t('next')]);
    actions[0].onTap();
    s['leaveRoom']();
    expect(s['match'].hand).toBe(hand);
    expect(s['match'].score).toEqual(score);
    expect(s['night'].pause).toBe(false);
    expect(s['night'].soul).toBe(100);
  });

  it('no consume el pacto ni el descanso al cerrar una vista', () => {
    const s = table();
    s['night'].closeHand([5, 4], null, 0);
    s['night'].peek = true;
    s['night'].changeSoul(-10);
    s['explore']();
    s['leaveRoom']();
    expect(s['night']).toMatchObject({ checkpoint: 1, pause: true, peek: true, soul: 90 });
  });

  it('las pistas siguen necesitando una acusación válida y victoria en la misma partida', () => {
    const s = table();
    const n = s['night'];
    n.clues.add(0);
    n.clues.add(3);
    expect(canRescue(n, 0)).toBe(false);
    n.accuse(true);
    expect(canRescue(n, null)).toBe(false);
    expect(canRescue(n, 0)).toBe(true);
    n.startRescue();
    expect(canRescue(n, 0)).toBe(false);
  });

  it('no vuelve a abrir la sala una vez decidido el partido', () => {
    const s = table();
    const match = s['match'];
    while (match.winner === null) {
      match.apply({ type: 'mazo', player: match.hand.actor! });
      if (match.winner === null) match.startNextHand();
    }
    expect(s['buttonSpecs']().map((a) => a.label)).toEqual([t('ending')]);
    s['explore']();
    expect(s['panel']).toBe('play');
  });

  it('escribe un único desenlace aunque el jugador toque dos veces', () => {
    const s = table();
    const write = vi.spyOn(s['book'], 'write');
    s['choose'](false);
    s['choose'](false);
    expect(write).toHaveBeenCalledTimes(1);
    expect(s['goodbye'].at(-1)?.title).toBe(t('bus'));
  });
});
