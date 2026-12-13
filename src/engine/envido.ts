import { envidoValue } from './card';
import type { Card, PlayerId } from './types';

export type EnvidoCall = 'envido' | 'realEnvido' | 'faltaEnvido';

const callPoints: Record<Exclude<EnvidoCall, 'faltaEnvido'>, number> = {
  envido: 2,
  realEnvido: 3,
};

/**
 * Tantos de envido de una mano de 3 cartas (también funciona con las
 * cartas originales aunque ya se hayan jugado).
 * Dos del mismo palo: 20 + suma de las dos mejores. Si no, la carta más alta.
 */
export function calculateEnvido(cards: readonly Card[]): number {
  let best = Math.max(0, ...cards.map(envidoValue));
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      if (cards[i].suit === cards[j].suit) {
        best = Math.max(best, 20 + envidoValue(cards[i]) + envidoValue(cards[j]));
      }
    }
  }
  return best;
}

/** Cantos que se pueden agregar a la cadena actual. */
export function nextEnvidoCalls(chain: readonly EnvidoCall[]): EnvidoCall[] {
  if (chain.includes('faltaEnvido')) return [];
  const result: EnvidoCall[] = [];
  const hasReal = chain.includes('realEnvido');
  const envidoCount = chain.filter((call) => call === 'envido').length;
  if (!hasReal && envidoCount < 2) result.push('envido');
  if (!hasReal) result.push('realEnvido');
  result.push('faltaEnvido');
  return result;
}

function sumChain(chain: readonly EnvidoCall[]): number {
  return chain.reduce((total, call) => total + (call === 'faltaEnvido' ? 0 : callPoints[call]), 0);
}

/**
 * Puntos si se dice "quiero". La falta envido reemplaza todo lo anterior,
 * por eso su valor lo calcula el partido (depende del marcador).
 */
export function acceptedEnvidoPoints(chain: readonly EnvidoCall[], faltaPoints: number): number {
  return chain.includes('faltaEnvido') ? faltaPoints : sumChain(chain);
}

/** Puntos si se dice "no quiero": lo querido hasta el canto anterior, mínimo 1. */
export function rejectedEnvidoPoints(chain: readonly EnvidoCall[]): number {
  return Math.max(1, sumChain(chain.slice(0, -1)));
}

/** Gana el envido el de más tantos; en empate gana el mano. */
export function envidoWinner(points: readonly [number, number], mano: PlayerId): PlayerId {
  if (points[0] === points[1]) return mano;
  return points[0] > points[1] ? 0 : 1;
}
