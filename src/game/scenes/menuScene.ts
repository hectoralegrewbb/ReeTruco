import { language, setLanguage, t } from '../night/i18n';
import { loader, mainMenu, welcomeDealer, chooseRival } from '../night/welcome';
import { prologue } from '../night/prologue';
import '../night/welcome.css';
import * as Phaser from 'phaser';
import { easyRules, normalRules } from '../../engine';
import { actorPlacement, room, stageLayout } from '../night/stageLayout';
import { asset, cue, lowMotion, overlay, registerAtlas, resources, sound } from '../night/stage';
import { names, type Sister } from '../night/story';

export class MenuScene extends Phaser.Scene {
  private layer!: HTMLElement;
  private rival?: Sister;
  private dealer!: Phaser.GameObjects.Image;
  private actors: Phaser.GameObjects.Image[] = [];
  private room!: Phaser.GameObjects.Image;
  private easy = false;
  private phase: 'title' | 'opening' | 'dealer' | 'rivals' = 'title';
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
    this.room = this.add.image(0, 0, 'calle', '__BASE').setOrigin(0.5, 0);
    this.actors = ['RB', 'MB'].map((k) =>
      this.add
        .image(0, 0, k, k + '3')
        .setOrigin(0.5, 1)
        .setVisible(false),
    );
    this.dealer = this.add.image(0, 0, 'AB', 'AB3').setOrigin(0.5, 1).setVisible(false);
    this.phase = 'title';
    this.rival = undefined;
    this.lightsBySeat.forEach((light) => (light.value = 255));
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
        () => {
          cleanup();
          this.events.off(Phaser.Scenes.Events.SHUTDOWN, cleanup);
          this.room.setTexture('mesa', '__BASE');
          this.showDealer(false);
        },
        (key) => this.textures.get(key).getSourceImage(),
      );
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    };
    this.render();
  }

  private showDealer(help: boolean) {
    this.phase = 'dealer';
    this.dealer.setVisible(true);
    this.layer.innerHTML = welcomeDealer(this.easy ? 15 : 30, help);
    this.layer.querySelector<HTMLButtonElement>('[data-help]')!.onclick = () => this.showDealer(!help);
    const next = this.layer.querySelector<HTMLButtonElement>('[data-next]');
    if (next) next.onclick = () => this.showRivals();
    this.layer.querySelector('h2')!.focus({ preventScroll: true });
    this.render();
  }

  private showRivals() {
    this.phase = 'rivals';
    this.dealer.setVisible(false);
    this.layer.innerHTML = chooseRival(this.easy ? 15 : 30);
    this.actors.forEach((actor) => actor.setVisible(true));
    this.layer.querySelectorAll<HTMLButtonElement>('[data-r]').forEach(
      (b) =>
        (b.onclick = () => {
          this.rival = b.dataset.r === 'R' ? 'R' : 'M';
          this.render();
          cue();
        }),
    );
    const play = this.layer.querySelector<HTMLButtonElement>('#play')!;
    play.onclick = () => {
      if (!this.rival || play.disabled) return;
      play.disabled = true;
      cue();
      this.scene.start('table', { rules: this.easy ? easyRules : normalRules, rival: this.rival });
    };
    this.layer.querySelector('h2')!.focus({ preventScroll: true });
    this.render();
  }

  private render(): void {
    const { width: w, height: h } = this.scale.gameSize;
    if (this.phase === 'opening') return;
    const size = Math.min(w * 0.55, h * 0.478);
    const shift = Math.min(w * 0.23, h * 0.27);
    const scale = Math.max(
      w / room.width,
      (h / room.height) * (this.phase === 'dealer' ? 0.505 / (1 - room.edge) : 1),
    );
    if (this.phase === 'title') {
      this.room
        .setPosition(w / 2 + (room.width * scale - w) * 0.07, (h - room.height * scale) / 2)
        .setScale(scale);
      this.layer
        .querySelectorAll<HTMLButtonElement>('[data-mode]')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === (this.easy ? '15' : '30'))));
      return;
    }
    const edge = this.phase === 'dealer' ? h * 0.495 : h * room.edge;
    const view = { ...stageLayout(w, h), edge, actorSize: size };
    this.room.setPosition(w / 2, edge - room.height * scale * room.edge).setScale(scale);
    if (this.phase === 'dealer') {
      const actorSize = Math.min(w * 0.97, h * 0.52);
      const seat = actorPlacement('AB3', { ...view, actorSize });
      this.dealer.setDisplaySize(actorSize, actorSize).setPosition(w / 2, seat.bottom);
      return;
    }
    this.actors.forEach((a, i) => {
      const seat = actorPlacement(i ? 'MB3' : 'RB3', view);
      const selected = !this.rival || (i ? 'M' : 'R') === this.rival;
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
      .querySelectorAll<HTMLButtonElement>('[data-r]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.r === this.rival)));
    if (this.rival) {
      const play = this.layer.querySelector<HTMLButtonElement>('#play')!;
      play.textContent = t('play', names[this.rival]);
      play.disabled = false;
      this.layer.querySelector('footer p')!.textContent = t(this.rival === 'R' ? 'inviteR' : 'inviteM');
    }
  }
}
