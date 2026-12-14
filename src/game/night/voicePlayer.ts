import type { Beat, Clip, Recording } from './voices';

export function beatAt(take: Recording, seconds: number) {
  let current = take.beats[0];
  for (const beat of take.beats) {
    if (beat[0] > seconds) break;
    current = beat;
  }
  return current;
}

// Una sola fuente por mesa. La posición de audio manda incluso si se pierden cuadros.
export class VoicePlayer {
  private cache = new Map<Recording, Promise<AudioBuffer>>();
  private controller = new AbortController();
  private generation = 0;
  private source?: AudioBufferSourceNode;
  private frame = 0;

  constructor(
    private context: AudioContext,
    private onBeat: (beat?: Beat) => void,
  ) {}

  private load(take: Recording) {
    const cached = this.cache.get(take);
    if (cached) return cached;
    const url = import.meta.env.BASE_URL + 'voces/' + take.file + '.mp3';
    const controller = new AbortController();
    const abort = () => controller.abort();
    this.controller.signal.addEventListener('abort', abort);
    const timeout = window.setTimeout(abort, 10000);
    const request = fetch(url, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Audio no disponible');
        return this.context.decodeAudioData(await response.arrayBuffer());
      })
      .finally(() => {
        window.clearTimeout(timeout);
        this.controller.signal.removeEventListener('abort', abort);
      })
      .catch((error) => {
        this.cache.delete(take);
        throw error;
      });
    this.cache.set(take, request);
    return request;
  }

  preload(takes: readonly Recording[]) {
    for (const take of takes) void this.load(take).catch(() => {});
  }

  stop() {
    this.generation++;
    cancelAnimationFrame(this.frame);
    if (this.source) {
      this.source.onended = null;
      this.source.stop();
      this.source.disconnect();
      this.source = undefined;
      if (!this.controller.signal.aborted) this.onBeat();
    }
  }

  dispose() {
    this.controller.abort();
    this.stop();
    this.cache.clear();
  }

  async play(clip: Clip, preview = false) {
    this.stop();
    const token = this.generation;
    const requested = performance.now();
    try {
      if (this.context.state === 'suspended') await this.context.resume();
      if (token !== this.generation) return;
      const buffer = await this.load(clip.take);
      if (token !== this.generation) return;
      if (document.hidden || this.context.state !== 'running') return false;
      if (!preview && performance.now() - requested > 650) return;
      const from = clip.from ?? 0;
      const duration = Math.min(buffer.duration, clip.to ?? buffer.duration) - from;
      if (duration <= 0) return false;
      const node = this.context.createBufferSource();
      node.buffer = buffer;
      node.connect(this.context.destination);
      const start = this.context.currentTime;
      let last: Beat | undefined;
      const tick = () => {
        if (token !== this.generation) return;
        const beat = beatAt(clip.take, from + this.context.currentTime - start);
        if (beat !== last) {
          last = beat;
          this.onBeat(clip.laugh ? [0, '', beat[2], beat[3]] : beat);
        }
        this.frame = requestAnimationFrame(tick);
      };
      node.onended = () => {
        if (token === this.generation) this.stop();
      };
      node.start(start, from, duration);
      this.source = node;
      tick();
      return true;
    } catch {
      if (token === this.generation) return false;
    }
  }
}
