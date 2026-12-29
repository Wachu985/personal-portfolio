import { SHOT_STEPS } from '@/presentation/motion/camera';
import { clamp } from '@/presentation/motion/math';
import type { Rest } from '@/presentation/motion/rests';
import { restAt } from '@/presentation/motion/rests';
import type { Stage } from '@/presentation/motion/stage';
import type { Moment, Scene } from '@/presentation/motion/timeline';
import type { Bar } from './bar';
import type { Gallery } from './gallery';
import type { Opening } from './opening';
import { CLOSED_STEPS } from './opening';

const ARRIVAL_DELAY = 0.3;
const ARRIVAL_SECONDS = 1.6;

/** La portada: la tapa con la presentación, que se abre al bajar. */
export class HeroScene implements Scene {
  readonly section: HTMLElement;
  readonly #stage: Stage;
  readonly #opening: Opening;
  readonly #gallery: Gallery;
  readonly #bar: Bar;
  #elapsed = -ARRIVAL_DELAY;

  constructor(section: HTMLElement, stage: Stage, opening: Opening, gallery: Gallery, bar: Bar) {
    this.section = section;
    this.#stage = stage;
    this.#opening = opening;
    this.#gallery = gallery;
    this.#bar = bar;
    // Desde un enlace se puede empezar más abajo: la foto de la tapa solo se ve si se pasa por aquí
    this.#markAsPast(true);
  }

  #markAsPast(isPast: boolean): void {
    this.section.toggleAttribute('data-past', isPast);
  }

  /** Avanza la llegada. Devuelve si aún no ha terminado. */
  arrive(seconds: number): boolean {
    this.#elapsed = Math.min(this.#elapsed + seconds, ARRIVAL_SECONDS);
    return this.#elapsed < ARRIVAL_SECONDS;
  }

  paint({ progress, view, calm }: Moment): void {
    this.#markAsPast(false);
    const arrival = 1 - (1 - clamp(this.#elapsed / ARRIVAL_SECONDS)) ** 3;
    const amount = Math.max((arrival * CLOSED_STEPS) / SHOT_STEPS.open, clamp(progress / 0.97));
    const step = this.#opening.show(amount, view, calm, (quad, opacity) =>
      this.#gallery.show(quad, 0, opacity),
    );
    this.#stage.shiftDust(0);
    this.#bar.set(step > 4 && step < 33.5 ? 'aside' : 'clear');
  }

  rests(): readonly Rest[] {
    return [restAt(0)];
  }

  leave(): void {
    this.#markAsPast(true);
    this.#opening.hide();
    this.#gallery.hide();
  }
}
