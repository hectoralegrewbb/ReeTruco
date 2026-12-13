import * as Phaser from 'phaser';
import { colors, fontFamily, textResolution } from '../theme';

export interface ButtonSpec {
  readonly label: string;
  readonly onTap: () => void;
}

/** Botón rectangular simple con texto, centrado en (x, y). */
export function createButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  spec: ButtonSpec,
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const bg = scene.add
    .rectangle(0, 0, width, height, colors.button)
    .setStrokeStyle(2, colors.highlight)
    .setInteractive({ useHandCursor: true });
  const text = scene.add.text(0, 0, spec.label, {
    fontFamily, resolution: textResolution, fontSize: `${Math.round(height * 0.38)}px`, color: colors.text, align: 'center',
  }).setOrigin(0.5);
  bg.on('pointerover', () => bg.setFillStyle(colors.buttonHover));
  bg.on('pointerout', () => bg.setFillStyle(colors.button));
  bg.on('pointerup', spec.onTap);
  container.add([bg, text]);
  return container;
}

function gridMetrics(count: number, maxWidth: number, buttonHeight: number) {
  const gap = buttonHeight * 0.25;
  const buttonWidth = Math.min(buttonHeight * 3.6, (maxWidth - gap * 2) / 3);
  const perRow = Math.max(1, Math.floor((maxWidth + gap) / (buttonWidth + gap)));
  const rows = Math.ceil(count / perRow);
  return { gap, buttonWidth, perRow, height: rows * buttonHeight + Math.max(0, rows - 1) * gap };
}

/** Alto total que ocupa una grilla, para acomodarla desde abajo. */
export function buttonGridHeight(count: number, maxWidth: number, buttonHeight: number): number {
  return gridMetrics(count, maxWidth, buttonHeight).height;
}

/** Acomoda botones en filas que entran en el ancho disponible. */
export function createButtonGrid(
  scene: Phaser.Scene,
  specs: readonly ButtonSpec[],
  centerX: number,
  topY: number,
  maxWidth: number,
  buttonHeight: number,
): Phaser.GameObjects.Container[] {
  const { gap, buttonWidth, perRow } = gridMetrics(specs.length, maxWidth, buttonHeight);
  return specs.map((spec, i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, specs.length - row * perRow);
    const col = i % perRow;
    const rowWidth = inRow * buttonWidth + (inRow - 1) * gap;
    const x = centerX - rowWidth / 2 + buttonWidth / 2 + col * (buttonWidth + gap);
    const y = topY + buttonHeight / 2 + row * (buttonHeight + gap);
    return createButton(scene, x, y, buttonWidth, buttonHeight, spec);
  });
}
