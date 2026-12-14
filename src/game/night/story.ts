import { t } from './i18n';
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
    x: 22,
    y: 24,
    get text() {
      return t('clockText');
    },
  },
  {
    get title() {
      return t('journal');
    },
    x: 9,
    y: 53,
    get text() {
      return t('journalText');
    },
  },
  {
    get title() {
      return t('thread');
    },
    x: 77,
    y: 36,
    get text() {
      return t('threadText');
    },
  },
  {
    get title() {
      return t('contract');
    },
    x: 57,
    y: 59,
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
  const points = calculateEnvido(cards);
  const good = cards.some((c) => trucoRank(c) >= 11);
  const truth =
    seal < 4 || roll >= (who === 'M' ? 0.4 : 0.28) + (deficit >= 5 ? 0.15 : deficit < 0 ? -0.1 : 0);
  const high = truth ? good : !good;
  const pose = high ? { R: 'RC1', M: 'MB8', D: 'DB7' }[who] : { R: 'RC2', M: 'MB7', D: 'DA5' }[who];
  return {
    pose,
    remark: tellLine(who, pose, 0),
    honest: truth,
    evidence: t(good ? 'high' : 'low') + ' · ' + t('points', points),
  };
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

  ending(stay: boolean): [string, string] {
    const m = this.sister === 'M';
    if (!stay)
      return this.attempts === 3
        ? [t('bus'), t(m ? 'busM' : 'busR')]
        : [t('part'), t('partText', names[this.sister])];
    if (this.attempts === 3) return [t('notHere'), t(m ? 'letM' : 'letR')];
    if (this.caught >= 1 && this.clues.has(m ? 2 : 1) && this.soul >= 60)
      return [t('seat'), t(m ? 'seatM' : 'seatR')];
    return [t('print'), t(m ? 'boundM' : 'boundR')];
  }
}

// Criterio de prueba aislado. Las notas de otras partidas nunca abren la ruta.
export function canRescue(night: Night, winner: PlayerId | null) {
  return winner === 0 && night.rival !== 'D' && night.clues.has(0) && night.clues.has(3) && night.caught >= 1;
}
