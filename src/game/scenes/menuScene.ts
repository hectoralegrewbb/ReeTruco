import * as Phaser from 'phaser';
import { easyRules, normalRules } from '../../engine';
import { colors, fontFamily, textResolution } from '../theme';
import { createButtonGrid } from '../views/buttonView';

/** Menú mínimo: elegir modo y arrancar el partido. */
export class MenuScene extends Phaser.Scene {
  private layer!: Phaser.GameObjects.Container;

  constructor() {
    super('menu');
  }

  create(): void {
    this.layer = this.add.container();
    this.render();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.render, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, this.render, this));
  }

  private render(): void {
    this.layer.removeAll(true);
    const { width, height } = this.scale.gameSize;
    const unit = Math.min(width, height);
    this.layer.add([
      this.add.text(width / 2, height * 0.28, 'ReeTruco', {
        fontFamily, resolution: textResolution, fontSize: `${Math.round(unit * 0.12)}px`, color: colors.text,
      }).setOrigin(0.5),
      this.add.text(width / 2, height * 0.4, 'Jugate el alma contra Malena', {
        fontFamily, resolution: textResolution, fontSize: `${Math.round(unit * 0.04)}px`, color: colors.text,
      }).setOrigin(0.5),
      ...createButtonGrid(this, [
        { label: 'Normal (a 30)', onTap: () => this.scene.start('table', { rules: normalRules }) },
        { label: 'Fácil (a 15)', onTap: () => this.scene.start('table', { rules: easyRules }) },
      ], width / 2, height * 0.55, Math.min(width * 0.9, 600), Math.min(unit * 0.1, 56)),
    ]);
  }
}
