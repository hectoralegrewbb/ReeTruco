/** Carta en pantalla: cada rival reparte con su propio mazo. */
import { displayCard as cardLabel } from './i18n';
import { type Card } from '../../engine';
import type { Rival } from './story';
import { diabloDeck } from './decks/diablo';
import { malenaDeck } from './decks/malena';
import { melinaDeck } from './decks/melina';
import type { Deck } from './decks/types';

const decks: Record<Rival, Deck> = { R: malenaDeck, M: melinaDeck, D: diabloDeck };

export function face(card: Card, rival: Rival, small = false): string {
  const deck = decks[rival];
  return `<span class="face deck-${rival} ${card.suit} ${small ? 'small' : ''}" role="img" aria-label="${cardLabel(card)}">
    <svg viewBox="0 0 100 155" aria-hidden="true" stroke="${deck.ink}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">
    ${deck.art(card)}
    </svg></span>`;
}

export function escapeText(s: string) {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
