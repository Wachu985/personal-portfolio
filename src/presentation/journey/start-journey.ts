import { openBackdrop } from '@/presentation/backdrop/backdrop';
import { find, findAll } from '@/presentation/dom';
import type { FrameUrl } from '@/presentation/motion/stage';
import { Stage } from '@/presentation/motion/stage';
import { ProjectPages } from '@/presentation/viewer/project-pages';
import { ProjectViewer } from '@/presentation/viewer/project-viewer';
import { createBar } from './bar';
import { Journey } from './journey';
import { createProjectList } from './journey-list';
import { SectionScroll } from './section-scroll';

const SMALL_SCREEN = '(max-width: 43.74em)';

/** En una pantalla pequeña bastan los fotogramas pequeños. */
const frameUrl = (): FrameUrl => {
  const folder = matchMedia(SMALL_SCREEN).matches ? 960 : 1280;
  return (shot, index) => `/scene/${folder}/${shot}-${String(index).padStart(3, '0')}.webp`;
};

/** Lo que ya se ve va primero; el resto de la película y las fotos, cuando la página ha cargado. */
function loadTheRest(stage: Stage, root: HTMLElement): void {
  const load = (): void => {
    stage.load('dive', 'board', 'retreat');
    for (const image of findAll<HTMLImageElement>(root, '[data-rail] img')) image.loading = 'eager';
  };
  if (document.readyState === 'complete') load();
  else addEventListener('load', load, { once: true });
}

/** El foco y las direcciones con # llevan a su sitio, aunque lo que se busca no esté en el flujo normal. */
function followFocusAndLinks(journey: Journey, root: HTMLElement): void {
  const sheet = find(root, '[data-sheet]');
  sheet.addEventListener('focusin', ({ target }) => {
    if (target instanceof HTMLElement) journey.revealInContact(target.closest('p') ?? target);
  });
  // Los avisos del formulario lo hacen crecer
  new ResizeObserver(() => journey.measureContact()).observe(sheet);
  const followHash = (): void => {
    const item = document.getElementById(location.hash.slice(1))?.closest<HTMLElement>('li');
    if (item) journey.revealProject(item);
  };
  addEventListener('hashchange', followHash);
  followHash();
}

/** Abre los proyectos encima de la lista. Sus páginas se piden cuando se acercan a la vista. */
function openProjectsInPlace(
  journey: Journey,
  root: HTMLElement,
  viewer: HTMLDialogElement,
  onContent: () => void,
): void {
  const pages = new ProjectPages();
  const rail = find(root, '[data-rail]');
  const list = createProjectList(journey, rail);
  new ProjectViewer(viewer, pages, list, onContent);
  const nearby = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting || !(target instanceof HTMLAnchorElement)) continue;
      nearby.unobserve(target);
      pages.get(target.pathname).catch(() => undefined);
    }
  });
  for (const link of findAll(rail, '[data-project-link]')) nearby.observe(link);
}

/** Pone en marcha el recorrido de la portada. Sin movimiento no hace nada y queda la versión quieta. */
export function startJourney(): void {
  const root = document.documentElement;
  if (!root.classList.contains('journey')) return;
  const backdrop = openBackdrop();
  const canvas = find<HTMLCanvasElement>(document, '[data-stage]');
  const stage = new Stage(canvas, backdrop.dust, frameUrl(), () => backdrop.wake());
  const bar = createBar(find(document, '[data-site-bar]'));
  const journey = new Journey({ root, backdrop, stage, bar });
  stage.load('open');
  backdrop.direct(journey);
  addEventListener('scroll', () => backdrop.wake(), { passive: true });
  // La letra, al llegar, cambia lo que mide cada parte
  void document.fonts.ready.then(() => journey.remeasure());
  followFocusAndLinks(journey, root);
  const viewer = find<HTMLDialogElement>(root, '[data-viewer]');
  openProjectsInPlace(journey, root, viewer, () => backdrop.refreshToggles());
  loadTheRest(stage, root);
  new SectionScroll(journey, viewer);
}
