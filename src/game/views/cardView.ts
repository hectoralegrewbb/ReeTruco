import * as Phaser from 'phaser';
import type { Card } from '../../engine';
import type { CardSlot } from '../layout';
import { colors, fontFamily, suitColors, textResolution } from '../theme';

/** Dibuja una carta (boca arriba si recibe card, boca abajo si null). */
export function createCardView(
  scene: Phaser.Scene,
  slot: CardSlot,
  card: Card | null,
  onTap?: () => void,
): Phaser.GameObjects.Container {
  const container = scene.add.container(slot.x, slot.y);
  const face = scene.add
    .rectangle(0, 0, slot.width, slot.height, card ? colors.cardFace : colors.cardBack)
    .setStrokeStyle(Math.max(1, slot.width * 0.03), colors.cardEdge);
  container.add(face);

  if (card) {
    const size = Math.round(slot.width * 0.3);
    container.add(
      scene.add.text(0, -slot.height * 0.12, String(card.value), {
        fontFamily, resolution: textResolution, fontSize: `${size}px`, color: suitColors[card.suit], fontStyle: 'bold',
      }).setOrigin(0.5),
    );
    container.add(
      scene.add.text(0, slot.height * 0.18, card.suit, {
        fontFamily, resolution: textResolution, fontSize: `${Math.round(size * 0.5)}px`, color: suitColors[card.suit],
      }).setOrigin(0.5),
    );
  }

  if (onTap) {
    face.setInteractive({ useHandCursor: true });
    face.on('pointerover', () => container.setY(slot.y - slot.height * 0.06));
    face.on('pointerout', () => container.setY(slot.y));
    face.on('pointerup', onTap);
  }
  return container;
}
