import { humorText } from './humor';
import { catalogs, t } from './i18n';
import { calculateEnvido, trucoRank, type Card, type PlayerId } from '../../engine';

export const names = {
  R: 'Malena',
  M: 'Melina',
  get D() {
    return t('devil');
  },
  A: 'Don Alfredo',
} as const;
export type Rival = Exclude<keyof typeof names, 'A'>;
export type Sister = Exclude<Rival, 'D'>;
// Las caras se recuerdan entre partidas. Los nombres se aprenden en esta conversación.
export function dialogue(heard: boolean) {
  const stranger = '???';
  return [
    ...(heard
      ? [
          { id: 'girl', speaker: t('you'), text: t('girl'), action: t('continueLine') },
          { id: 'aloneHere', speaker: stranger, text: t('aloneHere'), action: t('where') },
        ]
      : [{ id: 'where', speaker: t('you'), text: t('where'), action: t('continueLine') }]),
    { id: 'inn', speaker: stranger, text: t('inn'), action: t('continueLine') },
    { id: 'rain', speaker: '', text: t('rain'), action: t('rainAsk') },
    { id: 'rainReply', speaker: stranger, text: t('rainReply'), action: t('askWho') },
    { id: 'hello', speaker: stranger, text: t('hello') + (heard ? ' ' + t('look') : ''), action: t('down') },
    { id: 'limbo', speaker: names.A, text: t('limbo'), action: t('pulseCheck') },
    { id: 'pulseGone', speaker: '', text: t('pulseGone'), action: t('waitPulse') },
    { id: 'died', speaker: names.A, text: t('died'), action: t('watchAsk') },
    { id: 'watchReply', speaker: names.A, text: t('watchReply'), action: t('continueLine') },
    { id: 'watchSilence', speaker: '', text: t('watchSilence'), action: t(heard ? 'goBack' : 'refuse') },
    { id: 'leftCall', speaker: stranger, text: t('leftCall'), action: t('continueLine') },
    { id: 'rightCall', speaker: stranger, text: t('rightCall'), action: t('why') },
    { id: 'terms', speaker: names.A, text: t('terms'), action: t('noSoul') },
    { id: 'lives', speaker: names.A, text: t('stakes'), action: t('continueLine') },
    { id: 'stakes', speaker: names.A, text: t('walkHint'), action: t('agree') },
  ];
}

export const opening = {
  get R() {
    return t('openR');
  },
  get M() {
    return t('openM');
  },
  get D() {
    return t('openD');
  },
};
export const relics = [
  {
    get title() {
      return t('clock');
    },
    x: 29,
    y: 20,
    get text() {
      return t('clockText');
    },
  },
  {
    get title() {
      return t('journal');
    },
    x: 12,
    y: 70,
    get text() {
      return t('journalText');
    },
  },
  {
    get title() {
      return t('thread');
    },
    x: 76,
    y: 32,
    get text() {
      return t('threadText');
    },
  },
  {
    get title() {
      return t('contract');
    },
    x: 65,
    y: 54,
    get text() {
      return t('contractText');
    },
  },
] as const;

export function progress(score: readonly number[], goal: number, rescue = false) {
  const lead = Math.min(goal, Math.max(...score));
  const minutes = rescue ? 300 + Math.floor((lead * 60) / goal) : Math.floor((lead * 300) / goal);
  const two = (n: number) => String(n).padStart(2, '0');
  return {
    time: two(Math.floor(minutes / 60)) + ':' + two(minutes % 60),
    seal: Math.min(7, 1 + Math.floor((lead * 7) / goal)),
    threshold: Math.floor(lead / 5),
  };
}

export interface Tell {
  lowTwo?: boolean;
  remark: string;
  pose: string;
  honest: boolean;
  evidence: string;
}

/** Una afirmación verificable por mano. Nunca se publica la evidencia antes del cierre. */
export function readTell(
  who: Rival,
  cards: readonly Card[],
  seal: number,
  deficit: number,
  roll: number,
): Tell {
  return handTell(who, cards, seal, deficit, roll, 0);
}

// El umbral se fija por número de mano, sin consultar el reparto ni la tirada.
export function handTell(
  who: Rival,
  cards: readonly Card[],
  seal: number,
  deficit: number,
  roll: number,
  hand: number,
): Tell {
  const two = hand % 2 === 1;
  const good = cards.some((c) => trucoRank(c) >= (two ? 9 : 11));
  const truth =
    seal < 4 || roll >= (who === 'M' ? 0.4 : 0.28) + (deficit >= 5 ? 0.15 : deficit < 0 ? -0.1 : 0);
  const high = truth ? good : !good;
  const pose = high ? { R: 'RC1', M: 'MB8', D: 'DB7' }[who] : { R: 'RC2', M: 'MB7', D: 'DA5' }[who];
  const copy = humorText();
  const proof = two ? copy[good ? 'above' : 'below'] : t(good ? 'high' : 'low');
  return {
    pose,
    remark: two ? (high ? copy[`high${who}`] : copy[`low${who}`]) : tellLine(who, pose, hand / 2),
    honest: truth,
    lowTwo: two && !high,
    evidence: proof + ' · ' + t('points', calculateEnvido(cards)),
  };
}

// Solo al cierre, una vez que el reparto forma parte de la evidencia pública.
export function claimReply(who: Rival, tell: Tell, shown: readonly Card[]) {
  if (!tell.lowTwo || tell.honest) return;
  if (who === 'R' && shown.some((c) => c.suit === 'oro' && c.value === 3)) return 'askR';
  if (who === 'M' && shown.some((c) => c.suit === 'copa')) return 'askM';
  if (who === 'D' && shown.some((c) => c.value === 3)) return 'askD';
  return 'deny';
}

// Alternar la frase por mano evita convertir la variante en una señal del farol.
export function tellLine(who: Rival, pose: string, hand: number) {
  const high = ['RC1', 'MB8', 'DB7'].includes(pose);
  if (high) return hand % 2 ? t(`dare${who}`) : t(`brave${who}`);
  return hand % 2 ? t(`dry${who}`) : t(`weak${who}`);
}

export class Night {
  soul = 100;
  seals = 1;
  checkpoint = 0;
  pause = false;
  attempts = 3;
  caught = 0;
  clues = new Set<number>();
  usedBet = false;
  bet = false;
  peek = false;
  rival: Rival;
  readonly sister: Sister;
  constructor(
    sister: Sister,
    readonly goal: number,
  ) {
    this.rival = this.sister = sister;
  }

  private readonly learned = new Set<Rival>();

  discover(who: Rival) {
    this.learned.add(who);
  }

  // Las notas ya guardadas pueden estar en otro idioma. Se enmascara solo la vista.
  visibleNote(note: string) {
    if (this.sister !== 'R' && !this.learned.has('R')) note = note.replaceAll(names.R, '???');
    if (this.sister !== 'M' && !this.learned.has('M')) note = note.replaceAll(names.M, '???');
    if (!this.learned.has('D') && this.rival !== 'D') {
      for (const locale of Object.values(catalogs)) note = note.replaceAll(locale.devil, '???');
    }
    return note;
  }

  /** Se invoca una vez al cerrar la mano, incluso si termina por envido. */
  closeHand(score: readonly number[], winner: PlayerId | null, handWinner: PlayerId) {
    const p = progress(score, this.goal);
    this.seals = Math.max(this.seals, p.seal);
    this.pause = winner === null && p.threshold > this.checkpoint;
    this.checkpoint = Math.max(this.checkpoint, p.threshold);
    if (this.bet) this.changeSoul(handWinner === 0 ? 15 : -15);
    this.bet = false;
    if (winner === 0) this.changeSoul(10);
    if (winner === 1) this.changeSoul(this.goal === 30 && score[0] < 15 ? -35 : -25);
  }

  changeSoul(amount: number) {
    this.soul = Math.min(100, Math.max(0, this.soul + amount));
  }

  accuse(evidence: boolean) {
    if (evidence) this.caught++;
    this.changeSoul(evidence ? 10 : -10);
  }

  startRescue() {
    this.rival = 'D';
    this.pause = false;
    this.checkpoint = 0;
    this.usedBet = this.bet = this.peek = false;
  }

  outcome(stay: boolean) {
    if (!stay) return this.attempts === 3 ? 'bus' : 'part';
    if (this.attempts === 3) return 'notHere';
    const clue = this.sister === 'M' ? 2 : 1;
    return this.caught >= 1 && this.clues.has(clue) && this.soul >= 60 ? 'seat' : 'print';
  }

  ending(stay: boolean): [string, string] {
    const route = this.outcome(stay);
    const m = this.sister === 'M';
    const text = {
      bus: () => t(m ? 'busM' : 'busR'),
      part: () => t('partText', names[this.sister]),
      notHere: () => t(m ? 'letM' : 'letR'),
      seat: () => t(m ? 'seatM' : 'seatR'),
      print: () => t(m ? 'boundM' : 'boundR'),
    };
    return [t(route), text[route]()];
  }
}

// Criterio de prueba aislado. Las notas de otras partidas nunca abren la ruta.
export function canRescue(night: Night, winner: PlayerId | null) {
  return winner === 0 && night.rival !== 'D' && night.clues.has(0) && night.clues.has(3) && night.caught >= 1;
}
