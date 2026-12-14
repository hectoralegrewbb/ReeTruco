/** Geometría de la mesa. Funciones puras: no dependen de Phaser ni del DOM. */
export const room = { width: 1672, height: 941, edge: 0.61 } as const;

export interface StageLayout {
  readonly scale: number;
  readonly roomY: number;
  readonly edge: number;
  readonly actorSize: number;
}

export interface ActorPlacement {
  readonly size: number;
  readonly ratio: number;
  readonly bottom: number;
  /** Fracción inferior del cuadro que queda oculta detrás de la mesa. */
  readonly crop: number;
}

export function stageLayout(width: number, height: number): StageLayout {
  const tall = width <= height * 0.85;
  const edge = height * (tall ? 0.395 : height < 530 ? 0.56 : 0.575);
  const scale = tall ? height / room.height : Math.max(width / room.width, height / room.height);
  const headroom = height * (tall ? 0.065 : 0.061);
  return {
    scale,
    edge,
    roomY: Math.min(0, edge - room.edge * room.height * scale),
    actorSize: Math.min(
      height * (tall ? 0.35 : 0.56),
      width * (tall ? 0.96 : 0.62),
      (edge - headroom) / 0.93,
    ),
  };
}

/** Las láminas A son bustos sin brazos; el resto apoya las manos sobre la madera. */
export function actorPlacement(pose: string, { edge, actorSize }: StageLayout): ActorPlacement {
  if (pose === 'ira') return { size: actorSize, ratio: 1.6, bottom: edge + actorSize * 0.13, crop: 0 };
  if (/^[RMDA]A\d$/.test(pose)) {
    const size = actorSize * 0.86;
    return { size, ratio: 1, bottom: edge + size * 0.08, crop: 0.08 };
  }
  // Los codos y los dorsos no terminan en la misma fila de cada lámina.
  // La línea de apoyo del dibujo se expresa como fracción de su altura.
  const contact = contacts[pose] ?? (pose.startsWith('M') ? 0.944 : 0.93);
  return { size: actorSize, ratio: 1, bottom: edge + actorSize * (1 - contact), crop: 0 };
}

const contacts: Record<string, number> = {
  AB3: 0.87,
  AB5: 0.874,
  AB6: 0.885,
  RB3: 0.879,
  RB4: 0.907,
  RB5: 0.866,
  RB6: 0.914,
  RC1: 0.935,
  RC2: 0.935,
  RC5: 0.94,
  RC6: 0.96,
  RE1: 0.911,
  RE2: 0.91,
  RE3: 0.951,
  RE4: 0.903,
  RE6: 0.88,
  MB1: 0.895,
  MB3: 0.902,
  MB4: 0.891,
  MB5: 0.895,
  MB6: 0.893,
  MB7: 0.926,
  MB8: 0.93,
  MB9: 0.914,
  DB2: 0.889,
  DB3: 0.891,
  DB4: 0.916,
  DB5: 0.891,
  DB6: 0.891,
  DB7: 0.926,
  DB9: 0.912,
  DE5: 0.929,
};
