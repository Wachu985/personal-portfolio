import type { Pose } from './camera';
import { lensOf } from './camera';
import type { DriftClock } from './drift-clock';
import type { Box, Point, View } from './geometry';
import { silhouettesOf } from './laptop';
import { clamp, ramp } from './math';
import { createMotes, moteAt } from './motes';

const MOST = 3600;
const FEWEST = 300;
/** Altos de imagen al cuadrado por cada mota: deja una por cada 6200 píxeles a la vista. */
const AREA_PER_MOTE = 139.5;
const MARGIN = 4;

export interface DustScene {
  readonly pose: Pose;
  readonly box: Box;
  /** De 0 a 1: donde hay que leer, brillan menos. */
  readonly strength: number;
}

/** Motas sueltas alrededor del portátil. Tienen sitio en el espacio: al moverse la cámara, se desplazan. */
export class Dust {
  readonly #canvas: HTMLCanvasElement;
  readonly #context: CanvasRenderingContext2D;
  readonly #clock: DriftClock;
  readonly #motes = createMotes(MOST);
  #scene: DustScene | null = null;
  #shift = 0;
  #count = 0;
  #view: View = { width: 1, height: 1 };
  #density = 1;
  #dirty = false;

  constructor(canvas: HTMLCanvasElement, clock: DriftClock) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Este navegador no dibuja en 2D.');
    this.#canvas = canvas;
    this.#context = context;
    this.#clock = clock;
  }

  /** `laptop` es el sitio de la imagen con el portátil entero: de su alto sale cuántas motas hay. */
  resize(view: View, laptop: Box): void {
    this.#view = view;
    this.#density = Math.min(devicePixelRatio, 2);
    this.#canvas.width = Math.round(view.width * this.#density);
    this.#canvas.height = Math.round(view.height * this.#density);
    this.#count = Math.round(clamp(laptop.height ** 2 / AREA_PER_MOTE, FEWEST, MOST));
    this.#dirty = true;
  }

  place(scene: DustScene): void {
    this.#scene = scene;
    this.#dirty = true;
  }

  /** Corre las motas hacia la izquierda, en metros. */
  shift(metres: number): void {
    this.#shift = metres;
    this.#dirty = true;
  }

  /** Dibuja si algo ha cambiado. Devuelve si las motas siguen moviéndose solas. */
  render(): boolean {
    const drifting = !this.#clock.stopped;
    if (this.#scene && (drifting || this.#dirty)) this.#draw(this.#scene);
    this.#dirty = false;
    return drifting;
  }

  #draw(scene: DustScene): void {
    const context = this.#context;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
    context.setTransform(this.#density, 0, 0, this.#density, 0, 0);
    this.#drawMotes(scene);
    this.#cutOutLaptop(scene);
  }

  #drawMotes({ pose, box, strength }: DustScene): void {
    const context = this.#context;
    const { width, height } = this.#view;
    const { seconds } = this.#clock;
    const lens = lensOf(pose);
    const scale = Math.max(box.height, 640) / 428.8;
    context.fillStyle = '#dfe4ee';
    for (let index = 0; index < this.#count; index++) {
      const mote = this.#motes[index];
      if (!mote) break;
      const [u, v, depth] = lens(moteAt(mote, seconds, this.#shift));
      if (depth < 0.3) continue;
      const x = box.x + u * box.width;
      const y = box.y + v * box.height;
      if (x < -MARGIN || y < -MARGIN || x > width + MARGIN || y > height + MARGIN) continue;
      const nearFade = ramp(depth, 0.3, 0.55);
      const farFade = 1 - 0.6 * ramp(depth, 1.2, 2.8);
      context.globalAlpha = strength * mote.brightness * nearFade * farFade;
      context.beginPath();
      context.arc(x, y, clamp((mote.size * scale) / depth, 0.8, 5), 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  /** El portátil va por delante: borra lo que tapa, menos la pantalla, que deja ver el fondo. */
  #cutOutLaptop({ pose, box }: DustScene): void {
    const context = this.#context;
    const { lid, screen, body } = silhouettesOf(pose, box);
    context.globalCompositeOperation = 'destination-out';
    for (const shapes of [[lid, screen], ...body.map((shape) => [shape])]) {
      context.beginPath();
      shapes.forEach((shape) => this.#trace(shape));
      context.fill('evenodd');
    }
    context.globalCompositeOperation = 'source-over';
  }

  #trace(shape: readonly Point[]): void {
    shape.forEach(([x, y], index) =>
      index ? this.#context.lineTo(x, y) : this.#context.moveTo(x, y),
    );
    if (shape.length) this.#context.closePath();
  }
}
