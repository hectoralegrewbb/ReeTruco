import * as Phaser from 'phaser';
import type { Rival } from './story';
import { actorPlacement, room, stageLayout } from './stageLayout';
import { intensity, poseAt } from './choreography';
import { drawBody, hasTail } from './tailArt';
import { drawTail, Tail } from './tail';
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
export const resources = [...sheets, 'ira', 'mesa', 'sala', 'manos', 'pulso', 'calle', 'alba', 'repasador'];
export const lowMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const asset = (id: string) => import.meta.env.BASE_URL + 'arte/' + id + '.webp';

const cssImages = {
  hands: 'manos',
  pulso: 'pulso',
  calle: 'calle',
  alba: 'alba',
  mesa: 'mesa',
  room: 'sala',
  candle: 'vela',
  mate: 'mate',
  deck: 'mazo',
  sheet: 'anotador',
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
  private tail: Portrait;
  private ribbon: Phaser.Textures.CanvasTexture;
  private tails = { R: new Tail(false), M: new Tail(true) };
  private tailTime = 0;
  private tailPace = 1;
  private tailWidth = 0;
  private textures = new Map<string, Phaser.Textures.CanvasTexture>();
  private zoom = 1;
  private transition = 0;
  private readonly preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  private reduced = this.preference.matches;
  private placement?: ReturnType<typeof actorPlacement>;
  private reflection: Portrait;
  private echo = 0;
  private glow: Phaser.GameObjects.Arc;
  private corona: Phaser.GameObjects.Graphics;
  private sparks: Phaser.GameObjects.Graphics;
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
    this.reflection = scene.add.image(0, 0, this.body('ME4')).setVisible(false);
    this.glow = scene.add.circle(0, 0, 1, 0xffaa25, 0).setVisible(false);
    this.corona = scene.add.graphics().setVisible(false);
    this.sparks = scene.add.graphics().setVisible(false);
    // La corona queda detrás del Diablo. Se dibuja una sola vez en coordenadas locales.
    for (let i = 0; i < 159; i++) {
      const a = (2 * Math.PI * i) / 159;
      const x = Math.cos(a),
        y = Math.sin(a);
      const tip = 105 + Math.pow(Math.sin(i * 3.8), 8) * 14;
      this.corona
        .lineStyle(i % 3 ? 0.38 : 0.75, 0xffc562, i % 5 ? 0.52 : 0.91)
        .lineBetween(101 * x, 101 * y, tip * x, tip * y);
    }
    for (let i = 0; i < 10; i++)
      this.corona.lineStyle(1.3, 0xffa625, 0.21 * (1 - i / 10)).strokeCircle(0, 0, 101 + i);
    this.shadow = scene.add.ellipse(0, 0, 1, 1, 0x0b0306, 0.42);
    this.ribbon = this.canvas('tail', 640, 400);
    this.tail = scene.add.image(0, 0, this.ribbon).setOrigin(0.5, 1).setVisible(false);
    this.actor = scene.add.image(0, 0, 'RB', 'RB3').setOrigin(0.5, 1);

    scene.events.on(Phaser.Scenes.Events.UPDATE, this.update, this);
    scene.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const texture of this.textures.values()) scene.textures.remove(texture.key);
      this.textures.clear();
      scene.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
      scene.events.off(Phaser.Scenes.Events.UPDATE, this.update, this);
    });
  }
  private canvas(key: string, w: number, h: number) {
    let texture = this.textures.get(key);
    if (!texture) {
      texture = this.scene.textures.createCanvas('night-' + key, w, h)!;
      this.textures.set(key, texture);
    }
    return texture;
  }

  // Reutilizamos un solo cuadro para los gestos. El reflejo y el plano ancho
  // de ira tienen texturas propias y se pintan una sola vez por escena.
  private body(id: string) {
    const key = id === 'ira' || id === 'ME4' ? id : 'body';
    const cached = this.textures.get(key);
    if (key !== 'body' && cached) return cached;
    const source = this.scene.textures
      .get(id === 'ira' ? id : id.slice(0, 2))
      .getSourceImage() as HTMLImageElement;
    const texture = this.canvas(
      key,
      id === 'ira' ? source.naturalWidth : 512,
      id === 'ira' ? source.naturalHeight : 512,
    );
    const ctx = texture.context;
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    drawBody(ctx, source, id);
    texture.refresh();
    return texture;
  }

  show(id: string, exploring = false, focus = false) {
    const changed = this.idle !== id || this.exploring !== exploring;
    this.exploring = exploring;
    this.focus = focus;
    this.reduced = this.preference.matches;
    if (this.reduced) this.zoom = 1;
    for (const item of [this.actor, this.room, this.table, this.shadow, this.veil])
      item.setVisible(!exploring);
    if (changed) {
      this.idle = id;
      this.since = this.scene.time.now;
    }
    this.veil.setFillStyle(this.idle === 'ira' ? 0x36000c : this.idle === 'ME5' ? 0x020e23 : 0x060206);
    this.draw(poseAt(id, this.scene.time.now - this.since, this.reduced));
    this.layout();
  }
  private draw(id: string) {
    if (this.shown === id) return;
    // Una sola silueta. Los cambios de dibujo se hacen sobre el apoyo de la mesa.
    this.transition = this.scene.time.now;
    this.shown = id;
    if (hasTail(id)) this.actor.setTexture(this.body(id).key);
    else pose(this.actor, id);
    this.glow.setFillStyle(0x030102).setStrokeStyle(2, 0xffcc74);
  }
  layout() {
    const { width: w, height: h } = this.scene.scale.gameSize;
    const view = stageLayout(w, h);
    this.root.style.setProperty('--edge', view.edge + 'px');
    this.root.style.setProperty('--actor', view.actorSize + 'px');
    const sourceWidth = room.width * view.scale;
    const sourceHeight = room.height * view.scale;
    this.root.style.setProperty('--hearth-x', w / 2 - sourceWidth * 0.298 + 'px');
    this.root.style.setProperty('--hearth-y', view.roomY + sourceHeight * 0.49 + 'px');
    this.root.style.setProperty('--hearth-size', sourceHeight * 0.18 + 'px');
    this.root.style.setProperty('--moon-x', w / 2 + sourceWidth * 0.269 + 'px');
    this.root.style.setProperty('--moon-y', view.roomY + sourceHeight * 0.175 + 'px');
    this.room.setPosition(w / 2, view.roomY).setScale(view.scale);
    this.table
      .setPosition(w / 2, view.edge)
      .setDisplaySize(room.width * view.scale, Math.max(h - view.edge, this.table.height * view.scale));
    this.veil.setSize(w, h).setDisplaySize(w, h);
    const place = (this.placement = actorPlacement(this.shown, view));
    const { width: frameW, height: frameH } = this.actor.frame;
    if (place.crop) this.actor.setCrop(0, 0, frameW, frameH * (1 - place.crop));
    else this.actor.setCrop();
    this.glow.setPosition(w / 2, view.edge * 0.51).setRadius(view.actorSize * 0.422);
    this.corona.setPosition(this.glow.x, this.glow.y).setScale(this.glow.radius / 100);
    this.sparks.setPosition(w / 2, view.edge).setScale(view.actorSize / 300);
    this.reflection
      .setDisplaySize(place.size * 0.48, place.size * 0.48)
      .setPosition(w / 2 + sourceWidth * 0.255, view.roomY + sourceHeight * 0.32);
    this.position(this.scene.time.now, view.edge);
  }

  private position(time: number, edge: number) {
    const place = this.placement!;
    const elapsed = time - this.since;
    const force = intensity(this.idle, elapsed, this.reduced);
    const phase = Math.max(0, Math.min(1, (time - this.transition) / 200));
    const rest = /^(RB3|MB3|DB3|RE1|MB1|DB2|AB3)$/.test(this.shown);
    const breath = rest ? 0.003 * (1 - Math.cos(elapsed * 0.00185)) : 0;
    const settle = 0.012 * Math.sin(phase * Math.PI);
    const size = place.size * this.zoom * (this.reduced ? 1 : 1 + breath + settle);
    // El apoyo nunca cambia con la respiración, ni en primeros planos recortados.
    const bottom = place.bottom + (size - place.size) * place.crop;
    this.actor.setPosition(this.room.x, bottom).setDisplaySize(size * place.ratio, size);
    this.positionTail(time, edge, size);
    this.shadow
      .setPosition(this.room.x, edge + size * 0.028)
      .setDisplaySize(size * 0.83, size * 0.071)
      .setAlpha(place.crop ? 0.14 : 0.39);
    this.veil.setAlpha(force * 0.83);
    this.glow.setVisible(!this.exploring && this.idle === 'DE5').setAlpha(force);
    this.corona
      .setVisible(this.glow.visible)
      .setAlpha(force)
      .setRotation(this.reduced ? 0 : elapsed * 0.00012);
    this.sparks.setVisible(!this.exploring && !this.reduced && this.idle === 'ira' && force > 0);
    if (this.sparks.visible) {
      this.sparks.clear();
      for (let i = 1; i <= 38; i++) {
        const f = (i * 0.618 + elapsed * (0.00042 + 0.00007 * (i % 4))) % 1;
        const x = (i % 2 ? 1 : -1) * (85 + ((i * 13) % 149) + 16 * Math.sin(f * 8 + i));
        const y = -315 * f;
        const power = force * Math.sin(f * Math.PI);
        this.sparks.fillStyle(0xff2712, 0.24 * power).fillCircle(x, y, 3.4);
        this.sparks.lineStyle(1.2, 0xffc565, power).lineBetween(x, y, x - 1, y + 3 + (i % 4));
      }
    }
    const fury = this.idle === 'ME5';
    const memory =
      this.root.dataset.bond === 'cold' &&
      this.root.dataset.panel === 'play' &&
      this.idle.startsWith('M') &&
      !this.focus &&
      !this.root.classList.contains('proof');
    if (!memory || fury) this.echo = 0;
    else if (!this.echo) this.echo = time;
    const lag = time - this.echo;
    const alpha = this.reduced ? 0 : Math.max(0, Math.min(1, (lag - 220) / 260, (1830 - lag) / 260));
    this.reflection
      .setVisible(!this.exploring && (fury || (memory && alpha > 0)))
      .setAlpha(fury ? force * 0.45 : alpha * 0.23);
  }

  setTailPace(pace: number) {
    this.tailPace = pace;
  }

  private positionTail(time: number, edge: number, size: number) {
    this.tail.setVisible(!this.exploring && hasTail(this.shown));
    if (!this.tail.visible) {
      this.tailTime = 0;
      return;
    }
    const width = Math.min(315, ((this.room.x - 3) * 400) / size);
    this.tail.setPosition(this.room.x, edge).setDisplaySize(size * 1.6, size);
    const delta = this.tailTime ? time - this.tailTime : 0;
    if (!this.reduced && this.tailTime && delta < 30 && Math.abs(this.tailWidth - width) < 2) return;
    this.tailTime = time;
    this.tailWidth = width;
    const melina = this.shown.startsWith('M');
    const tail = this.tails[melina ? 'M' : 'R'];
    const frame = tail.sample(this.shown, (delta / 1000) * this.tailPace, width, this.reduced);
    const ctx = this.ribbon.context;
    ctx.clearRect(0, 0, 640, 400);
    ctx.save();
    ctx.translate(320, 400);
    drawTail(ctx, frame, melina);
    ctx.restore();
    this.ribbon.refresh();
  }

  private update(time: number) {
    if (this.exploring || time - this.last < 16) return;
    const dt = Math.min(60, time - this.last);
    this.last = time;
    const reduced = this.preference.matches;
    if (this.reduced && reduced) return;
    this.reduced = reduced;
    const target = this.focus && !reduced ? 1.095 : 1;
    this.zoom = reduced ? 1 : target + (this.zoom - target) * Math.exp(-dt / 76);
    const frame = poseAt(this.idle, time - this.since, reduced);
    if (frame !== this.shown) {
      this.draw(frame);
      this.layout();
    } else this.position(time, this.table.y);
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
export function voiceContext() {
  return enabled ? audio : undefined;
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
