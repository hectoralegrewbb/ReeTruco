/** Cálculos de layout responsive, sin dependencias de Phaser. */
export interface CardSlot {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const cardAspect = 1.5;

/** Ubica una fila de cartas centrada, escalando según el lado más corto. */
export function cardRow(count: number, viewWidth: number, viewHeight: number, centerY: number): CardSlot[] {
  const width = Math.min(viewWidth / (count + 1), viewHeight * 0.18, 140);
  const height = width * cardAspect;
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
