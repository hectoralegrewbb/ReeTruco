import { afterEach, describe, expect, it } from 'vitest';
import { createDeck, trucoRank } from '../src/engine';
import { handTell, claimReply } from '../src/game/night/story';
import { Humor, humorText } from '../src/game/night/humor';
import { languages, setLanguage, type Language } from '../src/game/night/i18n';
import { cards } from './helpers';

afterEach(() => setLanguage('es'));
const fold = { fold: true, lostOne: true, lost: true, lastFour: false };
const normal = { fold: false, lostOne: false, lost: false, lastFour: false };
describe('Humor infernal', () => {
  it.each(Object.keys(languages) as Language[])('tiene seis remates por voz y escenas en %s', (lang) => {
    setLanguage(lang);
    const book = humorText();
    for (const actor of 'RMAD')
      expect(Object.keys(book).filter((k) => new RegExp('^' + actor + '[1-6]$').test(k))).toHaveLength(6);
    expect(Object.values(book).every((x) => x.trim() && !/[<>]/.test(x))).toBe(true);
    expect(new Humor('R').reply('mate', '')).toBe(book.R3);
    expect(new Humor('M').reply('prayer', '')).toBe(book.M1);
    expect(new Humor('D').reply('ace', '')).toBe(book.D1);
  });
  it('separa las 9880 manos y verifica las dos afirmaciones, con y sin farol', () => {
    const deck = createDeck(),
      counts = [0, 0, 0];
    let errors = 0;
    for (let i = 0; i < 40; i++)
      for (let j = i + 1; j < 40; j++)
        for (let k = j + 1; k < 40; k++) {
          const hand = [deck[i], deck[j], deck[k]];
          const rank = Math.max(...hand.map(trucoRank));
          counts[rank < 9 ? 0 : rank < 11 ? 1 : 2]++;
          for (const roll of [0, 1])
            for (const n of [1, 2]) {
              const tell = handTell('R', hand, 4, 0, roll, n);
              const truth = roll === 1,
                good = rank >= (n === 1 ? 9 : 11);
              if (
                tell.honest !== truth ||
                (tell.pose === 'RC1') !== (good === truth) ||
                !!tell.lowTwo !== (n === 1 && good !== truth) ||
                (n === 1 && tell.remark !== (good === truth ? humorText().highR : humorText().lowR))
              )
                errors++;
            }
        }
    expect(counts).toEqual([3276, 3864, 2740]);
    expect(errors).toBe(0);
  });
  it('33 de envido no invalidan el comentario sobre el 2', () => {
    const t = handTell('M', cards('6c', '7c', '4o'), 3, 0, 0, 3);
    expect(t.honest).toBe(true);
    expect(t.remark).toBe(humorText().lowM);
    expect(t.evidence).toContain('33');
    expect(claimReply('M', t, [])).toBeUndefined();
  });
  it.each(['R', 'M', 'D'] as const)('misma pose y frase sin delatar la mentira de %s', (who) => {
    const hand = cards('3o', '4b', '5c');
    const lie = handTell(who, hand, 4, 0, 0, 3),
      truth = handTell(who, cards('4b', '5c', '6e'), 4, 0, 1, 3);
    expect(lie.pose).toBe(truth.pose);
    expect(lie.remark).toBe(truth.remark);
    expect(claimReply(who, handTell(who, hand, 4, 0, 1, 2), hand)).toBeUndefined();
    const h = new Humor(who);
    expect(h.special('ask')).toBe('');
    h.readClaim(claimReply(who, lie, hand)!);
    expect(h.special('ask')).toBe(humorText()[`ask${who}`]);
    h.readClaim('deny');
    expect(h.choices).toEqual([]);
  });
  it('no menciona oros, copas ni tres inexistentes', () => {
    const hand = cards('2b', '4e', '5b');
    for (const who of ['R', 'M', 'D'] as const)
      expect(claimReply(who, handTell(who, hand, 5, 1, 0, 1), hand)).toBe('deny');
  });
  it.each(['R', 'M'] as const)('la puerta recuerda solo una frase elegida con %s', (who) => {
    const h = new Humor(who);
    h.close(fold);
    expect(h.choices).toEqual(['call']);
    expect(h.summoned).toBe(false);
    expect(h.special('call')).toBe(humorText()[`call${who}`]);
    h.close(fold);
    expect(h.choices).toEqual([]);
    expect(new Humor('D', h.summoned).summoned).toBe(true);
    const quiet = new Humor(who);
    quiet.close(fold);
    quiet.close(normal);
    expect(quiet.special('call')).toBe('');
    expect(quiet.summoned).toBe(false);
  });
  it('descarta interrupciones y deja dos manos completas entre remates automáticos', () => {
    const h = new Humor('R');
    h.close(fold);
    h.close(fold);
    expect(h.opening(3, false, false)).toBe(humorText().R4);
    expect(h.auto('A2', 5)).toBe('');
    expect(h.auto('A2', 6)).toBe(humorText().A2);
    expect(h.auto('A2', 10)).toBe('');
    h.close({ ...normal, lastFour: true });
    expect(h.opening(11, false, true)).toBe('');
    expect(h.opening(12, false, false)).toBe('');
    expect(h.reply('prayer', 'base')).toBe(humorText().R1);
    expect(h.reply('prayer', 'base')).toBe('base');
  });
  it('el saco solo se retoma tras perder una mano sin terminar el duelo', () => {
    const h = new Humor('D');
    expect(h.opening(9, false, false)).toBe('');
    expect(h.opening(10, true, false)).toBe(humorText().D6);
    h.close(fold);
    expect(h.opening(11, true, false)).toBe(humorText().bus);
    h.close(normal);
    expect(h.opening(12, true, false)).toBe('');
    expect(new Humor('R').opening(10, true, false)).toBe('');
  });
  it('la restauración descarta cualquier reclamo y réplica pendientes', () => {
    const h = new Humor('M');
    h.returned(false, true);
    h.readClaim('askM');
    h.discard();
    expect(h.choices).toEqual([]);
    expect(h.opening(5, false, false)).toBe('');
  });
});

describe('Prioridad de las réplicas', () => {
  it('el contrato y el mate compartido dan lugar a comentarios distintos', () => {
    const h = new Humor('M');
    h.returned(false, true);
    expect(h.opening(4, false, false)).toBe(humorText().M4);
    h.returned(true, true);
    expect(h.opening(8, false, false)).toBe(humorText().A5);
    h.returned(false, true);
    expect(h.opening(13, false, false)).toBe('');
  });
  it('el saludo de revancha depende de la rival y el apodo', () => {
    for (const [who, alias, expected] of [
      ['R', true, 'A6'],
      ['R', false, ''],
      ['M', false, 'M6'],
    ] as const) {
      const h = new Humor(who);
      h.rematch(alias);
      expect(h.opening(1, false, false)).toBe(expected ? humorText()[expected] : '');
    }
  });
  it('la ayuda conserva la primera lectura y la exploración se comenta una sola vez', () => {
    const h = new Humor('M');
    expect(h.help(1)).toBe('');
    expect(h.help(1)).toBe(humorText().A3);
    expect(h.explore(5)).toBe(humorText().A4);
    expect(h.explore(9)).toBe('');
    expect(new Humor('D').help(1)).toBe(humorText().D5);
  });
  it('si coinciden la puerta y el reclamo solo se consume una respuesta', () => {
    const h = new Humor('M');
    h.close(fold);
    h.readClaim('askM');
    expect(h.choices).toEqual(['call', 'ask']);
    expect(h.special('ask')).toBe(humorText().askM);
    expect(h.special('call')).toBe('');
    expect(h.summoned).toBe(false);
  });
});
