import { language, type Language } from '../i18n';
import type { Rival } from '../story';
import type { Topic } from '../chat';
import es from './es';
import en from './en';
import pt from './pt';
import it from './it';
import ja from './ja';

type Line = keyof typeof es;
type Joke = Extract<Line, `${'A' | Rival}${number}`>;
export type Special = 'call' | 'ask';
const books: Record<Language, Record<Line, string>> = { es, en, pt, it, ja };
export const humorText = () => books[language()];
const responses: Partial<Record<Topic, Partial<Record<Rival, Joke>>>> = {
  prayer: { R: 'R1', M: 'M1' },
  dry: { R: 'R2' },
  mate: { R: 'R3' },
  seat: { M: 'M2' },
  dawn: { M: 'M3' },
  ace: { D: 'D1' },
};

// Recibe solo sucesos públicos. Nunca recibe la mano del motor ni lee la libreta persistente.
export class Humor {
  private used = new Set<Joke>();
  private last = -Infinity;
  private folds = 0;
  private called = false;
  private offered = new Set<Special>();
  private options: Special[] = [];
  private claim?: Line;
  private pending?: Joke | 'bus';
  private helped = false;
  private explored = false;
  private coat = false;

  constructor(
    private who: Rival,
    called = false,
  ) {
    this.called = called;
  }
  get summoned() {
    return this.called;
  }
  get choices(): readonly Special[] {
    return this.options;
  }
  private offer(id: Special) {
    if (this.offered.has(id)) return;
    this.options.push(id);
    this.offered.add(id);
  }
  // El reclamo se habilita al abrir la libreta después del cierre.
  readClaim(response: Line) {
    if (this.offered.has('ask')) return;
    this.claim = response;
    this.offer('ask');
  }
  special(id: Special) {
    if (!this.options.includes(id)) return '';
    this.options = [];
    const copy = humorText();
    if (id === 'ask') return copy[this.claim ?? 'deny'];
    this.called = true;
    return this.who === 'R' ? copy.callR : copy.callM;
  }
  reply(id: Topic, original: string) {
    const key = responses[id]?.[this.who];
    if (!key || this.used.has(key)) return original;
    this.used.add(key);
    return humorText()[key];
  }
  auto(id: Joke | 'bus', hand: number) {
    if (id === 'bus') return humorText().bus;
    if (this.used.has(id) || hand - this.last < 3) return '';
    this.used.add(id);
    this.last = hand;
    if (id === 'D6') this.coat = true;
    return humorText()[id];
  }
  help(hand: number) {
    const repeat = this.helped;
    this.helped = true;
    return this.who === 'D' ? this.auto('D5', hand) : repeat ? this.auto('A3', hand) : '';
  }
  explore(hand: number) {
    if (this.explored) return '';
    this.explored = true;
    return this.auto('A4', hand);
  }
  returned(contract: boolean, shared: boolean) {
    if (contract) this.pending = 'A5';
    else if (this.who === 'M' && shared) this.pending = 'M4';
  }
  rematch(alias: boolean) {
    this.pending = this.who === 'M' ? 'M6' : alias ? 'A6' : undefined;
  }
  close(result: { fold: boolean; lostOne: boolean; lastFour: boolean; lost: boolean }) {
    this.options = [];
    this.folds = result.fold ? this.folds + 1 : 0;
    if (this.who !== 'D' && result.lostOne) this.offer('call');
    if (this.who === 'R' && this.folds === 2) this.pending = 'R4';
    if (this.who === 'R' && result.lastFour) this.pending = 'R6';
    if (this.who === 'D' && result.fold) this.pending = 'D2';
    if (this.coat && result.lost) {
      this.pending = 'bus';
      this.coat = false;
    }
  }
  opening(hand: number, matchPoint: boolean, blocked: boolean) {
    const id = this.pending;
    this.pending = undefined;
    if (blocked) return '';
    if (id === 'bus') return this.auto(id, hand);
    if (this.who === 'D' && matchPoint && !this.used.has('D6')) return this.auto('D6', hand);
    return id ? this.auto(id, hand) : '';
  }
  discard() {
    this.options = [];
    this.pending = undefined;
    this.folds = 0;
    this.coat = false;
  }
}
