import type { EnvidoCall, HandAction, HandEvent, PlayerId } from '../engine';

const envidoNames: Record<EnvidoCall, string> = {
  envido: 'Envido',
  realEnvido: 'Real envido',
  faltaEnvido: 'Falta envido',
};

const trucoNames: Record<number, string> = { 2: 'Truco', 3: 'Retruco', 4: 'Vale cuatro' };

export const playerNames: Record<PlayerId, string> = { 0: 'Vos', 1: 'Malena' };

/** Texto del botón para una acción (sin las cartas, que se tocan). */
export function actionLabel(action: HandAction, trucoNextLevel: number, respondingTruco: boolean): string {
  switch (action.type) {
    case 'envido': return envidoNames[action.call];
    case 'truco': return `${respondingTruco ? 'Quiero ' : ''}${trucoNames[trucoNextLevel] ?? 'Truco'}`;
    case 'quiero': return 'Quiero';
    case 'noQuiero': return 'No quiero';
    case 'mazo': return 'Al mazo';
    case 'playCard': return '';
  }
}

/** Frase para la línea de mensajes. Null si no hace falta mostrar nada. */
export function eventText(event: HandEvent): string | null {
  switch (event.type) {
    case 'envidoCalled':
      return `${playerNames[event.player]}: ¡${envidoNames[event.call]}!`;
    case 'trucoCalled':
      return `${playerNames[event.player]}: ¡${trucoNames[event.level]}!`;
    case 'trucoAccepted':
      return `${playerNames[event.player]}: Quiero.`;
    case 'trucoRejected':
      return `${playerNames[event.player]}: No quiero.`;
    case 'envidoResolved': {
      if (!event.accepted) return `No quiso. ${playerNames[event.winner]} +${event.points}`;
      const [mine, hers] = event.envidoPoints!;
      return `Tantos: vos ${mine}, Malena ${hers}. ${playerNames[event.winner]} +${event.points}`;
    }
    case 'wentToDeck':
      return `${playerNames[event.player]} se fue al mazo.`;
    case 'handFinished':
      return `${event.winner === 0 ? 'Ganaste' : 'Malena gana'} la mano (+${event.points})`;
    default:
      return null;
  }
}
