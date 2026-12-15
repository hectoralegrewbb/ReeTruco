import { afterEach, describe, expect, it } from 'vitest';
import { Conversation, chatText, nickname, phrase, type Topic } from '../src/game/night/chat';
import es from '../src/game/night/chat/es';
import en from '../src/game/night/chat/en';
import itIT from '../src/game/night/chat/it';
import pt from '../src/game/night/chat/pt';
import ja from '../src/game/night/chat/ja';
import { setLanguage } from '../src/game/night/i18n';
import { scoreSheet } from '../src/game/night/hud';

const start = { cards: 3, envido: true, tie: false, seal: 1, smile: true, glance: false, waited: false };
const end = (chat: Conversation) => chat.close(false, 1, [], false);
const choose = (chat: Conversation, id: Topic) => {
  expect(chat.choices(start)).toContain(id);
  return chat.say(id);
};
afterEach(() => setLanguage('es'));

describe('Conversaciones de la pulpería', () => {
  for (const [lang, pack] of Object.entries({ es, en, it: itIT, pt, ja })) {
    it(lang + ' ofrece 30 inicios y 7 continuaciones con dos voces', () => {
      setLanguage(lang);
      const entries = Object.values(pack.lines);
      expect(entries).toHaveLength(37);
      expect(new Set(entries.map((row) => row[0])).size).toBe(37);
      for (const row of entries) {
        expect(row.every((t: string) => t.trim().length > 0)).toBe(true);
        expect(row[1]).not.toBe(row[2]);
      }
      expect(phrase('mate')).toBe(pack.lines.mate[0]);
      expect(choose(new Conversation('M'), 'mate')).toBe(pack.lines.mate[2]);
      expect(choose(new Conversation('R'), 'mate')).toBe(pack.lines.mate[1]);
    });
  }
  it('permite cerrar el cuadro y volver sin gastar ni cambiar la oferta', () => {
    const chat = new Conversation('M');
    expect(chat.say('mate')).toBe('');
    expect(chat.choices(start)).toEqual(['ace', 'teacher', 'mate']);
    expect(chat.say('sorry')).toBe('');
    choose(chat, 'ace');
    expect(chat.say('mate')).toBe('');
    end(chat);
    const deal = chat.choices(start);
    expect(deal).toEqual(chat.choices(start));
    expect(deal).not.toContain('ace');
    expect(deal).not.toContain('teacher');
    expect(deal).not.toContain('mate');
  });
  it('filtra las frases según los hechos visibles, incluso al reabrir', () => {
    const chat = new Conversation('R');
    const late = { ...start, cards: 1, envido: false, smile: false };
    for (let i = 0; i < 50; i++) {
      chat.choices(start);
      const choices = chat.choices(late);
      expect(new Set(choices).size).toBe(3);
      for (const id of [
        'streak',
        'tie',
        'thirty',
        'smile',
        'glance',
        'wait',
        'bring',
        'recognize',
        'middle',
        'prayer',
        'skip',
        'house',
      ])
        expect(choices).not.toContain(id);
      chat.say(choices[i % 3]);
      end(chat);
    }
  });
  it('no indaga en cartas ocultas al evaluar el ancho', () => {
    for (const [shown, reply] of [
      [[], ''],
      [[4, 5], ''],
      [[1], es.copy.truthR],
      [[3, 4, 6], es.copy.lieR],
    ] as const) {
      const chat = new Conversation('R');
      choose(chat, 'ace');
      chat.close(true, 2, shown, false);
      expect(chat.takeAside()).toBe(reply);
      expect(chat.choices(start).includes('boast')).toBe(shown.length === 3);
    }
  });
  it('Malena recuerda quién aceptó el retruco y ganó', () => {
    for (const accepted of [true, false]) {
      const chat = new Conversation('R');
      choose(chat, 'mate');
      chat.close(true, 3, [3, 7], accepted);
      expect(chat.takeAside()).toBe(accepted ? chatText().respect : '');
      expect(chat.light).toBe(accepted ? 'warm' : '');
    }
  });
  it('una acusación injusta abre una disculpa', () => {
    const chat = new Conversation('R');
    choose(chat, 'mate');
    chat.accuseWrongly();
    end(chat);
    expect(chat.takeAside()).toBe(es.copy.offended);
    expect(chat.cup).toBe('far');
    expect(choose(chat, 'sorry')).toBe(es.lines.sorry[1]);
    expect(chat.cup).toBe('center');
  });
  it('la invitación sola no da por hecho que compartieron el mate', () => {
    const chat = new Conversation('M');
    choose(chat, 'mate');
    end(chat);
    chat.readContract();
    expect(chat.takeAside()).toBe('');
    expect(chat.choices(start)).toContain('alfredo');
  });
  it('compartir el mate o pedir otro cambia la reacción al contrato', () => {
    for (const id of ['stay', 'own'] as const) {
      const chat = new Conversation('M');
      choose(chat, 'mate');
      end(chat);
      choose(chat, id);
      expect(chat.cup).toBe(id === 'stay' ? 'near' : 'two');
      end(chat);
      chat.readContract();
      expect(chat.takeAside()).toBe(id === 'stay' ? es.copy.door : '');
      expect(choose(chat, 'alfredo')).toBe(es.lines.alfredo[2]);
    }
  });
  it.each(['R', 'M'] as const)('darle espacio a %s deja dos manos antes de la confidencia', (who) => {
    const chat = new Conversation(who);
    choose(chat, 'teacher');
    end(chat);
    expect(chat.choices(start)).toEqual(['insist', 'home', 'space']);
    choose(chat, 'space');
    end(chat);
    expect(chat.takeAside()).toBe('');
    end(chat);
    expect(chat.takeAside()).toBe(who === 'M' ? es.copy.secretM : es.copy.secretR);
    expect(chat.takeAside()).toBe('');
  });
  it('normaliza el apodo y escapa el tanteador', () => {
    expect(nickname('  José  Luis ')).toBe('José Luis');
    expect(nickname('みどり')).toBe('みどり');
    for (const input of [null, {}, '<img>', '1234567890123', 'a\u202eb', '\u200b', 'a\nb'])
      expect(nickname(input)).toBe('');
    expect(scoreSheet([1, 0], 'Melina', 15, 1, '<img>')).not.toContain('<img>');
  });
  it('la cuarta pared siempre está activa y tiene un límite de una vez por partido', () => {
    const chat = new Conversation('R', { alias: 'Nico' });
    chat.returned();
    expect(chat.takeAside()).toContain(', Nico');
    chat.notebook();
    chat.notebook();
    expect(chat.takeAside()).toBe('');
    chat.rematch();
    expect(chat.takeAside()).toContain('Nico');
  });
  it('también se activa sin apodo y sin configurar un perfil', () => {
    const other = new Conversation('M');
    expect(other.alias).toBe('');
    other.returned();
    expect(other.takeAside()).toBe(es.copy.returnM);
    other.returned();
    expect(other.takeAside()).toBe('');
  });
  it('solo cuenta dos consultas de libreta en la misma mano', () => {
    const other = new Conversation('M', { alias: '' });
    other.notebook();
    end(other);
    other.notebook();
    expect(other.takeAside()).toBe('');
    other.notebook();
    expect(other.takeAside()).toBe(es.copy.bookM);
    other.rematch();
    expect(other.takeAside()).toBe(es.copy.anonM);
  });
});
