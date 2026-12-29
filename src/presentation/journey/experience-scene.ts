import { find, findAll } from '@/presentation/dom';
import {
  chipOfStop,
  progressOfStop,
  stopAt,
  takeOfChip,
  takeOfStop,
} from '@/presentation/motion/board-tour';
import { SHOT_STEPS, poseAt } from '@/presentation/motion/camera';
import { chipBox, laptopBox } from '@/presentation/motion/framing';
import { mixBox } from '@/presentation/motion/geometry';
import { chipQuad, screenQuad } from '@/presentation/motion/laptop';
import { ramp, smooth } from '@/presentation/motion/math';
import type { Rest } from '@/presentation/motion/rests';
import { restAt } from '@/presentation/motion/rests';
import { settle } from '@/presentation/motion/settle';
import type { Stage } from '@/presentation/motion/stage';
import { Surface } from '@/presentation/motion/surface';
import type { Moment, Scene } from '@/presentation/motion/timeline';
import type { Bar } from './bar';
import type { Gallery } from './gallery';

/** Altos de ventana que dura la bajada hasta la placa. Igual que `--dive` en la sección. */
const DIVE_SCREENS = 3.6;
/** En qué momento de la bajada está puesto el título. */
const TITLE_AT = 0.42;
/** Dónde se detiene la bajada: con el título puesto y el portátil abierto. Igual que en la sección. */
const OPEN_AT = 0.68;
/** En qué momento de la bajada empieza a irse el título. */
const TITLE_LEAVES_AT = 0.72;
const LABEL_SIZE = { width: 420, height: 315 };

/** Se sale de la pantalla, se levanta el teclado y se recorre la placa: cada chip es un trabajo. */
export class ExperienceScene implements Scene {
  readonly section: HTMLElement;
  readonly #stage: Stage;
  readonly #gallery: Gallery;
  readonly #bar: Bar;
  readonly #title: HTMLElement;
  readonly #jobs: readonly HTMLElement[];
  readonly #labels: readonly Surface[];
  #active = -1;
  /** El título ya estaba puesto al llegar desde el último proyecto. */
  #titleIsUp = false;

  constructor(section: HTMLElement, stage: Stage, gallery: Gallery, bar: Bar) {
    this.section = section;
    this.#stage = stage;
    this.#gallery = gallery;
    this.#bar = bar;
    this.#title = find(section, 'h2');
    this.#jobs = findAll(section, 'li');
    this.#labels = findAll(section, '[data-label]').map((label) => new Surface(label));
    for (const label of this.#labels) label.resize(LABEL_SIZE);
  }

  /** Altos de ventana hasta que se lee el título, con el portátil abierto. */
  readonly titleScreens = DIVE_SCREENS * OPEN_AT;

  /** Enseña el título desde el principio y le da el foco. */
  welcome(): void {
    this.#titleIsUp = true;
    this.#title.tabIndex = -1;
    this.#title.focus({ preventScroll: true });
  }

  paint(moment: Moment): void {
    if (moment.screens < DIVE_SCREENS) this.#paintDive(moment);
    else this.#paintBoard(moment);
  }

  #paintDive({ screens, view, calm }: Moment): void {
    const progress = screens / DIVE_SCREENS;
    const take = settle({ shot: 'dive', step: progress * SHOT_STEPS.dive }, calm);
    const box = mixBox(
      laptopBox(view, 1 - smooth(ramp(take.step, 0, 9))),
      chipBox(view, takeOfChip(0), 0),
      smooth(ramp(take.step, 25, 39)),
    );
    this.#stage.show(take, box);
    const inSight = take.step < 26;
    this.#stage.shiftDust(this.#gallery.show(inSight ? screenQuad(poseAt(take), box) : null, 1));
    const enter = this.#titleIsUp ? ramp(progress, 0.12, 0.2) : ramp(progress, 0.3, TITLE_AT);
    this.#title.style.opacity = String(enter * (1 - ramp(progress, TITLE_LEAVES_AT, 0.84)));
    this.#hideLabels();
    this.#activate(-1);
    // Parado en el título hay sitio arriba: el menú vuelve
    const atTitle = !inSight && progress < TITLE_LEAVES_AT;
    this.#bar.set(take.step >= 3 && take.step < 36 && !atTitle ? 'aside' : 'clear');
  }

  #paintBoard({ screens, total, view, calm }: Moment): void {
    const progress = (screens - DIVE_SCREENS) / (total - DIVE_SCREENS);
    const stop = stopAt(progress, this.#jobs.length);
    const take = settle(takeOfStop(stop), calm);
    const box = mixBox(
      chipBox(view, take, chipOfStop(Math.floor(stop))),
      chipBox(view, take, chipOfStop(Math.ceil(stop))),
      stop % 1,
    );
    this.#stage.show(take, box);
    this.#gallery.hide();
    this.#title.style.opacity = '0';
    this.#labels.forEach((label, index) => {
      const nearness = 1 - smooth(ramp(Math.abs(stop - index), 0.35, 0.8));
      label.place(nearness ? chipQuad(chipOfStop(index), poseAt(take), box) : null, nearness);
    });
    const nearest = Math.round(stop);
    this.#activate(Math.abs(stop - nearest) < 0.3 && progress < 0.985 ? nearest : -1);
    this.#bar.set('clear');
  }

  /** El título y una parada por trabajo. */
  rests(total: number): readonly Rest[] {
    const { length } = this.#jobs;
    const jobs = this.#jobs.map(
      (_, index) => DIVE_SCREENS + (total - DIVE_SCREENS) * progressOfStop(index, length),
    );
    return [this.titleScreens, ...jobs].map(restAt);
  }

  #hideLabels(): void {
    for (const label of this.#labels) label.hide();
  }

  #activate(index: number): void {
    if (index === this.#active) return;
    this.#active = index;
    this.#jobs.forEach((job, position) => job.toggleAttribute('data-active', position === index));
  }

  /** Si cada trabajo cabe en su hueco. */
  fits(height: number): boolean {
    return this.#jobs.every((job) => job.offsetHeight <= height);
  }

  leave(): void {
    this.#gallery.hide();
    this.#hideLabels();
    this.#activate(-1);
    this.#title.style.opacity = '0';
    this.#titleIsUp = false;
  }

  release(): void {
    this.leave();
    this.#title.removeAttribute('style');
    for (const label of this.#labels) label.release();
  }
}
