/** Cálculos de layout responsive, sin dependencias de Phaser. */
export interface CardSlot {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const cardAspect = 1.5;

/** Tamaño de carta que entra en una fila de `count` y en `heightFrac` del alto. */
export function cardSize(count: number, viewWidth: number, viewHeight: number, heightFrac: number) {
  const width = Math.min(viewWidth / (count + 1), (viewHeight * heightFrac) / cardAspect, 130);
  return { width, height: width * cardAspect };
}

/** Ubica una fila de cartas centrada. */
export function cardRow(
  count: number,
  viewWidth: number,
  viewHeight: number,
  centerY: number,
  heightFrac = 0.2,
): CardSlot[] {
  const { width, height } = cardSize(3, viewWidth, viewHeight, heightFrac);
  const gap = width * 0.15;
  const totalWidth = count * width + (count - 1) * gap;
  const startX = (viewWidth - totalWidth) / 2 + width / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: startX + i * (width + gap),
    y: centerY,
    width,
    height,
  }));
}
