import { sameCard } from './card';
import {
  acceptedEnvidoPoints,
  calculateEnvido,
  envidoWinner,
  nextEnvidoCalls,
  rejectedEnvidoPoints,
  type EnvidoCall,
} from './envido';
import { handWinner, resolveTrick, type TrickResult } from './tricks';
import { otherPlayer, type Card, type PlayerId } from './types';

export type HandAction =
  | { type: 'playCard'; player: PlayerId; card: Card }
  | { type: 'envido'; player: PlayerId; call: EnvidoCall }
  /** Canta el siguiente nivel: truco, retruco o vale cuatro. */
  | { type: 'truco'; player: PlayerId }
  | { type: 'quiero'; player: PlayerId }
  | { type: 'noQuiero'; player: PlayerId }
  | { type: 'mazo'; player: PlayerId };

export type HandEndReason = 'tricks' | 'noQuiero' | 'mazo';

export type HandEvent =
  | { type: 'cardPlayed'; player: PlayerId; card: Card }
  | { type: 'trickResolved'; trickIndex: number; result: TrickResult }
  | { type: 'envidoCalled'; player: PlayerId; call: EnvidoCall }
  | {
      type: 'envidoResolved';
      accepted: boolean;
      winner: PlayerId;
      points: number;
      /** Tantos de cada jugador, solo si se quiso. */
      envidoPoints?: [number, number];
    }
  | { type: 'trucoCalled'; player: PlayerId; level: number }
  | { type: 'trucoAccepted'; player: PlayerId; level: number }
  | { type: 'trucoRejected'; player: PlayerId }
  | { type: 'wentToDeck'; player: PlayerId }
  | { type: 'handFinished'; winner: PlayerId; points: number; reason: HandEndReason };

export type PendingCall = { kind: 'envido' | 'truco'; caller: PlayerId } | null;

export interface HandView {
  readonly mano: PlayerId;
  readonly remainingCards: readonly [readonly Card[], readonly Card[]];
  readonly tricks: readonly (readonly [Card | null, Card | null])[];
  readonly trickResults: readonly TrickResult[];
  readonly turn: PlayerId;
  readonly actor: PlayerId | null;
  readonly pendingCall: PendingCall;
  readonly envidoChain: readonly EnvidoCall[];
  readonly trucoLevel: number;
  readonly trucoPendingLevel: number | null;
  readonly finished: boolean;
}

export interface HandOptions {
  readonly mano: PlayerId;
  readonly cards: readonly [readonly Card[], readonly Card[]];
  /** Inyectado por el partido: el valor de la falta depende del marcador. */
  readonly faltaEnvidoResolver: (winner: PlayerId) => number;
}

export class IllegalActionError extends Error {}

const maxTrucoLevel = 4;

/** Una mano de truco 1v1 como máquina de estados pura. */
export class TrucoHand {
  readonly mano: PlayerId;
  private readonly initialCards: readonly [readonly Card[], readonly Card[]];
  private readonly faltaEnvidoResolver: (winner: PlayerId) => number;
  private remaining: [Card[], Card[]];
  private tricks: [Card | null, Card | null][] = [[null, null]];
  private trickResults: TrickResult[] = [];
  private turn: PlayerId;

  private envidoChain: EnvidoCall[] = [];
  private envidoCaller: PlayerId | null = null;
  private envidoState: 'none' | 'pending' | 'done' = 'none';

  private trucoLevel = 1;
  private trucoPendingLevel: number | null = null;
  private trucoCaller: PlayerId | null = null;
  /** Quién puede subir la apuesta. null = cualquiera (todavía no se cantó). */
  private trucoOwner: PlayerId | null = null;

  private finished = false;

  constructor(options: HandOptions) {
    this.mano = options.mano;
    this.initialCards = options.cards;
    this.faltaEnvidoResolver = options.faltaEnvidoResolver;
    this.remaining = [[...options.cards[0]], [...options.cards[1]]];
    this.turn = options.mano;
  }

  get isFinished(): boolean {
    return this.finished;
  }

  /** Jugador que tiene que actuar ahora (responder o jugar). */
  get actor(): PlayerId | null {
    if (this.finished) return null;
    if (this.envidoState === 'pending') return otherPlayer(this.envidoCaller!);
    if (this.trucoPendingLevel !== null) return otherPlayer(this.trucoCaller!);
    return this.turn;
  }

  getView(): HandView {
    return {
      mano: this.mano,
      remainingCards: [[...this.remaining[0]], [...this.remaining[1]]],
      tricks: this.tricks.map((trick) => [trick[0], trick[1]] as const),
      trickResults: [...this.trickResults],
      turn: this.turn,
      actor: this.actor,
      pendingCall: this.pendingCall(),
      envidoChain: [...this.envidoChain],
      trucoLevel: this.trucoLevel,
      trucoPendingLevel: this.trucoPendingLevel,
      finished: this.finished,
    };
  }

  legalActions(player: PlayerId): HandAction[] {
    if (this.actor !== player) return [];
    const actions: HandAction[] = [];
    const envidoCalls = (calls: EnvidoCall[]) =>
      calls.forEach((call) => actions.push({ type: 'envido', player, call }));

    if (this.envidoState === 'pending') {
      actions.push({ type: 'quiero', player }, { type: 'noQuiero', player });
      envidoCalls(nextEnvidoCalls(this.envidoChain));
      return actions;
    }

    if (this.trucoPendingLevel !== null) {
      actions.push({ type: 'quiero', player }, { type: 'noQuiero', player });
      if (this.trucoPendingLevel < maxTrucoLevel) actions.push({ type: 'truco', player });
      if (this.canStartEnvido(player)) envidoCalls(nextEnvidoCalls([]));
      actions.push({ type: 'mazo', player });
      return actions;
    }

    this.remaining[player].forEach((card) => actions.push({ type: 'playCard', player, card }));
    if (this.canRaiseTruco(player)) actions.push({ type: 'truco', player });
    if (this.canStartEnvido(player)) envidoCalls(nextEnvidoCalls([]));
    actions.push({ type: 'mazo', player });
    return actions;
  }

  isLegal(action: HandAction): boolean {
    return this.legalActions(action.player).some((legal) => sameAction(legal, action));
  }

  apply(action: HandAction): HandEvent[] {
    if (!this.isLegal(action)) {
      throw new IllegalActionError(`Acción ilegal: ${JSON.stringify(action)}`);
    }
    switch (action.type) {
      case 'playCard': return this.playCard(action.player, action.card);
      case 'envido': return this.callEnvido(action.player, action.call);
      case 'truco': return this.callTruco(action.player);
      case 'quiero': return this.accept(action.player);
      case 'noQuiero': return this.reject(action.player);
      case 'mazo': return this.goToDeck(action.player);
    }
  }

  private pendingCall(): PendingCall {
    if (this.envidoState === 'pending') return { kind: 'envido', caller: this.envidoCaller! };
    if (this.trucoPendingLevel !== null) return { kind: 'truco', caller: this.trucoCaller! };
    return null;
  }

  /** Envido: solo en primera, antes de tirar tu carta y antes de querer el truco. */
  private canStartEnvido(player: PlayerId): boolean {
    return (
      this.envidoState === 'none' &&
      this.trickResults.length === 0 &&
      this.currentTrick()[player] === null &&
      this.trucoLevel === 1
    );
  }

  private canRaiseTruco(player: PlayerId): boolean {
    return this.trucoLevel < maxTrucoLevel && (this.trucoOwner === null || this.trucoOwner === player);
  }

  private currentTrick(): [Card | null, Card | null] {
    return this.tricks[this.tricks.length - 1];
  }

  private playCard(player: PlayerId, card: Card): HandEvent[] {
    this.remaining[player] = this.remaining[player].filter((c) => !sameCard(c, card));
    const trick = this.currentTrick();
    trick[player] = card;
    const events: HandEvent[] = [{ type: 'cardPlayed', player, card }];

    if (trick[0] === null || trick[1] === null) {
      this.turn = otherPlayer(player);
      return events;
    }

    const result = resolveTrick([trick[0], trick[1]]);
    this.trickResults.push(result);
    events.push({ type: 'trickResolved', trickIndex: this.trickResults.length - 1, result });

    const winner = handWinner(this.trickResults, this.mano);
    if (winner !== null) return [...events, this.finish(winner, this.trucoLevel, 'tricks')];

    this.tricks.push([null, null]);
    this.turn = result === 'parda' ? this.mano : result;
    return events;
  }

  private callEnvido(player: PlayerId, call: EnvidoCall): HandEvent[] {
    this.envidoChain.push(call);
    this.envidoCaller = player;
    this.envidoState = 'pending';
    return [{ type: 'envidoCalled', player, call }];
  }

  private callTruco(player: PlayerId): HandEvent[] {
    // Subir mientras respondés implica querer el nivel anterior.
    if (this.trucoPendingLevel !== null) this.trucoLevel = this.trucoPendingLevel;
    this.trucoPendingLevel = this.trucoLevel + 1;
    this.trucoCaller = player;
    return [{ type: 'trucoCalled', player, level: this.trucoPendingLevel }];
  }

  private accept(player: PlayerId): HandEvent[] {
    if (this.envidoState === 'pending') return this.resolveEnvido(true);
    this.trucoLevel = this.trucoPendingLevel!;
    this.trucoPendingLevel = null;
    this.trucoOwner = player;
    return [{ type: 'trucoAccepted', player, level: this.trucoLevel }];
  }

  private reject(player: PlayerId): HandEvent[] {
    if (this.envidoState === 'pending') return this.resolveEnvido(false);
    const events: HandEvent[] = [{ type: 'trucoRejected', player }];
    this.trucoPendingLevel = null;
    return [...events, this.finish(this.trucoCaller!, this.trucoLevel, 'noQuiero')];
  }

  private resolveEnvido(accepted: boolean): HandEvent[] {
    this.envidoState = 'done';
    if (!accepted) {
      return [{
        type: 'envidoResolved',
        accepted,
        winner: this.envidoCaller!,
        points: rejectedEnvidoPoints(this.envidoChain),
      }];
    }
    const envidoPoints: [number, number] = [
      calculateEnvido(this.initialCards[0]),
      calculateEnvido(this.initialCards[1]),
    ];
    const winner = envidoWinner(envidoPoints, this.mano);
    const faltaPoints = this.envidoChain.includes('faltaEnvido') ? this.faltaEnvidoResolver(winner) : 0;
    return [{
      type: 'envidoResolved',
      accepted,
      winner,
      points: acceptedEnvidoPoints(this.envidoChain, faltaPoints),
      envidoPoints,
    }];
  }

  private goToDeck(player: PlayerId): HandEvent[] {
    this.trucoPendingLevel = null;
    return [{ type: 'wentToDeck', player }, this.finish(otherPlayer(player), this.trucoLevel, 'mazo')];
  }

  private finish(winner: PlayerId, points: number, reason: HandEndReason): HandEvent {
    this.finished = true;
    return { type: 'handFinished', winner, points, reason };
  }
}

function sameAction(a: HandAction, b: HandAction): boolean {
  if (a.type !== b.type || a.player !== b.player) return false;
  if (a.type === 'playCard' && b.type === 'playCard') return sameCard(a.card, b.card);
  if (a.type === 'envido' && b.type === 'envido') return a.call === b.call;
  return true;
}
