import { describe, expect, it, vi } from 'vitest';
import { encounterPose } from '../src/game/night/encounter';
import { dialogue } from '../src/game/night/story';
import { resources } from '../src/game/night/stage';

vi.mock('phaser', () => ({}));

describe('Gestos de Don Alfredo durante el encuentro', () => {
  it.each([false, true])('reserva el repasador para el diálogo de lluvia (recuerdo: %s)', (heard) => {
    const lines = dialogue(heard);
    expect(lines.filter((line) => encounterPose(line.id) === 'repasador').map((line) => line.id)).toEqual(['rain']);
    expect(resources).toContain('repasador');
    expect(lines.map((line) => encounterPose(line.id))).not.toContain('AD4');
  });

  it('mantiene los gestos sin marca antes de revelar la historia y utiliza el reloj en su diálogo', () => {
    expect(['where', 'girl', 'aloneHere', 'inn', 'rainReply', 'hello', 'limbo'].map(encounterPose))
      .toEqual(['AA1', 'AA1', 'AA1', 'AA1', 'AA5', 'AA4', 'AA5']);
    expect(encounterPose('pulseGone')).toBe('AD2');
    expect(encounterPose('watchReply')).toBe('AD2');
    expect(encounterPose('watchSilence')).toBe('AA5');
    expect(encounterPose('register')).toBe('AB9');
  });

  it('todos los cuadros usados por la introducción pertenecen a un recurso precargado', () => {
    for (const line of [...dialogue(false), ...dialogue(true), { id: 'register' }]) {
      const pose = encounterPose(line.id);
      expect(resources).toContain(pose === 'repasador' ? pose : pose.slice(0, 2));
    }
    expect(encounterPose('constructor')).toBe('AA1');
  });
});
