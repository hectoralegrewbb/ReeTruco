import type { PlayerId } from './types';

export interface MatchRules {
  /** Puntos para ganar el partido. */
  readonly targetScore: number;
  /** Partido dividido en malas y buenas (afecta la falta envido). */
  readonly useMalasBuenas: boolean;
}

export const normalRules: MatchRules = { targetScore: 30, useMalasBuenas: true };
export const easyRules: MatchRules = { targetScore: 15, useMalasBuenas: false };

/**
 * Valor de la falta envido para quien la gana.
 * - Con malas y buenas, si el que va ganando sigue en malas: gana el partido.
 * - Si no: lo que le falta al que va ganando para llegar al objetivo.
 */
export function faltaEnvidoPoints(
  scores: readonly [number, number],
  winner: PlayerId,
  rules: MatchRules,
): number {
  const leaderScore = Math.max(scores[0], scores[1]);
  const half = rules.targetScore / 2;
  if (rules.useMalasBuenas && leaderScore < half) {
    return rules.targetScore - scores[winner];
  }
  return rules.targetScore - leaderScore;
}
