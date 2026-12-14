import type { Card } from '../../engine';
import es from './locales/es';
import en from './locales/en';
import ja from './locales/ja';
import it from './locales/it';
import pt from './locales/pt';

export const languages = {
  es: 'Español (AR)',
  en: 'English',
  ja: '日本語',
  it: 'Italiano',
  pt: 'Português (BR)',
};
export type Language = keyof typeof languages;
export type Message = keyof typeof es;
export const catalogs: Record<Language, typeof es> = { es, en, ja, it, pt };
export function supported(code: string): code is Language {
  return Object.hasOwn(languages, code);
}
export function selectLanguage(tags: readonly string[]): Language {
  for (const tag of tags) {
    const short = tag.toLowerCase().split('-')[0];
    if (supported(short)) return short;
  }
  return 'es';
}
let current: Language = typeof document === 'undefined' ? 'es' : selectLanguage(navigator.languages);
export const language = () => current;
export function setLanguage(code: string) {
  if (!supported(code)) return;
  current = code;
  if (typeof document !== 'undefined')
    document.documentElement.lang = code === 'es' ? 'es-AR' : code === 'pt' ? 'pt-BR' : code;
}
export function t(id: Message, ...args: (string | number)[]) {
  return catalogs[current][id].replace(/\{(\d+)\}/g, (_, n) => String(args[n]));
}
export function displayCard(card: Card) {
  return t('card', card.value, t(card.suit));
}
export const exclaim = (line: string) =>
  (current === 'es' ? '¡' : '') + line + (current === 'ja' ? '！' : '!');
