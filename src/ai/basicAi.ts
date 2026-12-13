import {
  calculateEnvido,
  compareCards,
  trucoRank,
  type Card,
  type EnvidoCall,
  type HandAction,
  type HandView,
  type PlayerId,
  type Rng,
} from '../engine';

/** Contrato de cualquier rival controlado por la máquina. */
export interface TrucoAi {
  decide(view: HandView, legal: readonly HandAction[], player: PlayerId): HandAction;
}

export interface BasicAiOptions {
  readonly rng?: Rng;
  /** Probabilidad de cantar sin tener (farol). 0..1 */
  readonly bluffChance?: number;
}

/**
 * IA heurística simple: solo mira sus cartas y lo que está en la mesa.
 * Las trampas y la personalidad de Malena se montan encima, no acá.
 */
export class BasicAi implements TrucoAi {
  private readonly rng: Rng;
  private readonly bluffChance: number;

  constructor(options: BasicAiOptions = {}) {
    this.rng = options.rng ?? Math.random;
    this.bluffChance = options.bluffChance ?? 0.1;
  }

  decide(view: HandView, legal: readonly HandAction[], player: PlayerId): HandAction {
    if (legal.length === 0) throw new Error('La IA no tiene acciones legales');
    const find = (type: HandAction['type'], call?: EnvidoCall) =>
      legal.find((a) => a.type === type && (call === undefined || (a.type === 'envido' && a.call === call)));
    const envido = calculateEnvido(initialCards(view, player));
    const strength = handStrength(view, player);
    const bluff = this.rng() < this.bluffChance;

    if (view.pendingCall?.kind === 'envido') {
      const hasFalta = view.envidoChain.includes('faltaEnvido');
      if (!hasFalta && envido >= 31) return find('envido', 'realEnvido') ?? find('envido', 'faltaEnvido') ?? find('quiero')!;
      if (envido >= (hasFalta ? 30 : 26) || bluff) return find('quiero')!;
      return find('noQuiero')!;
    }

    if (view.pendingCall?.kind === 'truco') {
      const envidoFirst = envido >= 27 ? find('envido', 'envido') : undefined;
      if (envidoFirst) return envidoFirst;
      if (strength >= 0.8 || bluff) return find('truco') ?? find('quiero')!;
      if (strength >= 0.5) return find('quiero')!;
      return find('noQuiero')!;
    }

    if (envido >= 28 || bluff) {
      const call = find('envido', envido >= 31 ? 'realEnvido' : 'envido');
      if (call) return call;
    }
    if (strength >= 0.75 || bluff) {
      const truco = find('truco');
      if (truco) return truco;
    }
    return this.chooseCard(view, legal, player);
  }

  private chooseCard(view: HandView, legal: readonly HandAction[], player: PlayerId): HandAction {
    const playable = legal.filter((a): a is Extract<HandAction, { type: 'playCard' }> => a.type === 'playCard');
    if (playable.length === 0) return legal[0];
    const sorted = [...playable].sort((a, b) => compareCards(a.card, b.card));
    const trick = view.tricks[view.tricks.length - 1];
    const rivalCard = trick[player === 0 ? 1 : 0];

    if (rivalCard) {
      // Gana con la más baja posible; si no puede, tira la peor.
      return sorted.find((a) => compareCards(a.card, rivalCard) > 0) ?? sorted[0];
    }
    // Primera: tira una del medio para no regalar la mejor. Después: la mejor.
    if (view.trickResults.length === 0 && sorted.length === 3) return sorted[1];
    return sorted[sorted.length - 1];
  }
}

export function initialCards(view: HandView, player: PlayerId): Card[] {
  const played = view.tricks.map((trick) => trick[player]).filter((c): c is Card => c !== null);
  return [...view.remainingCards[player], ...played];
}

/** 0..1 según las cartas que quedan y las bazas ganadas. */
export function handStrength(view: HandView, player: PlayerId): number {
  const remaining = view.remainingCards[player];
  const won = view.trickResults.filter((r) => r === player).length;
  const lost = view.trickResults.filter((r) => r !== player && r !== 'parda').length;
  const best = remaining.length ? Math.max(...remaining.map(trucoRank)) / 14 : 0;
  return Math.max(0, Math.min(1, best + won * 0.3 - lost * 0.3));
}
