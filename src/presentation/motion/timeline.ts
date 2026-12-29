import type { View } from './geometry';
import { clamp } from './math';
import type { Rest } from './rests';

export interface Moment {
  readonly screens: number;
  readonly total: number;
  readonly progress: number;
  readonly view: View;
  readonly calm: number;
}

export interface Scene {
  readonly section: HTMLElement;
  paint(moment: Moment): void;
  rests(total: number): readonly Rest[];
  leave(): void;
}

interface Stretch {
  readonly scene: Scene;
  readonly start: number;
  readonly length: number;
}

const FOLLOW_SPEED = 9;
const JUMP = 2.5;

export class Timeline {
  readonly #scenes: readonly Scene[];
  #stretches: readonly Stretch[] = [];
  #current: Scene | null = null;
  #view: View = { width: 1, height: 1 };
  #position = 0;
  #calm = 0;

  constructor(scenes: readonly Scene[]) {
    this.#scenes = scenes;
  }

  measure(view: View): void {
    this.#view = view;
    this.#stretches = this.#scenes.map((scene, index) => {
      const { top, height } = scene.section.getBoundingClientRect();
      const isLast = index === this.#scenes.length - 1;
      return {
        scene,
        start: Math.floor(top + scrollY),
        length: Math.max(1, isLast ? height - view.height : height),
      };
    });
  }

  step(seconds: number): boolean {
    const gap = scrollY - this.#position;
    const jumps = Math.abs(gap) > this.#view.height * JUMP;
    this.#position = jumps
      ? scrollY
      : this.#position + gap * (1 - Math.exp(-seconds * FOLLOW_SPEED));
    if (Math.abs(scrollY - this.#position) < 0.4) this.#position = scrollY;
    const still = this.#position === scrollY;
    this.#calm = clamp(this.#calm + (still ? seconds / 0.22 : -seconds / 0.08));
    this.paint();
    return !still || this.#calm < 1;
  }

  paint(): void {
    const stretch =
      this.#stretches.findLast(({ start }) => start <= this.#position) ?? this.#stretches[0];
    if (!stretch) return;
    const { scene, start, length } = stretch;
    if (scene !== this.#current) {
      this.#current?.leave();
      this.#current = scene;
    }
    const offset = this.#position - start;
    scene.paint({
      screens: offset / this.#view.height,
      total: length / this.#view.height,
      progress: clamp(offset / length),
      view: this.#view,
      calm: this.#calm,
    });
  }

  get rests(): readonly Rest[] {
    const { height } = this.#view;
    const bottom = document.documentElement.scrollHeight - innerHeight;
    const place = (start: number, screens: number): number =>
      Math.min(bottom, start + screens * height);
    return this.#stretches.flatMap(({ scene, start, length }) =>
      scene
        .rests(length / height)
        .map(({ from, to }) => ({ from: place(start, from), to: place(start, to) })),
    );
  }

  scrollAtScreens(scene: Scene, screens: number): number {
    return (this.#stretchOf(scene)?.start ?? 0) + screens * this.#view.height;
  }

  scrollAt(scene: Scene, progress: number): number {
    const stretch = this.#stretchOf(scene);
    return stretch ? stretch.start + progress * stretch.length : 0;
  }

  progressOf(scene: Scene): number {
    const stretch = this.#stretchOf(scene);
    return stretch ? (scrollY - stretch.start) / stretch.length : 0;
  }

  #stretchOf(scene: Scene): Stretch | undefined {
    return this.#stretches.find((stretch) => stretch.scene === scene);
  }

  bookmark(): { readonly scene: Scene; readonly progress: number } | null {
    const stretch = this.#stretches.findLast(({ start }) => start <= scrollY);
    return stretch ? { scene: stretch.scene, progress: this.progressOf(stretch.scene) } : null;
  }

  stop(): void {
    this.#current?.leave();
    this.#current = null;
  }
}
