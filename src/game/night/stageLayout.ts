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
  const tall = width < height * 0.85;
  const edge = height * (tall ? 0.43 : height < 530 ? 0.58 : room.edge);
  const scale = tall ? height / room.height : Math.max(width / room.width, height / room.height);
  const headroom = height * (tall ? 0.07 : 0.03);
  return {
    scale,
    edge,
    roomY: Math.min(0, edge - room.edge * room.height * scale),
    actorSize: Math.min(
      height * (tall ? 0.36 : 0.62),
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
  return { size: actorSize, ratio: 1, bottom: edge + actorSize * 0.075, crop: 0 };
}
