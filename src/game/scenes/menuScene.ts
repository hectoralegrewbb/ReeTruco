import { language, setLanguage, t } from '../night/i18n';
import { loader, mainMenu } from '../night/welcome';
import { prologue } from '../night/prologue';
import '../night/welcome.css';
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
  private opening = false;
  private lightsBySeat = [{ value: 255 }, { value: 166 }];
  constructor() {
    super('menu');
  }

  preload(): void {
    this.layer = overlay(this);
    setLanguage(language());
    const progress = loader(this.layer);
    this.load.on('progress', progress);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.load.off('progress', progress));
    for (const key of resources) if (!this.textures.exists(key)) this.load.image(key, asset(key));
  }

  create(): void {
    if (!this.layer?.isConnected) this.layer = overlay(this);
    if (resources.some((key) => !this.textures.exists(key))) {
      this.layer.innerHTML = `<div class="loading" role="alert">${t('failed')}<button>${t('retry')}</button></div>`;
      this.layer.querySelector('button')!.onclick = () => this.scene.restart();
      return;
    }
    registerAtlas(this);
    this.room = this.add.image(0, 0, 'mesa', '__BASE').setOrigin(0.5, 0);
    this.actors = ['RB', 'MB'].map((k) => this.add.image(0, 0, k, k + '3').setOrigin(0.5, 1));
    this.opening = false;
    this.buildMenu();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.render, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.scale.off(Phaser.Scale.Events.RESIZE, this.render, this),
    );
  }

  private buildMenu() {
    this.layer.innerHTML = mainMenu();
    const picker = this.layer.querySelector('select')!;
    picker.onchange = () => {
      setLanguage(picker.value);
      this.buildMenu();
      this.layer.querySelector('select')!.focus({ preventScroll: true });
    };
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
      if (this.opening) return;
      this.opening = true;
      this.actors.forEach((a) => a.setVisible(false));
      const cleanup = prologue(
        this.layer,
        lowMotion(),
        () => {
          this.scene.start('table', { rules: this.easy ? easyRules : normalRules, rival: this.rival });
        },
        (key) => this.textures.get(key).getSourceImage(),
      );
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    };
    this.render();
  }
  private render(): void {
    const { width: w, height: h } = this.scale.gameSize;
    const size = Math.min(w * 0.55, h * 0.478);
    const shift = Math.min(w * 0.23, h * 0.27);
    const scale = Math.max(w / room.width, h / room.height);
    const edge = h * room.edge;
    const view = { ...stageLayout(w, h), edge, actorSize: size };
    this.room.setPosition(w / 2, edge - room.height * scale * room.edge).setScale(scale);
    if (this.opening) return;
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
    this.layer.querySelector('#play')!.textContent = t('play', names[this.rival]);
  }
}
