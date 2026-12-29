import type { Shot, Take } from './camera';
import { SHOT_STEPS, poseAt, READING_POSE } from './camera';
import type { Dust, DustScene } from './dust';
import { FrameSequence } from './frame-sequence';
import { laptopBox } from './framing';
import type { Box, View } from './geometry';
import { mix, ramp, smooth } from './math';

/** Dos fotogramas por cada paso de cámara. */
const FRAMES_PER_STEP = 2;
/** Dentro de la pantalla se lee: ahí las motas brillan menos. */
const READING_STRENGTH = 0.52;

/** Cuánto está la cámara dentro de la pantalla, de 0 a 1. */
function insideScreen({ shot, step }: Take): number {
  if (shot === 'open') return smooth(ramp(step, 24, 35));
  if (shot === 'dive') return smooth(1 - ramp(step, 0, 9));
  return 0;
}

/** El fondo donde se leen los proyectos. */
export const readingSpace = (view: View): DustScene => ({
  pose: READING_POSE,
  box: laptopBox(view, 1),
  strength: READING_STRENGTH,
});

export type FrameUrl = (shot: Shot, index: number) => string;

/** El escenario: dibuja el fotograma que toca y coloca el fondo detrás. */
export class Stage {
  readonly #canvas: HTMLCanvasElement;
  readonly #context: CanvasRenderingContext2D;
  readonly #dust: Dust;
  readonly #sequences: Readonly<Record<Shot, FrameSequence>>;
  #view: View = { width: 1, height: 1 };
  #density = 1;
  #picture: { readonly take: Take; readonly box: Box } | null = null;
  #veil = 0;
  #dirty = false;

  constructor(canvas: HTMLCanvasElement, dust: Dust, urlOf: FrameUrl, onFrame: () => void) {
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Este navegador no dibuja en 2D.');
    this.#canvas = canvas;
    this.#context = context;
    this.#dust = dust;
    const sequence = (shot: Shot): FrameSequence =>
      new FrameSequence(
        SHOT_STEPS[shot] * FRAMES_PER_STEP + 1,
        (index) => urlOf(shot, index),
        () => {
          this.#dirty = true;
          onFrame();
        },
      );
    this.#sequences = {
      open: sequence('open'),
      dive: sequence('dive'),
      board: sequence('board'),
      retreat: sequence('retreat'),
    };
  }

  load(...shots: readonly Shot[]): void {
    for (const shot of shots) this.#sequences[shot].load();
  }

  resize(view: View): void {
    this.#view = view;
    this.#density = Math.min(devicePixelRatio, 1.5);
    this.#canvas.width = Math.round(view.width * this.#density);
    this.#canvas.height = Math.round(view.height * this.#density);
    this.#context.imageSmoothingQuality = 'high';
    this.#dirty = true;
  }

  /** Un punto de la película. El velo la oscurece para poder leer encima. */
  show(take: Take, box: Box, veil = 0): void {
    this.#picture = { take, box };
    this.#veil = veil;
    this.#dirty = true;
    const strength = mix(1, READING_STRENGTH, insideScreen(take)) * (1 - veil * 0.4);
    this.#dust.place({ pose: poseAt(take), box, strength });
  }

  /** Dentro de la pantalla no hay imagen: solo el espacio. */
  showSpace(): void {
    this.#dirty = this.#picture !== null;
    this.#picture = null;
    this.#dust.place(readingSpace(this.#view));
  }

  /** Corre las motas hacia la izquierda, en metros. */
  shiftDust(metres: number): void {
    this.#dust.shift(metres);
  }

  /** Dibuja si algo ha cambiado. */
  render(): void {
    if (!this.#dirty) return;
    this.#dirty = false;
    const context = this.#context;
    const { width, height } = this.#view;
    context.setTransform(this.#density, 0, 0, this.#density, 0, 0);
    context.fillStyle = '#000';
    context.fillRect(0, 0, width, height);
    if (!this.#picture) return;
    const { take, box } = this.#picture;
    const drawn = this.#sequences[take.shot].draw(context, take.step * FRAMES_PER_STEP, box);
    if (drawn) this.#canvas.dataset['ready'] = '';
    this.#fadeEdges(box);
    if (this.#veil > 0) {
      context.fillStyle = `rgb(0 0 0 / ${this.#veil})`;
      context.fillRect(0, 0, width, height);
    }
  }

  /** Si la imagen no llega al borde de la ventana, se funde con el negro. */
  #fadeEdges(box: Box): void {
    const { width, height } = this.#view;
    const right = box.x + box.width;
    const bottom = box.y + box.height;
    if (box.y > 1) this.#fade([0, box.y], [0, box.y + box.height * 0.16]);
    if (bottom < height - 1) this.#fade([0, bottom], [0, bottom - box.height * 0.2]);
    if (box.x > 1) this.#fade([box.x, 0], [box.x + box.width * 0.1, 0]);
    if (right < width - 1) this.#fade([right, 0], [right - box.width * 0.1, 0]);
  }

  #fade(from: readonly [number, number], to: readonly [number, number]): void {
    const context = this.#context;
    const gradient = context.createLinearGradient(...from, ...to);
    gradient.addColorStop(0, '#000');
    gradient.addColorStop(1, 'rgb(0 0 0 / 0)');
    context.fillStyle = gradient;
    const x = Math.min(from[0], to[0]) - 1;
    const y = Math.min(from[1], to[1]) - 1;
    const across = from[0] === to[0];
    context.fillRect(
      across ? 0 : x,
      across ? y : 0,
      across ? this.#view.width : Math.abs(to[0] - from[0]) + 2,
      across ? Math.abs(to[1] - from[1]) + 2 : this.#view.height,
    );
  }
}
