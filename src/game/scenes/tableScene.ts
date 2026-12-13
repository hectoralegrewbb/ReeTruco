import * as Phaser from 'phaser';
import { cardLabel, normalRules, TrucoMatch, type Card } from '../../engine';
import { cardRow } from '../layout';

/**
 * Escena placeholder: reparte una mano real del motor y la dibuja en
 * primera persona (tus cartas abajo, las de ella boca abajo arriba).
 * Sirve para validar el layout responsive; la mesa jugable viene después.
 */
export class TableScene extends Phaser.Scene {
  private match!: TrucoMatch;
  private layer!: Phaser.GameObjects.Container;

  constructor() {
    super('table');
  }

  create(): void {
    this.match = new TrucoMatch({ rules: normalRules });
    this.layer = this.add.container();
    this.render();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.render, this);
  }

  private render(): void {
    this.layer.removeAll(true);
    const { width, height } = this.scale.gameSize;
    const view = this.match.hand.getView();

    this.layer.add(
      this.add.text(width / 2, height * 0.05, 'ReeTruco', {
        fontFamily: 'serif',
        fontSize: `${Math.round(Math.min(width, height) * 0.06)}px`,
        color: '#e8c9a0',
      }).setOrigin(0.5, 0),
    );

    cardRow(view.remainingCards[1].length, width, height, height * 0.3)
      .forEach((slot) => this.drawCard(slot, null));
    cardRow(view.remainingCards[0].length, width, height, height * 0.78)
      .forEach((slot, i) => this.drawCard(slot, view.remainingCards[0][i]));
  }

  private drawCard(slot: { x: number; y: number; width: number; height: number }, card: Card | null): void {
    const faceUp = card !== null;
    const rect = this.add
      .rectangle(slot.x, slot.y, slot.width, slot.height, faceUp ? 0xf3ead8 : 0x5a0f1c)
      .setStrokeStyle(2, 0x2a0a10);
    this.layer.add(rect);
    if (!faceUp) return;
    this.layer.add(
      this.add.text(slot.x, slot.y, cardLabel(card).replace(' de ', '\n'), {
        fontFamily: 'serif',
        fontSize: `${Math.round(slot.width * 0.18)}px`,
        color: '#2a0a10',
        align: 'center',
      }).setOrigin(0.5),
    );
  }
}
