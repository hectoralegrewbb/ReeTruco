import { randomDealer, TrucoMatch, type Card, type HandAction, type MatchRules } from '../../engine';

/** Reconstruye el último descanso sin escribir el marcador ni acceder a las cartas privadas del motor. */
export class Replay {
  private deals: [Card[], Card[]][] = [];
  private actions: HandAction[][] = [[]];
  private saved = 0;
  private dealer = randomDealer();
  constructor(private rules: MatchRules) {}
  create() {
    let index = 0;
    return new TrucoMatch({
      rules: this.rules,
      dealer: (mano) => {
        const slot = index++;
        return (this.deals[slot] ??= this.dealer(mano));
      },
    });
  }
  add(action: HandAction) {
    this.actions[this.actions.length - 1].push(action);
  }
  next() {
    this.actions.push([]);
  }
  checkpoint() {
    this.saved = this.actions.length;
  }
  restore() {
    this.actions = this.actions.slice(0, this.saved);
    this.deals = this.deals.slice(0, this.saved);
    const match = this.create();
    for (const turn of this.actions) {
      for (const action of turn) match.apply(action);
      match.startNextHand();
    }
    this.next();
    return match;
  }
}
