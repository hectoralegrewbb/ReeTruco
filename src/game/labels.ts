import { t, exclaim } from './night/i18n';
import type { EnvidoCall, HandAction, HandEvent, PlayerId } from '../engine';

const envidoNames: Record<EnvidoCall, string> = {
  envido: 'Envido',
  realEnvido: 'Real envido',
  faltaEnvido: 'Falta envido',
};

const trucoNames: Record<number, string> = { 2: 'Truco', 3: 'Retruco', 4: 'Vale cuatro' };

export const playerNames: Record<PlayerId, string> = {
  get 0() {
    return t('you');
  },
  1: 'Malena',
};

/** Texto del botón para una acción (sin las cartas, que se tocan). */
export function actionLabel(action: HandAction, trucoNextLevel: number, respondingTruco: boolean): string {
  switch (action.type) {
    case 'envido':
      return envidoNames[action.call];
    case 'truco':
      return respondingTruco
        ? t('raise', trucoNames[trucoNextLevel] ?? 'Truco')
        : (trucoNames[trucoNextLevel] ?? 'Truco');
    case 'quiero':
      return t('accept');
    case 'noQuiero':
      return t('reject');
    case 'mazo':
      return t('fold');
    case 'playCard':
      return '';
  }
}

/** Frase para la línea de mensajes. Null si no hace falta mostrar nada. */
export function eventText(event: HandEvent): string | null {
  switch (event.type) {
    case 'envidoCalled':
      return `${playerNames[event.player]}: ${exclaim(envidoNames[event.call])}`;
    case 'trucoCalled':
      return `${playerNames[event.player]}: ${exclaim(trucoNames[event.level])}`;
    case 'trucoAccepted':
      return `${playerNames[event.player]}: ${t('accept')}`;
    case 'trucoRejected':
      return `${playerNames[event.player]}: ${t('reject')}`;
    case 'envidoResolved': {
      if (!event.accepted) return `${t('refused')} ${playerNames[event.winner]} +${event.points}`;
      const [mine, hers] = event.envidoPoints!;
      return `${t('tally', mine, hers)} · ${playerNames[event.winner]} +${event.points}`;
    }
    case 'wentToDeck':
      return event.player === 0 ? t('folded') : t('theyFolded', playerNames[1]);
    case 'handFinished':
      return `${event.winner === 0 ? t('handWon') : t('handLost', playerNames[1])} (+${event.points})`;
    default:
      return null;
  }
}
