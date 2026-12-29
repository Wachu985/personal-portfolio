import { SHOT_STEPS, poseAt } from '@/presentation/motion/camera';
import { laptopBox } from '@/presentation/motion/framing';
import type { View } from '@/presentation/motion/geometry';
import { lidQuad, screenQuad } from '@/presentation/motion/laptop';
import { ramp, smooth } from '@/presentation/motion/math';
import { LID_RATIO } from '@/presentation/motion/measures';
import { settle } from '@/presentation/motion/settle';
import type { Stage } from '@/presentation/motion/stage';
import { Surface } from '@/presentation/motion/surface';

const LID_WIDTH = 0.6;
export const CLOSED_STEPS = 3;

export class Opening {
  readonly #stage: Stage;
  readonly #lid: Surface;
  readonly #actions: HTMLElement;

  constructor(stage: Stage, lid: HTMLElement, actions: HTMLElement) {
    this.#stage = stage;
    this.#lid = new Surface(lid);
    this.#actions = actions;
  }

  resize(view: View): void {
    const width = laptopBox(view, 0).width * LID_WIDTH;
    this.#lid.resize({ width, height: width * LID_RATIO });
    this.#showActions(0);
  }

  show(
    amount: number,
    view: View,
    calm: number,
    page: (quad: ReturnType<typeof screenQuad> | null, opacity: number) => void,
  ): number {
    const take = settle({ shot: 'open', step: amount * SHOT_STEPS.open }, calm);
    const box = laptopBox(view, smooth(ramp(take.step, 20, 35)));
    const pose = poseAt(take);
    this.#stage.show(take, box);
    this.#lid.place(take.step < 11 ? lidQuad(pose, box) : null, 1 - ramp(take.step, 6.5, 10));
    this.#showActions(1 - ramp(take.step, CLOSED_STEPS, 7));
    page(take.step < 11 ? null : screenQuad(pose, box), ramp(take.step, 11, 14));
    return take.step;
  }

  #showActions(opacity: number): void {
    this.#actions.style.opacity = String(opacity);
    this.#actions.style.visibility = opacity > 0 ? '' : 'hidden';
  }

  hide(): void {
    this.#lid.hide();
    this.#showActions(0);
  }

  release(): void {
    this.#lid.release();
    this.#actions.removeAttribute('style');
  }
}
