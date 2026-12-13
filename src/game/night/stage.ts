import * as Phaser from 'phaser';
import type { Rival } from './story';
import './night.css';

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

export function overlay(scene: Phaser.Scene) {
  const root = document.createElement('main');
  root.className = 'night';
  root.style.setProperty('--hands', 'url("' + new URL(asset('manos'), document.baseURI).href + '")');
  root.style.setProperty('--room', 'url("' + new URL(asset('sala'), document.baseURI).href + '")');
  document.getElementById('game')!.append(root);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => root.remove());
  return root;
}

export function registerAtlas(scene: Phaser.Scene) {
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
  private veil: Phaser.GameObjects.Rectangle;
  private actor: Portrait;
  private reflection: Portrait;
  private glow: Phaser.GameObjects.Arc;
  private idle = '';
  private shown = '';
  private last = 0;
  private nextBlink = 0;
  private since = 0;
  private readonly curls: Phaser.GameObjects.Graphics;
  private exploring = false;
  private focus = false;
  constructor(private scene: Phaser.Scene) {
    this.room = scene.add.image(0, 0, 'mesa').setOrigin(0.5, 0);
    this.veil = scene.add.rectangle(0, 0, 1, 1, 0).setOrigin(0).setAlpha(0);
    this.reflection = scene.add.image(0, 0, 'ME', 'ME4').setVisible(false);
    this.glow = scene.add.circle(0, 0, 1, 0xffaa25, 0).setVisible(false);
    this.actor = scene.add.image(0, 0, 'RA', 'RA1').setOrigin(0.5, 1);
    this.curls = scene.add.graphics();
    scene.events.on(Phaser.Scenes.Events.UPDATE, this.update, this);
    scene.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      scene.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this),
    );
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      scene.events.off(Phaser.Scenes.Events.UPDATE, this.update, this),
    );
  }
  show(id: string, room = false, focus = false) {
    this.exploring = room;
    this.focus = focus;
    this.actor.setVisible(!room);
    this.room.setVisible(!room);
    this.curls.clear();
    if (this.idle !== id) {
      this.idle = id;
      this.since = this.scene.time.now;
      this.nextBlink = this.scene.time.now + 3200;
    }
    this.draw(this.frame(this.scene.time.now));
    this.layout();
  }
  private frame(time: number) {
    if (lowMotion()) return this.idle;
    const elapsed = time - this.since;
    const steps: Record<string, string[]> = {
      ira: ['RE4', 'RA8', 'ira', 'RC6'],
      ME5: ['ME1', 'ME3', 'ME5', 'ME6'],
      DE5: ['DE2', 'DE3', 'DE5', 'DE6'],
    };
    const sequence = steps[this.idle];
    if (sequence) return sequence[elapsed < 170 ? 0 : elapsed < 390 ? 1 : elapsed < 1880 ? 2 : 3];
    if (this.idle.endsWith('B5') && elapsed < 165) return this.idle[0] + 'B4';
    if (this.idle === 'AB3') return elapsed < 350 ? 'AB5' : elapsed < 660 ? 'AB6' : 'AB3';
    return this.idle;
  }
  private draw(id: string) {
    if (this.shown === id) return;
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
  layout() {
    const { width: w, height: h } = this.scene.scale.gameSize;
    const tall = w < h * 0.85;
    const bh = h * (tall ? 0.6 : 0.695);
    const bw = Math.max(Math.min(w, bh * 2.18), bh * 1.78);
    this.room.setPosition(w / 2, 0).setDisplaySize(bw, bh);
    this.veil.setSize(w, h).setDisplaySize(w, h);
    const y = bh * 0.656;
    const height = Math.min(w * 0.84, y * (this.focus ? 1.13 : h < 530 ? 0.79 : 0.87));
    const ratio = this.shown === 'ira' ? 1.6 : 1;
    this.actor.setPosition(w / 2, y).setDisplaySize(height * ratio, height);
    this.glow.setPosition(w / 2, y * 0.48).setRadius(height * 0.49);
    this.reflection
      .setDisplaySize(height * 0.48, height * 0.48)
      .setPosition(Math.min(w * 0.87, w / 2 + bw * 0.255), y * 0.49);
  }
  private update(time: number) {
    if (this.exploring || lowMotion() || time - this.last < 32) return;
    this.last = time;
    const frame = this.frame(time);
    if (!this.idle.endsWith('A1') && frame !== this.shown) {
      this.draw(frame);
      this.layout();
    }
    this.secondaryMotion(time);
    if (this.idle.endsWith('A1')) {
      if (time >= this.nextBlink + 145) {
        this.draw(this.idle);
        this.nextBlink = time + 3100 + Math.random() * 2200;
      } else if (time >= this.nextBlink) this.draw(this.idle[0] + 'A2');
    }
  }
  // Hebras trazadas aparte. Una curva corta acompaña la exhalación con retardo en la punta.
  private secondaryMotion(time: number) {
    const g = this.curls.clear();
    if (this.idle !== 'RA1' && this.idle !== 'MA1') return;
    const malena = this.idle === 'RA1';
    const size = this.actor.displayHeight;
    const phase = time * (malena ? 0.0018 : 0.00148);
    const breath = Math.sin(phase);
    const x = this.actor.x,
      y = this.actor.y - size;
    const swing = Math.sin(phase - 0.62);
    for (const sign of [-1, 1]) {
      const start = malena ? 0.205 : 0.213;
      const off = sign * size;
      const strand = new Phaser.Curves.CubicBezier(
        new Phaser.Math.Vector2(x + off * start, y + 0.245 * size),
        new Phaser.Math.Vector2(x + off * (0.28 + 0.007 * breath), y + 0.33 * size),
        new Phaser.Math.Vector2(x + off * 0.25, y + 0.57 * size),
        new Phaser.Math.Vector2(
          x + off * ((malena ? 0.39 : 0.318) + 0.018 * swing),
          y + size * (malena ? 0.508 + 0.012 * swing : 0.6 + 0.012 * swing),
        ),
      );
      g.lineStyle(Math.max(0.8, size * 0.004), malena ? 0xba3e59 : 0xd29758, 0.63);
      strand.draw(g, 16);
    }
    // La luz de la chimenea se desplaza por los hombros al respirar.
    g.fillStyle(0xffcb83, 0.045 + 0.025 * breath);
    g.fillEllipse(x - size * 0.235, y + size * (0.77 - 0.006 * breath), size * 0.1, size * 0.043);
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
