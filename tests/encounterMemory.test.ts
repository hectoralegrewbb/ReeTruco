import { afterEach, expect, it, vi } from 'vitest';
import { forget, met, remember } from '../src/game/night/encounterMemory';
afterEach(() => vi.unstubAllGlobals());

it('solo revela las caras con marca válida y permite repetir el encuentro sin borrar las notas', () => {
  const data = new Map([
    ['reetruco.libreta.v1', '["nota"]'],
    ['reetruco.encuentro.v1', 'false'],
  ]);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key),
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key),
  });
  expect(met()).toBe(false);
  remember();
  expect(met()).toBe(true);
  expect(data.get('reetruco.encuentro.v1')).toBe('1');
  forget();
  expect(met()).toBe(false);
  expect(data.size).toBe(1);
  expect(data.get('reetruco.libreta.v1')).toBe('["nota"]');
});
it('recuerda la presentación durante la sesión si se deniega el acceso al almacenamiento', () => {
  const fail = () => {
    throw new Error('blocked');
  };
  vi.stubGlobal('localStorage', { getItem: fail, setItem: fail, removeItem: fail });
  expect(met()).toBe(false);
  remember();
  expect(met()).toBe(true);
  forget();
  expect(met()).toBe(false);
});
