import { calculateEnvido, trucoRank, type Card, type PlayerId } from '../../engine';

export const names = { R: 'Malena', M: 'Melina', D: 'El Diablo', A: 'Don Alfredo' } as const;
export type Rival = Exclude<keyof typeof names, 'A'>;
export type Sister = Exclude<Rival, 'D'>;
export const opening = {
  R: 'Dale, cantame algo. A ver si te tiembla la voz.',
  M: '¿Podés quedarte un ratito más? Aunque ganes.',
  D: 'Por Alfredo, entonces. Esta vez, mirá mis manos.',
};
export const relics = [
  {
    title: 'Reloj',
    x: 22,
    y: 24,
    text: 'El reloj está parado. Alfredo le da cuerda. «Cuando repartió de abajo, dejé de contar las horas.»',
  },
  {
    title: 'Diario',
    x: 9,
    y: 53,
    text: 'En el margen, una anotación de Malena. «Si mira mi guiño, no va a ver la carta que se desliza.»',
  },
  {
    title: 'Hilo rojo',
    x: 77,
    y: 36,
    text: 'Melina cosió dos nombres en el mismo hilo. Su reflejo sigue tirando de él cuando vos ya lo soltaste.',
  },
  {
    title: 'Contrato',
    x: 57,
    y: 59,
    text: 'Bajo la cera se lee una cláusula. Quien gane su libertad puede pedir otra partida por el crupier.',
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
  const [pose, remark] =
    who === 'R'
      ? high
        ? ['RC1', '¿Te animás? Tengo una de las cuatro bravas.']
        : ['RC2', 'Ni una brava me tocó, che.']
      : who === 'M'
        ? high
          ? ['MB8', 'Me salió una brava… ¿igual te quedás?']
          : ['MB7', '¿Me creés si te digo que no tengo bravas?']
        : high
          ? ['DB7', 'Una de las cuatro. Siempre cumplo.']
          : ['DA5', 'Ni un ancho bueno ni un siete bravo.'];
  return {
    pose,
    remark,
    honest: truth,
    evidence: (good ? 'Tenía una brava' : 'Sin bravas') + ' · ' + points + ' de envido',
  };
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
        ? [
            'El primer colectivo',
            m
              ? 'Melina suelta el hilo. Sentís el frío de la mañana y el peso de tu alma entera.'
              : 'Malena te guarda el último cuatro de copa en el bolsillo. Afuera respiran los vivos.',
          ]
        : [
            'Algo queda en la mesa',
            names[this.sister] +
              ' guarda un pedacito de tu alma. Vas a escuchar su voz cada vez que alguien mezcle.',
          ];
    if (this.attempts === 3)
      return [
        'No pertenecés acá',
        m
          ? 'Melina te abre la puerta con los ojos llenos de lágrimas. «Esta vez te dejo ir.»'
          : '«Rajá, que acá no te merecemos.» Malena te empuja hacia la primera luz.',
      ];
    if (this.caught >= 1 && this.clues.has(m ? 2 : 1) && this.soul >= 60)
      return [
        'Una silla a tu lado',
        m
          ? 'Melina corta el hilo rojo. Por primera vez te sentás porque querés.'
          : 'Malena guarda el contrato. Ahora juegan por quién ceba el mate.',
      ];
    return [
      'La letra chica',
      m
        ? 'El hilo se cierra en tu muñeca. Melina ya eligió por vos.'
        : 'Malena te alcanza el mazo. «Te toca repartir. Para siempre.»',
    ];
  }
}

// Criterio de prueba aislado. Las notas de otras partidas nunca abren la ruta.
export function canRescue(night: Night, winner: PlayerId | null) {
  return winner === 0 && night.rival !== 'D' && night.clues.has(0) && night.clues.has(3) && night.caught >= 1;
}
