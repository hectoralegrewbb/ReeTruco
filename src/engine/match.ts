import { createDeck, dealHands, shuffle } from './deck';
import { TrucoHand, type HandAction, type HandEvent } from './hand';
import { faltaEnvidoPoints, type MatchRules } from './rules';
import { otherPlayer, type Card, type PlayerId, type Rng } from './types';

export type Dealer = (mano: PlayerId) => [Card[], Card[]];

export type MatchEvent =
  | HandEvent
  | { type: 'scoreChanged'; scores: [number, number] }
  | { type: 'matchFinished'; winner: PlayerId };

export interface MatchOptions {
  readonly rules: MatchRules;
  readonly firstMano?: PlayerId;
  readonly rng?: Rng;
  /** Permite inyectar repartos fijos (tests, tutoriales, trampas guionadas). */
  readonly dealer?: Dealer;
}

export function randomDealer(rng: Rng = Math.random): Dealer {
  return (mano) => dealHands(shuffle(createDeck(), rng), mano);
}

/** Partido completo: encadena manos, suma puntos y detecta al ganador. */
export class TrucoMatch {
  readonly rules: MatchRules;
  private readonly dealer: Dealer;
  private scores: [number, number] = [0, 0];
  private mano: PlayerId;
  private handNumber = 0;
  private currentHand: TrucoHand;
  private matchWinner: PlayerId | null = null;

  constructor(options: MatchOptions) {
    this.rules = options.rules;
    this.dealer = options.dealer ?? randomDealer(options.rng);
    this.mano = options.firstMano ?? 0;
    this.currentHand = this.createHand();
  }

  get hand(): TrucoHand {
    return this.currentHand;
  }

  get score(): readonly [number, number] {
    return [this.scores[0], this.scores[1]];
  }

  get winner(): PlayerId | null {
    return this.matchWinner;
  }

  get handCount(): number {
    return this.handNumber;
  }

  apply(action: HandAction): MatchEvent[] {
    if (this.matchWinner !== null) throw new Error('El partido ya terminó');
    const events: MatchEvent[] = [];
    for (const event of this.currentHand.apply(action)) {
      events.push(event);
      if (event.type === 'envidoResolved' || event.type === 'handFinished') {
        events.push(...this.addPoints(event.winner, event.points));
        if (this.matchWinner !== null) break;
      }
    }
    return events;
  }

  /** Arranca la siguiente mano. El mano alterna en cada mano. */
  startNextHand(): TrucoHand {
    if (this.matchWinner !== null) throw new Error('El partido ya terminó');
    if (!this.currentHand.isFinished) throw new Error('La mano actual no terminó');
    this.mano = otherPlayer(this.mano);
    this.currentHand = this.createHand();
    return this.currentHand;
  }

  private createHand(): TrucoHand {
    this.handNumber++;
    return new TrucoHand({
      mano: this.mano,
      cards: this.dealer(this.mano),
      faltaEnvidoResolver: (winner) => faltaEnvidoPoints(this.scores, winner, this.rules),
    });
  }

  private addPoints(player: PlayerId, points: number): MatchEvent[] {
    this.scores[player] = Math.min(this.rules.targetScore, this.scores[player] + points);
    const events: MatchEvent[] = [{ type: 'scoreChanged', scores: [this.scores[0], this.scores[1]] }];
    if (this.scores[player] >= this.rules.targetScore) {
      this.matchWinner = player;
      events.push({ type: 'matchFinished', winner: player });
    }
    return events;
  }
}
