import * as Phaser from 'phaser';
import { easyRules, normalRules } from '../../engine';
import { actorPlacement, room, stageLayout } from '../night/stageLayout';
import { asset, cue, lowMotion, overlay, registerAtlas, resources, sound } from '../night/stage';
import { names, type Sister } from '../night/story';

export class MenuScene extends Phaser.Scene {
  private layer!: HTMLElement;
  private rival: Sister = 'R';
  private actors: Phaser.GameObjects.Image[] = [];
  private room!: Phaser.GameObjects.Image;
  private easy = false;
  private lightsBySeat = [{ value: 255 }, { value: 166 }];
  constructor() {
    super('menu');
  }

  preload(): void {
    this.layer = overlay(this);
    this.layer.innerHTML =
      '<div class="loading"><em>ReeTruco</em><progress max="1" value="0"></progress>Alfredo está preparando la mesa…</div>';
    const progress = (n: number) => {
      const p = this.layer.querySelector('progress');
      if (p) p.value = n;
    };
    this.load.on('progress', progress);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.load.off('progress', progress));
    for (const key of resources) if (!this.textures.exists(key)) this.load.image(key, asset(key));
  }

  create(): void {
    if (!this.layer?.isConnected) this.layer = overlay(this);
    if (resources.some((key) => !this.textures.exists(key))) {
      this.layer.innerHTML =
        '<div class="loading">No se pudo preparar la mesa.<button>Reintentar</button></div>';
      this.layer.querySelector('button')!.onclick = () => this.scene.restart();
      return;
    }
    registerAtlas(this);
    this.room = this.add.image(0, 0, 'mesa', '__BASE').setOrigin(0.5, 0);
    this.actors = ['RB', 'MB'].map((k) => this.add.image(0, 0, k, k + '3').setOrigin(0.5, 1));
    this.layer.innerHTML = `<div class="intro">
      <div class="brand"><small>✦ &nbsp; UNA SOLA NOCHE &nbsp; ✦</small>
      <h1>Ree<i>Truco</i></h1><p>Moriste. Para recuperar tu alma, elegí rival.</p></div>
      <div class="duo"><button data-r="R"><strong>Malena</strong><em>Te desafía</em></button>
      <button data-r="M"><strong>Melina</strong><em>Te estudia</em></button></div>
      <footer><div class="row"><button data-mode="30">Normal · 30</button><button data-mode="15">Fácil · 15</button></div>
      <button class="gold" id="play">Jugar</button></footer>
    </div>`;
    this.layer.querySelectorAll<HTMLButtonElement>('[data-r]').forEach(
      (b) =>
        (b.onclick = () => {
          this.rival = b.dataset.r === 'R' ? 'R' : 'M';
          this.render();
          cue();
        }),
    );
    this.layer.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(
      (b) =>
        (b.onclick = () => {
          this.easy = b.dataset.mode === '15';
          this.render();
          cue();
        }),
    );
    this.layer.querySelector<HTMLButtonElement>('#play')!.onclick = () => {
      sound(true);
      cue(145, 0.32);
      this.scene.start('table', { rules: this.easy ? easyRules : normalRules, rival: this.rival });
    };
    this.render();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.render, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.scale.off(Phaser.Scale.Events.RESIZE, this.render, this),
    );
  }

  private render(): void {
    const { width: w, height: h } = this.scale.gameSize;
    const size = Math.min(w * 0.55, h * 0.478);
    const shift = Math.min(w * 0.23, h * 0.27);
    const scale = Math.max(w / room.width, h / room.height);
    const edge = h * room.edge;
    const view = { ...stageLayout(w, h), edge, actorSize: size };
    this.room.setPosition(w / 2, edge - room.height * scale * room.edge).setScale(scale);
    this.actors.forEach((a, i) => {
      const seat = actorPlacement(i ? 'MB3' : 'RB3', view);
      const selected = (i ? 'M' : 'R') === this.rival;
      const tone = selected ? 255 : 166;
      a.setDisplaySize(size, size).setPosition(w / 2 + (i ? 1 : -1) * shift, seat.bottom);
      // Se atenúa el color del retrato sin transparentar la silla ni el fondo.
      const light = this.lightsBySeat[i];
      const tint = () => a.setTint(Phaser.Display.Color.GetColor(light.value, light.value, light.value));
      this.tweens.killTweensOf(light);
      tint();
      if (lowMotion() || light.value === tone) {
        light.value = tone;
        tint();
      } else
        this.tweens.add({ targets: light, value: tone, duration: 210, ease: 'Sine.easeOut', onUpdate: tint });
    });
    this.layer
      .querySelectorAll<HTMLButtonElement>('[data-r],[data-mode]')
      .forEach((b) =>
        b.setAttribute(
          'aria-pressed',
          String(b.dataset.r ? b.dataset.r === this.rival : b.dataset.mode === (this.easy ? '15' : '30')),
        ),
      );
    this.layer.querySelector('#play')!.textContent = 'Jugar con ' + names[this.rival];
  }
}
