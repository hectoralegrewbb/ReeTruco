/** Tiempos compartidos entre la ilustración de Phaser y los naipes del DOM, en ms. */
export const release = 165;
export const flight = 245;
export const landing = release + flight;
export const dealStep = 58;
export const dealDuration = 240;

export function dealDelay(index: number, player: number, mano: number) {
  return (2 * index + Number(player !== mano)) * dealStep;
}

const impatient: Record<string, string> = {
  RB3: 'RF1',
  MB3: 'MD3',
  DB3: 'DE1',
  RE1: 'RF1',
  MB1: 'MD3',
  DB2: 'DE1',
};
const fury: Record<string, readonly string[]> = {
  ira: ['RE4', 'RC6', 'ira', 'RC6'],
  ME5: ['ME1', 'ME3', 'ME5', 'ME6'],
  DE5: ['DE2', 'DE3', 'DE5', 'DE6'],
};

export function poseAt(id: string, elapsed: number, reduced: boolean) {
  if (reduced) return id;
  const sequence = fury[id];
  if (sequence) return sequence[elapsed < 180 ? 0 : elapsed < 410 ? 1 : elapsed < 1840 ? 2 : 3];
  if (id.endsWith('B5') && elapsed < release) return id[0] + 'B4';
  if (id === 'AB3') return elapsed < 390 ? 'AB5' : elapsed < 740 ? 'AB6' : 'AB3';
  // La impaciencia es breve. No reemplaza el gesto base durante casi todo el ciclo.
  if (impatient[id] && elapsed % 30000 >= 18000 && elapsed % 30000 < 20700) return impatient[id];
  return id;
}

export function intensity(id: string, elapsed: number, reduced: boolean) {
  if (!fury[id]) return 0;
  if (reduced) return 1;
  const t = Math.max(0, Math.min(1, elapsed / 280, (2100 - elapsed) / 260));
  return t * t * (3 - 2 * t);
}
