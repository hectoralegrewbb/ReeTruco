import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MatchEvent } from '../src/engine';
import { hasTail } from '../src/game/night/tailArt';
import { accusation, banter, greeting, reaction, recordings, voicesEnabled, voicesFor } from '../src/game/night/voices';
import { beatAt, VoicePlayer } from '../src/game/night/voicePlayer';

describe('Interruptor de voces', () => {
  it('apagado, la mesa no recibe ninguna toma', () => {
    expect(voicesEnabled).toBe(false);
    for (const who of ['R', 'M', 'D'] as const) expect(voicesFor(who, 'es')).toEqual([]);
  });
  it('encendido, solo hay tomas en español para las hermanas', () => {
    expect(voicesFor('R', 'es', true)).toBe(recordings.R);
    expect(voicesFor('M', 'es', true)).toBe(recordings.M);
    expect(voicesFor('D', 'es', true)).toEqual([]);
    expect(voicesFor('M', 'en', true)).toEqual([]);
  });
});

describe('Voces de la mesa', () => {
  it('asigna las escenas de cada hermana, con tiempos ordenados y poses propias', () => {
    for (const who of ['R', 'M'] as const) {
      expect(recordings[who]).toHaveLength(who === 'R' ? 3 : 5);
      expect(recordings[who]).toContain(greeting(who).take);
      for (const { beats } of recordings[who]) {
        expect(beats[0][0]).toBe(0);
        beats.forEach(([at, , pose, pace], i) => {
          if (i) expect(at).toBeGreaterThan(beats[i - 1][0]);
          expect(pose[0]).toBe(who);
          expect(hasTail(pose)).toBe(true);
          expect(pace).toBeGreaterThanOrEqual(0);
        });
      }
    }
  });
  it('recupera el gesto y el subtítulo correctos aunque se pierdan cuadros', () => {
    const take = recordings.M[0];
    expect(beatAt(take, 9.37).slice(1)).toEqual(['Te vi cambiar la carta.', 'ME4', 0]);
    expect(beatAt(take, 12)[2]).toBe('MA7');
    expect(beatAt(take, 14.61)[1]).toBe('Portate bien.');
  });
  it('reserva el retruco de Malena para su propio canto a tres', () => {
    const event = { type: 'trucoCalled', player: 1, level: 3 } as const;
    expect(reaction('R', [event], null, 1)?.from).toBe(14.29);
    expect(reaction('R', [{ ...event, player: 0 }], null, 1)).toBeUndefined();
    expect(reaction('R', [{ ...event, level: 4 }], null, 1)).toBeUndefined();
  });
  it('Melina solo susurra su propio retruco y no el vale cuatro', () => {
    const event = { type: 'trucoCalled', player: 1, level: 3 } as const;
    const clip = reaction('M', [event], null, 1)!;
    expect(clip.take.file).toBe('melina-retruco');
    expect(beatAt(clip.take, clip.from!)[1]).toBe('Retruco.');
    expect(reaction('M', [{ ...event, player: 0 }], null, 1)).toBeUndefined();
    for (const level of [2, 4]) expect(reaction('M', [{ ...event, level }], null, 1)).toBeUndefined();
    expect(reaction('D', [event], null, 1)).toBeUndefined();
  });
  it('la confesión requiere pruebas contra Melina y termina antes de la risa', () => {
    const clip = accusation('M', true)!;
    expect(clip.take.file).toBe('melina-trampa');
    expect(beatAt(clip.take, clip.from!)[1]).toBe('Pensé que no me habías visto.');
    expect(clip.to!).toBeLessThan(9.48);
    expect(accusation('M', false)).toBeUndefined();
    expect(accusation('R', true)).toBeUndefined();
    expect(accusation('D', true)).toBeUndefined();
  });
  it('solo menciona un ancho bravo jugado y ganador', () => {
    const event = { type: 'trickResolved', trickIndex: 0, result: 0 } as const;
    const ace = { suit: 'espada', value: 1 } as const;
    expect(reaction('R', [event], ace, 1)?.take.file).toBe('malena-ancho');
    expect(reaction('R', [event], { ...ace, suit: 'basto' }, 1)?.from).toBe(2.65);
    expect(reaction('R', [event], { ...ace, suit: 'oro' }, 1)).toBeUndefined();
    expect(reaction('R', [event], null, 1)).toBeUndefined();
    expect(reaction('R', [], ace, 1)).toBeUndefined();
    expect(reaction('R', [{ ...event, result: 1 }], ace, 1)).toBeUndefined();
  });
  it('Melina anuncia 33 solo si ganó con 33 y se quiso el envido', () => {
    const event: MatchEvent = {
      type: 'envidoResolved',
      accepted: true,
      points: 2,
      winner: 1,
      envidoPoints: [31, 33],
    };
    expect(reaction('M', [event], null, 1)?.from).toBe(10.15);
    expect(reaction('M', [{ ...event, winner: 0, envidoPoints: [33, 33] }], null, 1)).toBeUndefined();
    expect(reaction('M', [{ ...event, accepted: false, envidoPoints: undefined }], null, 1)).toBeUndefined();
    expect(reaction('M', [{ ...event, envidoPoints: [31, 32] }], null, 1)).toBeUndefined();
  });
  it('distingue la respuesta al chamuyo y las derrotas por tres o más puntos', () => {
    const event = { type: 'handFinished', reason: 'tricks', winner: 0, points: 3 } as const;
    expect(reaction('M', [event], null, 1)?.from).toBe(8);
    expect(reaction('M', [{ ...event, winner: 1 }], null, 1)).toBeUndefined();
    expect(reaction('D', [event], null, 1)).toBeUndefined();
    expect(banter('D', 'ace')).toBeUndefined();
    expect(banter('R', 'ace')?.take.file).toBe('malena-revancha');
    expect(banter('M', 'ace')?.take.file).toBe('melina-portate');
  });
});

describe('Reproducción', () => {
  afterEach(() => vi.unstubAllGlobals());
  function setup() {
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('document', { hidden: false });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.stubGlobal('requestAnimationFrame', vi.fn());
    const fetchAudio = vi.fn(async () => new Response(new Uint8Array(4)));
    vi.stubGlobal('fetch', fetchAudio);
    const node = { start: vi.fn(), stop: vi.fn(), disconnect: vi.fn(), connect: vi.fn() };
    const context = {
      state: 'running',
      currentTime: 1,
      decodeAudioData: async () => ({ duration: 16 }),
      createBufferSource: () => node,
    };
    const beat = vi.fn();
    const player = new VoicePlayer(context as unknown as AudioContext, beat);
    return { player, node, fetchAudio, beat };
  }
  it('descarta una respuesta interrumpida durante la carga', async () => {
    const { player, node, beat } = setup();
    const pending = player.play(greeting('M'));
    player.dispose();
    await pending;
    expect(node.start).not.toHaveBeenCalled();
    expect(beat).not.toHaveBeenCalled();
  });
  it('reutiliza la toma y corta la fuente anterior al cambiar de frase', async () => {
    const { player, node, fetchAudio, beat } = setup();
    await player.play(greeting('M'));
    expect(beat.mock.calls[0][0][1]).toBe('');
    await player.play({ take: recordings.M[0] }, true);
    expect(fetchAudio).toHaveBeenCalledTimes(1);
    expect(node.start).toHaveBeenCalledTimes(2);
    expect(node.stop).toHaveBeenCalledOnce();
    player.dispose();
    expect(node.disconnect).toHaveBeenCalledTimes(2);
  });
  it('permite reintentar una escena si la descarga falló', async () => {
    const { player, fetchAudio } = setup();
    fetchAudio.mockResolvedValueOnce(new Response(null, { status: 404 }));
    expect(await player.play(greeting('R'), true)).toBe(false);
    expect(await player.play(greeting('R'), true)).toBe(true);
    player.dispose();
  });
});
