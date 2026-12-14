import { encounter } from '../night/encounter';
import { met, forget } from '../night/encounterMemory';
import { language, setLanguage, t } from '../night/i18n';
import { loader, mainMenu } from '../night/welcome';
import { prologue } from '../night/prologue';
import '../night/welcome.css';
import * as Phaser from 'phaser';
import { easyRules, normalRules } from '../../engine';
import { room } from '../night/stageLayout';
import { asset, cue, lowMotion, overlay, registerAtlas, resources, sound } from '../night/stage';
export class MenuScene extends Phaser.Scene {
  private layer!: HTMLElement;
  private room!: Phaser.GameObjects.Image;
  private easy = false;
  private phase: 'title' | 'opening' = 'title';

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
    this.room = this.add.image(0, 0, 'calle', '__BASE').setOrigin(0.5, 0);
    this.phase = 'title';
    this.buildMenu();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.render, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.scale.off(Phaser.Scale.Events.RESIZE, this.render, this),
    );
  }

  private buildMenu() {
    this.layer.innerHTML = mainMenu();
    if (met()) {
      const reset = document.createElement('button');
      reset.className = 'memory';
      reset.textContent = t('resetEncounter');
      reset.onclick = () => {
        forget();
        this.buildMenu();
      };
      this.layer.querySelector('.titleScreen')!.append(reset);
    }
    const picker = this.layer.querySelector('select')!;
    picker.onchange = () => {
      setLanguage(picker.value);
      this.buildMenu();
      this.layer.querySelector('select')!.focus({ preventScroll: true });
    };
    this.layer.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(
      (b) =>
        (b.onclick = () => {
          this.easy = b.dataset.mode === '15';
          this.render();
          cue();
        }),
    );
    this.layer.querySelector<HTMLButtonElement>('#play')!.onclick = () => {
      if (this.phase !== 'title') return;
      this.phase = 'opening';
      sound(true);
      cue(145, 0.32);
      const cleanup = prologue(
        this.layer,
        lowMotion(),
        (heard) => {
          cleanup();
          this.events.off(Phaser.Scenes.Events.SHUTDOWN, cleanup);
          const dispose = encounter(
            this.layer,
            this.easy ? 15 : 30,
            (key) => this.textures.get(key).getSourceImage() as HTMLImageElement,
            () => this.scene.restart(),
            (rival, profile) =>
              this.scene.start('table', { rules: this.easy ? easyRules : normalRules, rival, heard, profile }),
            heard,
          );
          this.events.once(Phaser.Scenes.Events.SHUTDOWN, dispose);
        },
        (key) => this.textures.get(key).getSourceImage(),
      );
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    };
    this.render();
  }

  private render(): void {
    if (this.phase !== 'title') return;
    const { width: w, height: h } = this.scale.gameSize;
    const scale = Math.max(w / room.width, h / room.height);
    this.room
      .setPosition(w / 2 + (room.width * scale - w) * 0.07, (h - room.height * scale) / 2)
      .setScale(scale);
    this.layer
      .querySelectorAll<HTMLButtonElement>('[data-mode]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === (this.easy ? '15' : '30'))));
  }
}
