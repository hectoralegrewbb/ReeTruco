/** Qué pose mostrar según las cartas que le quedan a la rival: el abanico pintado solo sirve con 3. */
import type { Rival } from './story';

const holding: Record<Rival, string> = { R: 'RB3', M: 'MB3', D: 'DB3' };
const resting: Record<Rival, string> = { R: 'RE1', M: 'MB1', D: 'DB2' };

export const idlePose = (rival: Rival, cardsLeft: number) =>
  cardsLeft >= 3 ? holding[rival] : resting[rival];

/** Pose al tirar una carta; `cardsLeft` es lo que le queda después de tirarla. */
export function playPose(rival: Rival, cardsLeft: number) {
  if (rival === 'M' || cardsLeft >= 2) return rival + 'B5';
  // El segundo abanico ya no coincide con la mano pintada de B5.
  // Estas poses extienden la palma vacía hacia el centro de la mesa.
  return rival === 'R' ? 'RD1' : 'DC3';
}
