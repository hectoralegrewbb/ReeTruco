import { language, type Language } from '../i18n';
import type { Sister } from '../story';
import es from './es';
import en from './en';
import pt from './pt';
import ja from './ja';
import it from './it';

export type Topic = keyof typeof es.lines;
type Cue = keyof typeof es.copy;
interface Catalog {
  copy: Record<Cue, string>;
  lines: Record<Topic, readonly [string, string, string]>;
}
const books: Record<Language, Catalog> = { es, en, pt, it, ja };
export const chatText = () => books[language()].copy;
export const phrase = (topic: Topic) => books[language()].lines[topic][0];

export interface Profile {
  alias: string;
  wall: boolean;
}
export function nickname(value: unknown) {
  if (typeof value !== 'string') return '';
  const alias = value.normalize('NFC').trim().replace(/ +/g, ' ');
  return /^[\p{L}\p{N}][\p{L}\p{N}\p{M} .’'-]{0,11}$/u.test(alias) ? alias : '';
}

const options: Topic[][] = [
  ['ace', 'dry', 'house', 'skip', 'thirty', 'prayer', 'easy', 'streak', 'middle', 'fold'],
  ['teacher', 'read', 'smile', 'glance', 'door', 'dawn', 'trust', 'wait', 'tie', 'alone'],
  ['mate', 'alive', 'remind', 'fear', 'stay', 'bring', 'last', 'seat', 'miss', 'recognize'],
];
export interface Situation {
  cards: number;
  envido: boolean;
  tie: boolean;
  seal: number;
  smile: boolean;
  glance: boolean;
  waited: boolean;
}

// Exclusivamente hechos públicos de esta noche. No recibe el mazo ni el estado de la IA.
export class Conversation {
  private used: Topic[] = [];
  private offers: Topic[] = [];
  private follow: Topic[] = [];
  private current?: Topic;
  private hands = 0;
  private wins = 0;
  private mate = false;
  private shared = false;
  private contract = false;
  private secretAt = 0;
  private bluffAt = 0;
  private next?: Cue;
  private wallUsed = false;
  private visits = 0;
  private wallLine?: Cue;
  private previous: Topic[] = [];
  private lastSpoken?: Topic;
  cup: 'near' | 'far' | 'two' | 'center' | '' = '';
  light: 'warm' | 'cold' | '' = '';
  alias: string;
  wall: boolean;

  constructor(
    private sister: Sister,
    profile?: Profile,
  ) {
    this.alias = nickname(profile?.alias);
    this.wall = profile?.wall === true;
  }

  private available(id: Topic, s: Situation) {
    switch (id) {
      case 'house':
      case 'skip':
      case 'middle':
      case 'prayer':
        return s.cards === 3;
      case 'thirty':
        return s.envido;
      case 'streak':
        return this.wins >= 2;
      case 'tie':
        return s.tie;
      case 'smile':
        return s.smile;
      case 'glance':
        return s.glance;
      case 'wait':
        return s.waited;
      case 'fear':
        return this.used.length > 0;
      case 'bring':
      case 'recognize':
        return s.seal >= 5 && this.lastSpoken !== 'bring' && this.lastSpoken !== 'recognize';
      default:
        return true;
    }
  }

  choices(s: Situation): readonly Topic[] {
    // Las ofertas solo cambian si una jugada invalida alguna de ellas.
    if (this.offers.length === 3 && this.offers.every((id) => this.available(id, s))) return this.offers;
    const result = this.follow.slice(0, 3);
    for (const group of options) {
      if (result.length === 3) break;
      const pool = group.filter((id) => !result.includes(id) && this.available(id, s));
      const oldest = pool.sort((a, b) => this.used.lastIndexOf(a) - this.used.lastIndexOf(b));
      const fresh = oldest.filter((id) => !this.used.includes(id));
      const newOffers = fresh.filter((id) => !this.previous.includes(id));
      const candidates = newOffers.length ? newOffers : fresh;
      // La primera mano ofrece el ejemplo de la mesa. Después varía al repartir.
      const pick =
        this.hands === 0 || !candidates.length
          ? oldest[0]
          : candidates[Math.floor(Math.random() * candidates.length)];
      result.push(pick);
    }
    this.offers = result;
    return result;
  }
  say(id: Topic) {
    if (this.current || !this.offers.includes(id)) return '';
    this.current = id;
    this.used = this.used.filter((t) => t !== id);
    this.used.push(id);
    this.follow = [];
    const who = this.sister;
    if (id === 'teacher') this.follow = ['insist', 'home', 'space'];
    if (id === 'space') this.secretAt = this.hands + 2;
    if (id === 'mate') {
      this.mate = true;
      this.cup = 'center';
      if (who === 'M') this.follow = ['stay', 'own'];
    }
    if (id === 'boast' || id === 'ace') this.bluffAt = 0;
    if (id === 'own') {
      this.mate = false;
      this.shared = false;
      this.light = 'cold';
      this.cup = 'two';
    }
    if (id === 'sorry') {
      this.mate = true;
      this.cup = 'center';
    }
    if (id === 'stay' && who === 'M' && this.mate) {
      this.shared = true;
      this.light = 'cold';
      this.cup = 'near';
      return chatText().share;
    }
    return books[language()].lines[id][who === 'R' ? 1 : 2];
  }
  private offer(id: Topic) {
    if (!this.used.includes(id) && !this.follow.includes(id)) this.follow = [id, ...this.follow].slice(0, 3);
  }
  accuseWrongly() {
    if (this.sister === 'R' && this.mate) {
      this.next = 'offended';
      this.mate = false;
      this.offer('sorry');
    }
  }
  readContract() {
    if (this.contract) return;
    this.contract = true;
    this.offer('alfredo');
    if (this.shared) this.next = 'door';
  }

  close(won: boolean, level: number, shown: readonly number[], acceptedRetruco: boolean) {
    this.hands++;
    this.wins = won ? this.wins + 1 : 0;
    this.lastSpoken = this.current;
    this.previous = this.offers;
    if (this.mate && this.sister === 'R' && won && acceptedRetruco && level >= 3) {
      this.next = 'respect';
      this.mate = false;
    }
    if (!this.next && this.current === 'ace') {
      if (shown.includes(1)) this.next = this.sister === 'R' ? 'truthR' : 'truthM';
      else if (shown.length === 3) {
        this.next = this.sister === 'R' ? 'lieR' : 'lieM';
        this.offer('boast');
        this.bluffAt = this.hands;
      }
    } else if (!this.next && this.bluffAt && this.hands > this.bluffAt && shown.length && level >= 2) {
      this.next = this.sister === 'R' ? 'strongR' : 'strongM';
      this.bluffAt = 0;
    }
    this.resetHand();
  }

  resetHand() {
    this.current = undefined;
    this.offers = [];
    this.visits = 0;
    this.light = '';
  }
  rematch() {
    this.wins = 0;
    this.resetHand();
    this.wallUsed = false;
    this.wallLine = undefined;
    this.scheduleWall(
      this.alias ? (this.sister === 'R' ? 'againR' : 'againM') : this.sister === 'R' ? 'anonR' : 'anonM',
    );
  }
  toggleWall() {
    this.wall = !this.wall;
    this.wallLine = undefined;
    this.visits = 0;
  }
  private scheduleWall(id: Cue) {
    if (this.wall && !this.wallUsed && !this.wallLine) this.wallLine = id;
  }
  notebook() {
    if (this.wall && ++this.visits === 2) this.scheduleWall(this.sister === 'R' ? 'bookR' : 'bookM');
  }
  returned() {
    this.scheduleWall(this.sister === 'R' ? 'returnR' : 'returnM');
  }
  takeAside() {
    const copy = chatText();
    if (this.next) {
      const id = this.next;
      this.next = undefined;
      if (id === 'respect') this.cup = 'near';
      if (id === 'offended') this.cup = 'far';
      this.light = id === 'respect' ? 'warm' : id === 'door' ? 'cold' : '';
      return copy[id];
    }
    if (this.secretAt && this.hands >= this.secretAt) {
      this.secretAt = 0;
      this.light = this.sister === 'R' ? 'warm' : 'cold';
      return this.sister === 'R' ? copy.secretR : copy.secretM;
    }
    if (!this.wallLine || !this.wall || this.wallUsed) return '';
    const text = copy[this.wallLine];
    this.wallUsed = true;
    this.wallLine = undefined;
    return text.replace('{n}', this.alias ? (language() === 'ja' ? '、' : ', ') + this.alias : '');
  }
}
