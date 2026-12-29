import { READING_POSE } from '@/presentation/motion/camera';
import { laptopBox } from '@/presentation/motion/framing';
import { screenQuad } from '@/presentation/motion/laptop';
import { mix, ramp } from '@/presentation/motion/math';
import type { Rest } from '@/presentation/motion/rests';
import type { Stage } from '@/presentation/motion/stage';
import type { Moment, Scene } from '@/presentation/motion/timeline';
import type { Bar } from './bar';
import type { Gallery } from './gallery';

const TRAVEL = [0.02, 0.97] as const;

export class ProjectsScene implements Scene {
  readonly section: HTMLElement;
  readonly #stage: Stage;
  readonly #gallery: Gallery;
  readonly #bar: Bar;

  constructor(section: HTMLElement, stage: Stage, gallery: Gallery, bar: Bar) {
    this.section = section;
    this.#stage = stage;
    this.#gallery = gallery;
    this.#bar = bar;
  }

  paint({ progress, view }: Moment): void {
    const quad = screenQuad(READING_POSE, laptopBox(view, 1));
    this.#stage.showSpace();
    this.#stage.shiftDust(this.#gallery.show(quad, ramp(progress, ...TRAVEL)));
    this.#bar.set('clear');
  }

  isInList(progress: number): boolean {
    return progress >= 0 && progress <= TRAVEL[1] + 0.001;
  }

  progressAt(item: HTMLElement): number {
    return mix(...TRAVEL, this.#gallery.travelTo(item));
  }

  rests(total: number): readonly Rest[] {
    return [{ from: 0, to: this.#gallery.travels ? total * TRAVEL[1] : 0 }];
  }

  leave(): void {
    this.#gallery.hide();
  }
}
