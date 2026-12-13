import { cardLabel, type Card, type Suit } from '../../engine';

const emblems: Record<Suit, string> = {
  espada:
    '<path fill="#adcada" d="M32 2 40 14 36 65H28L24 14Z"/><path d="M32 10v54" fill="none"/><path fill="#d39b39" d="M11 59q21 9 42 0v10H35v13l4 4-7 5-7-5 4-4V69H11Z"/>',
  oro: '<circle cx="32" cy="45" r="28" fill="#e8ab3e"/><circle cx="32" cy="45" r="22" fill="#ffda6a"/><path fill="#e69b22" d="m32 24 4 15 14-7-10 12 12 8-15-1-5 15-5-15-15 1 12-8-10-12 14 7Z"/>',
  basto:
    '<path fill="#55824c" d="M25 88l2-36-8-8 7-3-7-20L30 4l14 9-5 19 9-5-10 20-1 26 3 13-8 3Z"/><path fill="none" d="M32 16v23l-6-11m7 20-2 33M18 38Q4 28 10 21q10 6 8 17M44 55q3-12 13-12-3 10-13 12"/>',
  copa: '<path fill="#df9a2f" d="M6 19h52L44 53 36 58v14l15 6v6H13v-6l15-6V58l-8-5Z"/><path fill="#be3731" d="M9 25h46l-6 16H15Z"/><ellipse cx="32" cy="18" rx="27" ry="6" fill="#f5c65e"/><path d="M16 48h32M24 63h16m-14 4h12"/>',
};
export function face(card: Card, small = false): string {
  return `<span class="face ${card.suit} ${small ? 'small' : ''}" role="img" aria-label="${cardLabel(card)}">
    <b>${card.value}</b><svg viewBox="0 0 64 94" aria-hidden="true" stroke="#542f18" stroke-width="2.3" stroke-linejoin="round">${emblems[card.suit]}</svg>
    <i>${card.suit}</i></span>`;
}

export function escapeText(s: string) {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
