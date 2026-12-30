import type { Card, MatchEvent } from '../../engine';
import type { Language } from './i18n';
import type { Topic } from './chat';
import type { Rival, Sister } from './story';

// Voces apagadas hasta tener las grabaciones definitivas. En false no se descarga ni se reproduce
// ningún MP3 y la pausa no ofrece «Voz de…». Los textos y los efectos de la mesa siguen igual.
export const voicesEnabled: boolean = false;

// Tiempo absoluto dentro del MP3. Así la toma completa y sus réplicas comparten
// subtítulos, gesto y velocidad de la cola. El cero la deja quieta.
export type Beat = readonly [at: number, text: string, pose: string, pace: number];
export interface Recording {
  file: string;
  title: string;
  beats: readonly Beat[];
}
export interface Clip {
  take: Recording;
  from?: number;
  to?: number;
  laugh?: boolean;
}

const wink: Recording = {
  file: 'malena-guino',
  title: 'El guiño',
  beats: [
    [0, '¿Me estás guiñando el ojo?', 'RA6', 0.55],
    [1.73, '¡Pero si estamos jugando de a dos, boludo!', 'RE2', 1.6],
    [5.08, '¿A quién le hacés señas?', 'RC6', 1],
    [6.74, 'Ah… ¿Era para mí?', 'RF2', 0.4],
    [8.89, 'Mirá vos…', 'RC2', 0.7],
    [10.96, 'Qué atrevido resultaste.', 'RC3', 0.6],
    [13.04, 'Me gusta.', 'RA9', 0.25],
    [14.27, '¡Retruco, papito!', 'RD3', 2],
    [15.99, '¡Retruco, papito!', 'RE2', 1.5],
  ],
};
const ace: Recording = {
  file: 'malena-ancho',
  title: 'El ancho',
  beats: [
    [0, '¡No! ¡La puta madre!', 'RE4', 1.85],
    [2.64, '¿De dónde sacaste ese ancho?', 'RC6', 1.2],
    [4.82, 'Dale, dejate de joder.', 'RF1', 0.7],
    [7, 'Este hijo de puta me está haciendo trampa.', 'RA6', 0],
    [9.62, 'Bueno, dale…', 'RC2', 0.8],
    [11.08, 'Repartí de nuevo, cagón.', 'RD1', 1.5],
  ],
};
const rematch: Recording = {
  file: 'malena-revancha',
  title: 'La revancha',
  beats: [
    [0, 'Che, pará, pará…', 'RF2', 1.4],
    [1.66, '¿Vos me estás cargando?', 'RA6', 0.6],
    [3.24, '¡Pero mirá el ojete que tenés, boludo!', 'RE2', 1.7],
    [6.38, 'Dale, dejate de joder.', 'RF1', 0.7],
    [8.55, 'Ya te voy a agarrar yo.', 'RC2', 0.15],
    [10.32, '¿Otra manito, lindo?', 'RA9', 1.3],
  ],
};
const patience: Recording = {
  file: 'melina-juego',
  title: 'Es un juego',
  beats: [
    [0, 'Está bien, no pasa nada.', 'MA7', 0.8],
    [2.46, 'Es un juego, ¿no?', 'MC1', 0.6],
    [4.54, 'Es solamente un juego…', 'MD3', 0.3],
    [7.96, 'La reconcha de tu madre.', 'ME4', 0],
    [10.55, 'Bueno… ¿Repartís vos?', 'MD1', 1.35],
  ],
};
const sister: Recording = {
  file: 'melina-hermana',
  title: 'Mi hermana',
  beats: [
    [0, '¿Viste que Malena siempre te avisa cuando te va a cagar?', 'MC5', 0.7],
    [3.1, 'Es muy boluda mi hermana.', 'MA7', 1.25],
    [6.6, 'Yo prefiero que te des cuenta solito.', 'MC9', 0.2],
    [9.55, 'Yo prefiero que te des cuenta solito.', 'MD1', 0.9],
    [10.15, 'Treinta y tres.', 'MC2', 1.5],
    [11.72, '¿Son buenas?', 'MC1', 1],
  ],
};
const warning: Recording = {
  file: 'melina-portate',
  title: 'Portate bien',
  beats: [
    [0, 'Ay, qué lindo.', 'MA7', 0.7],
    [2.05, 'Me ganaste otra vez.', 'MD1', 0.9],
    [4.72, '', 'MD2', 0],
    [5.45, 'Escuchame una cosa.', 'MC1', 0.35],
    [7, '¿Vos te pensás que soy pelotuda?', 'MA8', 0.65],
    [9.37, 'Te vi cambiar la carta.', 'ME4', 0],
    [11.95, '¿Querés que sigamos jugando?', 'MA7', 1.3],
    [14.55, 'Portate bien.', 'MC5', 1.85],
  ],
};

const raise: Recording = {
  file: 'melina-retruco',
  title: '¿Truco?',
  beats: [
    [0, '¿Truco?', 'MC9', 1],
    [1, 'Ay, pará…', 'MC8', 0.6],
    [2.44, 'Dejame pensar un poquito.', 'MD3', 0.3],
    [4.8, '¿Sabés que cuando mentís te tocás la oreja?', 'MC5', 0.8],
    [7.98, '', 'MA7', 1.6],
    [8.7, 'No, mentira.', 'MD1', 1.1],
    [10.12, 'Quería ver si te la tocabas.', 'MC5', 0.5],
    [12, 'Retruco.', 'MC6', 0],
  ],
};

const caught: Recording = {
  file: 'melina-trampa',
  title: '¿Yo? ¿Trampa?',
  beats: [
    [0, '¿Yo?', 'MC4', 1.2],
    [0.83, '¿Trampa?', 'MC9', 1.6],
    [1.76, 'Ay, por favor…', 'MC8', 1],
    [2.97, '', 'MA7', 1.35],
    [3.83, '¿Esta carta decís?', 'ME5', 0.75],
    [5.72, '', 'MD2', 0.15],
    [6.48, 'La puta madre…', 'ME1', 0],
    [7.78, 'Pensé que no me habías visto.', 'MA6', 0],
    [9.46, '', 'MD1', 1.2],
    [10.31, '¿Podemos hacer de cuenta que no pasó nada?', 'MC7', 0.65],
    [12.91, '¿Sí?', 'MC9', 1.4],
  ],
};

export function accusation(who: Rival, proof: boolean): Clip | undefined {
  if (who === 'M' && proof) return { take: caught, from: 7.8, to: 9.39 };
}

export const recordings: Record<Sister, readonly Recording[]> = {
  R: [wink, ace, rematch],
  M: [warning, patience, sister, raise, caught],
};

// Las tomas que puede usar la mesa. Solo hay grabaciones en español para las dos hermanas.
export function voicesFor(who: Rival, language: Language, enabled = voicesEnabled): readonly Recording[] {
  return enabled && language === 'es' && who !== 'D' ? recordings[who] : [];
}

export function greeting(who: Sister): Clip {
  return who === 'R'
    ? { take: wink, from: 8.92, to: 9.72, laugh: true }
    : { take: warning, from: 3.67, to: 4.58, laugh: true };
}

export function banter(who: Rival, id: Topic): Clip | undefined {
  if (who === 'R') {
    if (id === 'smile') return { take: wink, to: 6.58 };
    if (id === 'ace' || id === 'house') return { take: rematch, to: 3.2 };
    if (id === 'boast' || id === 'easy') return { take: rematch, from: 8.6, to: 10.26 };
  }
  if (who === 'M') {
    if (id === 'trust' || id === 'read') return { take: sister, from: 6.7, to: 9.46 };
    if (id === 'ace' || id === 'boast') return { take: warning, from: 14.61 };
    if (id === 'mate' || id === 'seat') return { take: warning, to: 2 };
  }
}

// Solo jugadas públicas. El 33 se anuncia después de resolver un envido aceptado.
// Las acusaciones guionadas quedan exclusivamente en el reproductor de la pausa.
export function reaction(
  who: Rival,
  events: readonly MatchEvent[],
  played: Card | null,
  hand: number,
): Clip | undefined {
  if (who === 'D') return;
  if (events.some((e) => e.type === 'trucoCalled' && e.player === 1 && e.level === 3))
    return who === 'R' ? { take: wink, from: 14.29 } : { take: raise, from: 12.04 };
  const points = events.find((e) => e.type === 'envidoResolved');
  if (who === 'M' && points?.accepted && points.winner === 1 && points.envidoPoints?.[1] === 33)
    return { take: sister, from: 10.15, to: 11.68 };
  const result = events.find((e) => e.type === 'handFinished');
  if (result?.winner === 1) return;
  const trick = events.find((e) => e.type === 'trickResolved');
  if (who === 'R' && trick?.result === 0 && played?.value === 1 && ['espada', 'basto'].includes(played.suit))
    return { take: ace, from: 2.65, to: 4.65 };
  if (result?.winner !== 0) return;
  if (who === 'M') {
    if (result.points >= 3) return { take: patience, from: 8, to: 10.45 };
    return hand % 2 ? { take: patience, to: 2.4 } : { take: patience, from: 2.5, to: 4.53 };
  }
  if (result.points >= 3) return { take: ace, to: 2.6 };
  if (result.reason === 'tricks' && hand % 3 === 0) return { take: rematch, from: 3.25, to: 6.34 };
  return hand % 2 ? { take: ace, from: 4.87, to: 6.9 } : { take: rematch, from: 8.6, to: 10.26 };
}
