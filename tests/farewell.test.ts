import { afterEach, describe, expect, it } from 'vitest';
import { farewell } from '../src/game/night/farewell';
import { languages, setLanguage, t } from '../src/game/night/i18n';
import { dialogue, Night } from '../src/game/night/story';

afterEach(() => setLanguage('es'));

describe('Del primer reloj al amanecer', () => {
  it.each(Object.keys(languages))('cierra cada destino en %s sin alterar las condiciones', (lang) => {
    setLanguage(lang);
    for (const sister of ['R', 'M'] as const) {
      const n = new Night(sister, 15);
      for (const [lives, stay, soul, route] of [
        [3, false, 100, 'bus'],
        [3, true, 100, 'notHere'],
        [2, false, 60, 'part'],
        [2, true, 59, 'print'],
        [2, true, 60, 'seat'],
      ] as const) {
        n.attempts = lives;
        n.soul = soul;
        n.clues.add(sister === 'M' ? 2 : 1);
        n.caught = 1;
        expect(n.outcome(stay)).toBe(route);
        const result = n.ending(stay);
        const pages = farewell(route, sister, false, result, 'AD1');
        expect(pages).toHaveLength(4);
        expect(pages.at(-1)?.title).toBe(result[0]);
        expect(pages.filter((p) => p.text === result[1])).toHaveLength(1);
        expect(pages.every((p) => !!p.text && !!p.pose)).toBe(true);
        const withAnswer = farewell(route, sister, true, result, 'AD1');
        const home = route === 'bus' || route === 'part' || route === 'notHere';
        expect(withAnswer.some((p) => p.text === t('replyBeat'))).toBe(home);
        expect(pages.some((p) => p.text === t('replyBeat'))).toBe(false);
      }
    }
    for (const heard of [true, false]) {
      const actions = dialogue(heard).map((step) => step.id);
      expect(actions.indexOf('pulseGone')).toBeLessThan(actions.indexOf('died'));
      expect(actions.indexOf('watchReply')).toBeLessThan(actions.indexOf('leftCall'));
      expect(actions.at(-1)).toBe('stakes');
    }
  });

  it.each(['dawn', 'shadow', 'doom', 'debt'] as const)('da un cierre específico a %s', (route) => {
    const pages = farewell(route, 'R', false, [t(route), 'texto'], 'AE1');
    expect(pages.length).toBeGreaterThanOrEqual(3);
    expect(pages.at(-1)?.title).toBe(t(route));
    expect(pages.at(-1)?.backdrop).toBe(
      route === 'doom' ? 'dark' : route === 'debt' ? 'room' : 'alba',
    );
    expect(pages.some((p) => p.text === t('clockHome'))).toBe(route === 'dawn');
    expect(pages.some((p) => p.text === t('clockStay'))).toBe(route === 'shadow');
  });
});
