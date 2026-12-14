import { afterEach, describe, expect, it } from 'vitest';
import { c, cards } from './helpers';
import { loadingCount, mainMenu, welcomeDealer, chooseRival } from '../src/game/night/welcome';
import { duration, openingFrame } from '../src/game/night/prologue';
import {
  catalogs,
  language,
  languages,
  selectLanguage,
  setLanguage,
  t,
  displayCard,
} from '../src/game/night/i18n';
import { readTell, tellLine, relics } from '../src/game/night/story';
import { face } from '../src/game/night/cards';

afterEach(() => setLanguage('es'));

describe('El despertar en la pulpería', () => {
  it('el progreso real enciende siete almas y completa el mazo de 40', () => {
    for (const input of [NaN, Infinity, -1, 0])
      expect(loadingCount(input)).toEqual({ cards: 0, souls: 0, percent: 0 });
    expect(loadingCount(0.5)).toEqual({ cards: 20, souls: 3, percent: 50 });
    for (const input of [1, 1.2]) expect(loadingCount(input)).toEqual({ cards: 40, souls: 7, percent: 100 });
  });
  it.each([7600, 11600, 19600])('en el corte de %i ms los ojos ya están cerrados', (ms) => {
    expect(openingFrame(ms - 1, false).scene).not.toBe(openingFrame(ms, false).scene);
    for (const dt of [-100, 0, 100])
      expect(openingFrame(ms + dt, false)).toMatchObject({ closed: 1, line: '' });
  });
  it('con movimiento reducido se mantienen la secuencia y los subtítulos sin parpadeos', () => {
    const lines = new Set<string>();
    for (let ms = 0; ms < duration; ms += 50) {
      const frame = openingFrame(ms, true);
      expect(frame).toEqual({ ...openingFrame(ms, false), closed: 0, done: false });
      if (frame.line) lines.add(frame.line);
    }
    expect([...lines]).toEqual(['call1', 'call2', 'call3', 'call4', 'call5', 'wake']);
    expect(openingFrame(duration, true)).toMatchObject({ scene: 'tavern', done: true });
  });
});
describe('Idioma de la mesa', () => {
  it('respeta el orden de preferencia del navegador y rechaza códigos inválidos', () => {
    expect(selectLanguage(['de-DE', 'PT-br', 'it'])).toBe('pt');
    expect(selectLanguage(['ja-JP'])).toBe('ja');
    expect(selectLanguage(['fr'])).toBe('es');
    setLanguage('it');
    setLanguage('__proto__');
    expect(language()).toBe('it');
  });
  it.each(Object.keys(languages))('el catálogo %s tiene todas las claves y parámetros', (code) => {
    setLanguage(code);
    const catalog = catalogs[language()];
    const params = (s: string) => (s.match(/\{\d+\}/g) ?? []).sort();
    expect(Object.keys(catalog).sort()).toEqual(Object.keys(catalogs.es).sort());
    for (const [key, value] of Object.entries(catalog)) {
      expect(value.trim(), key).not.toBe('');
      expect(params(value), key).toEqual(params(catalogs.es[key as keyof typeof catalog]));
    }
    expect(mainMenu()).toContain('value="' + code + '" selected');
    expect(mainMenu()).toContain(t('start'));
    expect(mainMenu()).toContain('data-mode="15"');
    expect(mainMenu()).toContain('data-mode="30"');
    expect(mainMenu()).not.toMatch(/data-r=|Malena|Melina/);
    for (const goal of [15, 30] as const) {
      const dealer = welcomeDealer(goal, false);
      expect(dealer).toContain(t('rules', goal));
      expect(dealer).toContain(t('intro'));
      expect(dealer).not.toMatch(/data-r=|Malena|Melina/);
      expect(welcomeDealer(goal, true)).toContain(t('envidoRule'));
      const rivals = chooseRival(goal);
      expect(rivals).toContain(t('choose'));
      expect(rivals).toContain(t('goal', goal));
      expect(rivals).toContain('data-r="M"');
      expect(rivals).toContain('data-r="R"');
      expect(rivals).toContain('id="play" disabled');
      expect(rivals).not.toContain('data-mode');
    }
    expect(relics[0].title).toBe(t('clock'));
    for (const rival of ['R', 'M', 'D'] as const) {
      expect(face(c('1e'), rival)).toContain('aria-label="' + displayCard(c('1e')) + '"');
      const honest = readTell(rival, cards('1e', '4c', '5b'), 5, 0, 1);
      const bluff = readTell(rival, cards('4e', '4c', '5b'), 5, 0, 0);
      expect(bluff.honest).toBe(false);
      expect(honest.honest).toBe(true);
      expect(bluff.pose).toBe(honest.pose);
      for (const n of [1, 2]) expect(tellLine(rival, bluff.pose, n)).toBe(tellLine(rival, honest.pose, n));
      expect(tellLine(rival, bluff.pose, 1)).not.toBe(tellLine(rival, bluff.pose, 2));
    }
  });
});

describe('El encargo de la nena', () => {
  it('reserva el nombre del crupier y separa las dos mitades del mensaje', () => {
    expect(duration).toBe(24000);
    expect(openingFrame(12999, false).line).toBe('');
    expect(openingFrame(13000, false).line).toBe('call4');
    expect(openingFrame(15600, false).line).toBe('');
    expect(openingFrame(16100, false).line).toBe('call5');
    expect(openingFrame(18800, false).line).toBe('');
    expect(openingFrame(21100, true).line).toBe('wake');
    for (const pack of Object.values(catalogs)) {
      expect(pack.loading + pack.manVoice + pack.wake).not.toMatch(/Alfredo|アルフレド/);
      expect(pack.call4).toMatch(/Alfredo|アルフレド/);
      expect(pack.onLeft + pack.onRight + pack.withHer).not.toMatch(/Malena|Melina/);
    }
  });
});
