import * as Phaser from 'phaser';
import { MenuScene } from './game/scenes/menuScene';
import { TableScene } from './game/scenes/tableScene';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#0d0508',
  scale: {
    // RESIZE: el canvas ocupa toda la ventana y cada escena reacomoda su layout.
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  scene: [MenuScene, TableScene],
});
