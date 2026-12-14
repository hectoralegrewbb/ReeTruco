const { PI: pi, sin, cos, exp } = Math;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
function smooth(x: number) {
  x = clamp(x);
  return x * x * (3 - 2 * x);
}

export const crossings = {
  sweep: { duration: 1.48, rest: 4.5 },
  arch: { duration: 1.82, rest: 6.7 },
  feint: { duration: 1.96, rest: 5.4 },
  whip: { duration: 1.05, rest: 7.8 },
} as const;
type Crossing = keyof typeof crossings;
const order: Crossing[] = ['sweep', 'arch', 'feint', 'whip', 'arch', 'sweep', 'whip', 'feint'];

// El giro empieza en la cadera. La punta sigue con retraso y amortigua la salida.
export function crossing(kind: Crossing, t: number, s: number) {
  const lag = kind === 'whip' ? 0.32 : 0.19;
  const u = clamp((t - lag * s) / (1 - lag));
  const wave = sin(pi * u) ** 2;
  let turn = smooth(u),
    lift = 0;
  switch (kind) {
    case 'sweep':
      lift = 0.56 * wave;
      break;
    case 'arch':
      lift = -0.36 * wave;
      turn = 0.5 - 0.5 * cos(pi * u);
      break;
    case 'feint':
      turn = 0.29 * smooth(u / 0.24) - 0.26 * smooth((u - 0.24) / 0.2) + 0.97 * smooth((u - 0.44) / 0.56);
      lift = 0.34 * sin(4 * pi * u) * wave;
      break;
    case 'whip':
      turn = smooth((u - 0.12) / 0.62);
      lift = -0.58 * sin(3 * pi * u) * wave;
      break;
  }
  // Al barrer la mesa, la cola se inclina en profundidad y baja la punta.
  const tilt = kind === 'sweep' ? 1 - 0.55 * wave : 1;
  return { side: cos(pi * turn), lift, tilt };
}

function emotion(id: string) {
  if (/^(RE[23]|RA9|MB9|MD1|MA7)$/.test(id)) return 1;
  if (/^(ira|RE4|RC6|ME[1356]|MD[23]|MA8)$/.test(id)) return 2;
  if (/^(R[CD]|MB[78]|MC|MA6|RA6)/.test(id)) return 3;
  return 0;
}
function bend(m: boolean, e: number, t: number, s: number) {
  const q = Math.max(0, t - (0.1 + 0.17 * Number(m)) * s),
    sway = sin(q * (m ? 1.92 : 2.28) - s * 1.7);
  const base = 0.32 - (m ? 2.71 : 2.61) * s - 0.085 * sin(2 * pi * s);
  if (e === 0) return base + (0.11 + 0.18 * s) * sway + 0.06 * sin(q * 3.6 - 3 * s) * s;
  if (e === 1) {
    if (!m)
      return (
        0.3 -
        2.13 * s -
        0.36 * sin(s * pi) +
        (0.17 + 0.4 * s) * sin(7.6 * q - 1.2 * s) * (0.24 + 0.76 * exp(-0.58 * q)) +
        0.23 * sin(q * 3.3) * s
      );
    return 0.43 - 1.94 * s - 1.96 * s ** 4 + 0.16 * sin(4.4 * q - 2 * s) * s + 0.34 * sin(2.8 * q) * s;
  }
  if (e === 2) {
    if (!m)
      return (
        0.15 -
        1.75 * s -
        0.41 * sin(s * pi) +
        (0.06 + 0.32 * s) * sin(16 * q - 1.8 * s) * (0.42 + 0.58 * exp(-q)) +
        0.2 * sin(5 * q) * s
      );
    return 0.29 - 2 * s - 1.58 * s ** 5 + 0.37 * sin(2.75 * q - 0.8) * s + 0.2 * sin(12 * q) * s ** 5;
  }
  if (!m)
    return (
      0.05 -
      1.48 * s -
      0.58 * sin(pi * s) +
      0.54 * sin(9.7 * q - 1.2 * s) * exp(-1.37 * q) * s +
      0.12 * sin(2.7 * q) * s
    );
  return 0.14 - 2.14 * s + 0.52 * sin(5 * q - 1.1 * s) * exp(-0.8 * q) * s - 0.4 * sin(1.88 * q) * s ** 3;
}

// Coordenadas relativas al centro de la mesa. El ancho disponible determina
// la proyección horizontal, sin achicar la punta durante el cruce.
export class Tail {
  private step = 0;
  private elapsed = 0;
  private mood = -1;
  private age = 0;
  private angles = new Float64Array(50);
  private initialized = false;
  constructor(
    private melina: boolean,
    private initialSide: 1 | -1 = 1,
  ) {}
  sample(id: string, delta: number, halfWidth: number, reduced = false) {
    const m = this.melina;
    const dt = reduced ? 0 : Math.min(0.1, Math.max(0, delta));
    this.elapsed += dt / (m ? 1.12 : 1);
    let kind = order[this.step];
    const span = crossings[kind];
    if (this.elapsed >= span.rest + span.duration) {
      this.elapsed -= span.rest + span.duration;
      this.step = (this.step + 1) % order.length;
      kind = order[this.step];
    }
    const { rest, duration } = crossings[kind];
    const progress = reduced ? 0 : clamp((this.elapsed - rest) / duration);
    const direction = this.initialSide * (this.step % 2 ? -1 : 1);
    const mood = emotion(id);
    if (this.mood !== mood) {
      this.mood = mood;
      this.age = 0;
    }
    this.age += dt;
    const points = [];
    let x = 0,
      y = -32,
      dx = 0,
      dy = 0,
      maxX = 0,
      lowest = -10;
    for (let i = 0; i < this.angles.length; i++) {
      const s = i / (this.angles.length - 1);
      const { side, lift, tilt } = crossing(kind, progress, s);
      const target = bend(m, mood, reduced ? 1.25 : this.age, s);
      const a = (this.angles[i] =
        !this.initialized || reduced
          ? target
          : target + (this.angles[i] - target) * exp(-dt / (0.055 + 0.055 * s)));
      if (i === 0) x = 53 * side * direction;
      const angle = a + lift * (0.45 + 0.55 * s);
      dx = cos(angle) * side * direction * (m ? 6.92 : 7.1);
      dy = sin(angle) * (m ? 6.92 : 7.1) * tilt;
      x += dx;
      y += dy;
      lowest = Math.max(lowest, y);
      maxX = Math.max(maxX, Math.abs(x) + 8);
      points.push({ x, y });
    }
    this.initialized = true;
    // La pica mantiene su tamaño. Reservamos el ancho de sus lóbulos o el
    // largo proyectado de la punta antes de comprimir el recorrido.
    const padding = Math.max(29, 46 * Math.abs(cos(Math.atan2(dy, dx))));
    const fit = Math.min(1, halfWidth / maxX, (halfWidth - padding) / Math.max(1, Math.abs(x)));
    // El abanico de Melina puede bajar el arco hasta la madera.
    const rise = lowest + 10;
    y -= rise;
    for (const p of points) {
      p.x *= fit;
      p.y -= rise;
    }
    return { points, x: x * fit, y, angle: Math.atan2(dy, dx * fit), kind, progress, direction };
  }
}

export function drawTail(c: CanvasRenderingContext2D, frame: ReturnType<Tail['sample']>, m: boolean) {
  const rim = m ? '#ccb8f5' : '#ff8e75',
    bright = m ? '#b069a6' : '#d34a55';
  const track = new Path2D();
  for (const p of frame.points) track.lineTo(p.x, p.y);
  c.save();
  c.beginPath();
  c.rect(-400, -420, 800, 420);
  c.clip();
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const [dx, dy, w, col] of [
    [0, 1, 12, '#130916'],
    [0, 0, 9, m ? '#301c34' : '#411724'],
    [1.7, -0.7, 4, m ? '#51304e' : '#76263c'],
    [3, -1, 1.35, rim],
    [-2, 1, 3.5, '#1c0f1d'],
  ] as const) {
    c.save();
    c.translate(dx, dy);
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke(track);
    c.restore();
  }
  c.translate(frame.x, frame.y);
  c.rotate(frame.angle + pi / 2);
  c.scale(m ? 0.96 : 1.04, m ? 0.96 : 1.04);
  const spade = new Path2D(
    'M0 -42 C-5 -25 -27 -8 -24 7 C-22 20 -7 19 0 7 C7 19 22 20 24 7 C27 -8 5 -25 0 -42 Z',
  );
  const g = c.createLinearGradient(-16, -33, 10, 14);
  g.addColorStop(0, m ? '#854970' : '#b33153');
  g.addColorStop(0.36, m ? '#522747' : '#69213a');
  g.addColorStop(1, '#170d1c');
  c.fillStyle = g;
  c.fill(spade);
  c.strokeStyle = '#190a17';
  c.lineWidth = 2.4;
  c.stroke(spade);
  c.strokeStyle = rim;
  c.lineWidth = 1.55;
  c.stroke(new Path2D('M0 -40 Q3 -32 14 -17 Q25 -4 23 6'));
  c.strokeStyle = bright;
  c.lineWidth = 1.2;
  c.stroke(new Path2D('M0 -36 C-7 -19 -26 -8 -23 7'));
  c.fillStyle = '#ffffff26';
  c.fill(new Path2D('M2 -33 L18 -10 Q12 -10 2 -33'));
  c.restore();
  c.restore();
}
