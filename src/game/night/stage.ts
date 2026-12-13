import * as Phaser from 'phaser';
import type { Rival } from './story';
import { actorPlacement, room, stageLayout } from './stageLayout';
import './night.css';
import './table.css';
import './effects.css';

const sheets = [
  'RA',
  'RB',
  'RC',
  'RD',
  'RE',
  'RF',
  ...['M', 'A', 'D'].flatMap((id) => Array.from('ABCDE', (s) => id + s)),
];
export const resources = [...sheets, 'ira', 'mesa', 'sala', 'manos'];
export const lowMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const asset = (id: string) => import.meta.env.BASE_URL + 'arte/' + id + '.webp';

const cssImages = { hands: 'manos', room: 'sala', candle: 'vela', mate: 'mate', deck: 'mazo', sheet: 'anotador' };
const impatient: Record<string, string> = {
  RB3: 'RF1',
  MB3: 'MD3',
  DB3: 'DE1',
  RE1: 'RF1',
  MB1: 'MD3',
  DB2: 'DE1',
};

export function overlay(scene: Phaser.Scene) {
  const root = document.createElement('main');
  root.className = 'night';
  for (const [name, file] of Object.entries(cssImages))
    root.style.setProperty('--' + name, 'url("' + new URL(asset(file), document.baseURI).href + '")');
  document.getElementById('game')!.append(root);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => root.remove());
  return root;
}

export function registerAtlas(scene: Phaser.Scene) {
  const table = scene.textures.get('mesa');
  const cut = Math.round(room.height * room.edge) + 4;
  if (!table.has('tabla')) table.add('tabla', 0, 0, cut, room.width, room.height - cut);
  for (const key of sheets) {
    const texture = scene.textures.get(key);
    if (texture.has(key + '1')) continue;
    const { width, height } = texture.getSourceImage();
    const cell = width / 3;
    for (let i = 0; i < 3 * Math.round(height / cell); i++) {
      texture.add(key + (i + 1), 0, (i % 3) * cell, Math.floor(i / 3) * cell, cell, cell);
    }
  }
}

type Portrait = Phaser.GameObjects.Image;
export function pose(image: Portrait, id: string) {
  if (id === 'ira') image.setTexture(id);
  else image.setTexture(id.slice(0, 2), id);
  return image;
}

export class Stage {
  private room: Portrait;
  private table: Portrait;
  private veil: Phaser.GameObjects.Rectangle;
  private shadow: Phaser.GameObjects.Ellipse;
  private actor: Portrait;
  private ghost: Portrait;
  private reflection: Portrait;
  private glow: Phaser.GameObjects.Arc;
  private idle = '';
  private shown = '';
  private last = 0;
  private since = 0;
  private exploring = false;
  private focus = false;
  constructor(
    private scene: Phaser.Scene,
    private root: HTMLElement,
  ) {
    this.room = scene.add.image(0, 0, 'mesa', '__BASE').setOrigin(0.5, 0);
    this.table = scene.add.image(0, 0, 'mesa', 'tabla').setOrigin(0.5, 0);
    this.veil = scene.add.rectangle(0, 0, 1, 1, 0).setOrigin(0).setAlpha(0);
    this.reflection = scene.add.image(0, 0, 'ME', 'ME4').setVisible(false);
    this.glow = scene.add.circle(0, 0, 1, 0xffaa25, 0).setVisible(false);
    this.shadow = scene.add.ellipse(0, 0, 1, 1, 0x0b0306, 0.42);
    this.actor = scene.add.image(0, 0, 'RB', 'RB3').setOrigin(0.5, 1);
    this.ghost = scene.add.image(0, 0, 'RB', 'RB3').setOrigin(0.5, 1).setVisible(false);
    scene.events.on(Phaser.Scenes.Events.UPDATE, this.update, this);
    scene.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
      scene.events.off(Phaser.Scenes.Events.UPDATE, this.update, this);
    });
  }
  show(id: string, exploring = false, focus = false) {
    this.exploring = exploring;
    this.focus = focus;
    for (const item of [this.actor, this.room, this.table, this.shadow]) item.setVisible(!exploring);
    if (this.idle !== id) {
      this.idle = id;
      this.since = this.scene.time.now;
    }
    this.draw(this.frame(this.scene.time.now));
    this.layout();
  }
  private frame(time: number) {
    if (lowMotion()) return this.idle;
    const elapsed = time - this.since;
    const steps: Record<string, string[]> = {
      ira: ['RE4', 'RC6', 'ira', 'RC6'],
      ME5: ['ME1', 'ME3', 'ME5', 'ME6'],
      DE5: ['DE2', 'DE3', 'DE5', 'DE6'],
    };
    const sequence = steps[this.idle];
    if (sequence) return sequence[elapsed < 170 ? 0 : elapsed < 390 ? 1 : elapsed < 1880 ? 2 : 3];
    if (this.idle.endsWith('B5') && elapsed < 165) return this.idle[0] + 'B4';
    if (this.idle === 'AB3') return elapsed < 350 ? 'AB5' : elapsed < 660 ? 'AB6' : 'AB3';
    if (impatient[this.idle] && elapsed > 18000 && elapsed % 30000 < 24000) return impatient[this.idle];
    return this.idle;
  }
  private draw(id: string) {
    if (this.shown === id) return;
    if (this.shown) this.crossfade();
    this.shown = id;
    pose(this.actor, id);
    const fury = ['ira', 'ME5', 'DE5'].includes(this.idle);
    this.scene.tweens.killTweensOf([this.veil, this.reflection, this.glow]);
    this.veil.setFillStyle(this.idle === 'ira' ? 0x36000c : this.idle === 'ME5' ? 0x020e23 : 0x060206);
    this.glow
      .setVisible(id === 'DE5')
      .setFillStyle(0x030102)
      .setStrokeStyle(3, 0xffcc74);
    this.reflection.setVisible(id === 'ME5').setAlpha(0);
    this.scene.tweens.add({ targets: this.veil, alpha: fury ? 0.85 : 0, duration: lowMotion() ? 1 : 230 });
    if (id === 'ME5')
      this.scene.tweens.add({ targets: this.reflection, alpha: 0.55, duration: lowMotion() ? 1 : 300 });
  }
  /** La pose anterior queda encima y se desvanece: evita el salto entre dibujos. */
  private crossfade() {
    this.scene.tweens.killTweensOf(this.ghost);
    this.ghost.setVisible(false);
    if (this.exploring || lowMotion()) return;
    const { actor, ghost } = this;
    ghost.setTexture(actor.texture.key, actor.frame.name).setPosition(actor.x, actor.y);
    ghost.setDisplaySize(actor.displayWidth, actor.displayHeight).setAlpha(1).setVisible(true);
    if (actor.isCropped) ghost.setCrop(0, 0, ghost.frame.width, ghost.frame.height * 0.92);
    else ghost.setCrop();
    this.scene.tweens.add({ targets: ghost, alpha: 0, duration: 130, onComplete: () => ghost.setVisible(false) });
  }
  layout() {
    const { width: w, height: h } = this.scene.scale.gameSize;
    const view = stageLayout(w, h);
    this.root.style.setProperty('--edge', view.edge + 'px');
    this.root.style.setProperty('--actor', view.actorSize + 'px');
    this.room.setPosition(w / 2, view.roomY).setScale(view.scale);
    this.table
      .setPosition(w / 2, view.edge)
      .setDisplaySize(room.width * view.scale, Math.max(h - view.edge, this.table.height * view.scale));
    this.veil.setSize(w, h).setDisplaySize(w, h);
    const place = actorPlacement(this.shown, view);
    const size = place.size * (this.focus ? 1.18 : 1);
    const bottom = place.bottom + (size - place.size) * 0.3;
    const { width: frameW, height: frameH } = this.actor.frame;
    this.actor.setPosition(w / 2, bottom).setDisplaySize(size * place.ratio, size);
    if (place.crop) this.actor.setCrop(0, 0, frameW, frameH * (1 - place.crop));
    else this.actor.setCrop();
    this.shadow.setPosition(w / 2, view.edge + size * 0.04).setDisplaySize(size * 0.86, size * 0.085);
    this.glow.setPosition(w / 2, view.edge * 0.48).setRadius(size * 0.49);
    this.reflection
      .setDisplaySize(size * 0.48, size * 0.48)
      .setPosition(Math.min(w * 0.87, w / 2 + room.width * view.scale * 0.255), view.edge * 0.49);
  }
  private update(time: number) {
    if (this.exploring || lowMotion() || time - this.last < 32) return;
    this.last = time;
    const frame = this.frame(time);
    if (frame !== this.shown) {
      this.draw(frame);
      this.layout();
    }
  }
}

export const anger: Record<Rival, string> = { R: 'ira', M: 'ME5', D: 'DE5' };
let audio: AudioContext | undefined;
let enabled = false;
export function sound(on?: boolean) {
  if (on !== undefined) enabled = on;
  if (on === false && audio?.state === 'running') void audio.suspend().catch(() => {});
  if (enabled && window.AudioContext) {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume().catch(() => {});
  }
  return enabled;
}
export function cue(hz = 235, duration = 0.14) {
  if (!enabled || !audio) return;
  const at = audio.currentTime;
  const osc = audio.createOscillator(),
    gain = audio.createGain();
  osc.type = hz < 120 ? 'triangle' : 'sine';
  osc.frequency.setValueAtTime(hz, at);
  osc.frequency.exponentialRampToValueAtTime(hz * 0.45, at + duration);
  gain.gain.setValueAtTime(0.001, at);
  gain.gain.exponentialRampToValueAtTime(0.095, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
  osc.connect(gain).connect(audio.destination);
  osc.start(at);
  osc.stop(at + duration);
}
