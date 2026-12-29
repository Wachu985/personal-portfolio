import type { Backdrop, Director } from '@/presentation/backdrop/backdrop';
import { find, findAll } from '@/presentation/dom';
import type { View } from '@/presentation/motion/geometry';
import { isPortrait } from '@/presentation/motion/geometry';
import { mix, ramp } from '@/presentation/motion/math';
import type { Rest } from '@/presentation/motion/rests';
import type { Stage } from '@/presentation/motion/stage';
import { Timeline } from '@/presentation/motion/timeline';
import type { Bar } from './bar';
import { ContactScene } from './contact-scene';
import { ExperienceScene } from './experience-scene';
import { Gallery } from './gallery';
import { HeroScene } from './hero-scene';
import { Opening } from './opening';
import { ProjectsScene } from './projects-scene';
import { SkillsScene } from './skills-scene';

const LIVE_CLASS = 'journey';
/** Alto que ocupa la barra de arriba, en píxeles. */
const BAR_HEIGHT = 64;
/** En vertical, el trabajo comparte la ventana con su chip. */
const PORTRAIT_SHARE = 0.7;

export interface JourneyParts {
  readonly root: HTMLElement;
  readonly backdrop: Backdrop;
  readonly stage: Stage;
  readonly bar: Bar;
}

const goTo = (top: number): void => scrollTo({ top, behavior: 'instant' });

/**
 * El recorrido de la portada en un solo plano: el portátil se abre, se entra en la pantalla, se recorre la
 * placa y al final se cierra. Si algo no cabe en la ventana, se queda la versión quieta.
 */
export class Journey implements Director {
  readonly #root: HTMLElement;
  readonly #backdrop: Backdrop;
  readonly #stage: Stage;
  readonly #bar: Bar;
  readonly #opening: Opening;
  readonly #gallery: Gallery;
  readonly #hero: HeroScene;
  readonly #projects: ProjectsScene;
  readonly #experience: ExperienceScene;
  readonly #skills: SkillsScene;
  readonly #contact: ContactScene;
  readonly #timeline: Timeline;
  #view: View = { width: 1, height: 1 };
  #running = false;

  constructor({ root, backdrop, stage, bar }: JourneyParts) {
    this.#root = root;
    this.#backdrop = backdrop;
    this.#stage = stage;
    this.#bar = bar;
    const section = (name: string): HTMLElement => find(root, `[data-scene="${name}"]`);
    const projects = section('projects');
    this.#opening = new Opening(stage, find(root, '[data-lid]'), find(root, '[data-lid-actions]'));
    this.#gallery = new Gallery(projects);
    this.#hero = new HeroScene(section('hero'), stage, this.#opening, this.#gallery, bar);
    this.#projects = new ProjectsScene(projects, stage, this.#gallery, bar);
    this.#experience = new ExperienceScene(section('experience'), stage, this.#gallery, bar);
    this.#contact = new ContactScene(section('contact'), stage, this.#opening, bar);
    const jobCount = findAll(section('experience'), 'li').length;
    this.#skills = new SkillsScene(section('skills'), stage, bar, jobCount);
    this.#timeline = new Timeline([
      this.#hero,
      this.#projects,
      this.#experience,
      this.#skills,
      this.#contact,
    ]);
  }

  /** Si se ve el recorrido y no la versión quieta. */
  get running(): boolean {
    return this.#running;
  }

  /** Dónde se detiene el recorrido, en píxeles de scroll. */
  get rests(): readonly Rest[] {
    return this.#timeline.rests;
  }

  resize(view: View): void {
    this.#view = view;
    this.#root.classList.add(LIVE_CLASS);
    this.#root.style.setProperty('--view-width', `${view.width}px`);
    this.#root.style.setProperty('--view-height', `${view.height}px`);
    if (!this.#fits(view)) {
      this.#rest();
      return;
    }
    const place = this.#running ? this.#timeline.bookmark() : null;
    this.#running = true;
    this.#stage.resize(view);
    this.#opening.resize(view);
    this.#gallery.resize(view);
    this.#skills.resize();
    this.#contact.resize(view);
    this.#timeline.measure(view);
    // Al cambiar el tamaño de la ventana se sigue viendo lo mismo
    if (place) goTo(this.#timeline.scrollAt(place.scene, place.progress));
  }

  step(seconds: number): boolean {
    if (!this.#running) return false;
    const arriving = this.#hero.arrive(seconds);
    const moving = this.#timeline.step(seconds);
    this.#stage.render();
    return arriving || moving;
  }

  #fits({ width, height }: View): boolean {
    const free = Math.min(height, innerHeight) - BAR_HEIGHT;
    const jobSpace = isPortrait({ width, height }) ? free * PORTRAIT_SHARE : free;
    return this.#gallery.fits(free) && this.#experience.fits(jobSpace);
  }

  /** Vuelve a la versión quieta y lo deja todo como estaba. */
  #rest(): void {
    this.#running = false;
    this.#timeline.stop();
    this.#root.classList.remove(LIVE_CLASS);
    const parts = [
      this.#opening,
      this.#gallery,
      this.#experience,
      this.#skills,
      this.#contact,
      this.#bar,
    ];
    for (const part of parts) part.release();
  }

  /** Lleva la página hasta dejar un proyecto en el centro. */
  revealProject(item: HTMLElement): void {
    if (this.#running) goTo(this.#scrollOfProject(item));
    else item.scrollIntoView({ block: 'center' });
  }

  /** Vuelve a un proyecto si la página se ha salido de la lista o se ha alejado más de una ventana. */
  holdProject(item: HTMLElement): void {
    if (!this.#running) return;
    const top = this.#scrollOfProject(item);
    const isFar = Math.abs(scrollY - top) > this.#view.height;
    if (isFar || !this.#projects.isInList(this.#timeline.progressOf(this.#projects))) goTo(top);
  }

  #scrollOfProject(item: HTMLElement): number {
    return this.#timeline.scrollAt(this.#projects, this.#projects.progressAt(item));
  }

  /** Enseña un campo o un aviso del contacto si ha quedado fuera de la vista. */
  revealInContact(element: HTMLElement): void {
    if (!this.#running) return;
    const now = this.#timeline.progressOf(this.#contact);
    const progress = this.#contact.progressToSee(element, now, this.#view);
    if (progress !== null) goTo(this.#timeline.scrollAt(this.#contact, progress));
  }

  /** Cuánto se ve la lista de proyectos, de 0 a 1. */
  fadeProjects(visible: number): void {
    this.#gallery.fade(visible);
  }

  /** Baja desde el último proyecto (0) hasta el título de la experiencia (1). */
  descend(progress: number): void {
    const { lastItem } = this.#gallery;
    if (!lastItem) return;
    goTo(mix(this.#scrollOfProject(lastItem), this.#scrollOfTitle(), progress));
    this.#gallery.fade(ramp(progress, 0.35, 0.6));
  }

  /** Acaba la bajada: el título de la experiencia recoge a quien llega. */
  land(): void {
    this.#experience.welcome();
    goTo(this.#scrollOfTitle());
  }

  #scrollOfTitle(): number {
    return this.#timeline.scrollAtScreens(this.#experience, this.#experience.titleScreens);
  }

  /** El contacto ha cambiado de tamaño. */
  measureContact(): void {
    if (!this.#running) return;
    this.#contact.resize(this.#view);
    this.#backdrop.wake();
  }

  /** Vuelve a medirlo todo porque el contenido ha cambiado de tamaño. */
  remeasure(): void {
    this.#backdrop.measure(true);
  }
}
