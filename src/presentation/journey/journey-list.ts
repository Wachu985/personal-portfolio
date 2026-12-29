import { findAll } from '@/presentation/dom';
import type { ProjectList } from '@/presentation/viewer/project-list';
import type { Journey } from './journey';

/** La lista de proyectos del recorrido, tal como la necesita la ficha. También sigue al foco. */
export function createProjectList(journey: Journey, rail: HTMLElement): ProjectList {
  const linkOf = (path: string): HTMLAnchorElement | undefined =>
    findAll<HTMLAnchorElement>(rail, '[data-project-link]').find((link) => link.pathname === path);
  const itemOf = (path: string): HTMLElement | null => linkOf(path)?.closest('li') ?? null;
  /** Al cerrar una ficha el foco vuelve a la lista, que ya está en su sitio y no debe moverse. */
  let isReturning = false;
  rail.addEventListener('focusin', ({ target, relatedTarget }) => {
    if (!(target instanceof HTMLElement) || !target.matches(':focus-visible')) return;
    const comesFromViewer = relatedTarget instanceof Element && relatedTarget.closest('dialog');
    if (isReturning || comesFromViewer) return;
    const item = target.closest('li');
    if (item) journey.revealProject(item);
  });

  return {
    get ready() {
      return journey.running;
    },
    thumbnail: (path) => itemOf(path)?.querySelector<HTMLElement>('.device') ?? null,
    focus: (path, withOutline) => {
      isReturning = true;
      linkOf(path)?.focus({ preventScroll: true, focusVisible: withOutline });
      isReturning = false;
    },
    reveal: (path) => {
      const item = itemOf(path);
      if (item) journey.revealProject(item);
    },
    hold: (path) => {
      const item = itemOf(path);
      if (item) journey.holdProject(item);
    },
    fade: (visible) => journey.fadeProjects(visible),
    descend: (progress) => journey.descend(progress),
    land: () => journey.land(),
  };
}
