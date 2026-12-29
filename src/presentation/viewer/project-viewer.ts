import { find, findAll } from '@/presentation/dom';
import { clamp, ramp } from '@/presentation/motion/math';
import { flyFrom, flyTo, rise, vanish } from './flight';
import type { ProjectList } from './project-list';
import type { ProjectPages } from './project-pages';

/** Estado del historial con una ficha abierta: la entrada anterior es siempre la lista. */
const VIEWER_STATE = { viewer: true };
const isViewerEntry = (): boolean =>
  Boolean((history.state as { viewer?: boolean } | null)?.viewer);

/** Si la página tarda más que esto, se va a ella y el navegador enseña que está cargando. */
const PATIENCE = 1200;

async function inTime<Value>(promise: Promise<Value>): Promise<Value> {
  let timer = 0;
  const tooLate = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => reject(new Error('Tarda demasiado')), PATIENCE);
  });
  return Promise.race([promise, tooLate]).finally(() => clearTimeout(timer));
}

/** Un clic normal. Con otra tecla o botón, manda el navegador: abre otra pestaña, por ejemplo. */
const isPlainClick = (event: MouseEvent): boolean =>
  !event.button && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * Abre la página de un proyecto encima de la lista. Su foto vuela desde la lista y, al volver, regresa. La
 * dirección cambia como en una visita normal. Al final del último proyecto, se sigue bajando y la portada
 * continúa por la experiencia.
 */
export class ProjectViewer {
  readonly #dialog: HTMLDialogElement;
  readonly #pages: ProjectPages;
  readonly #list: ProjectList;
  readonly #onContent: () => void;
  readonly #homeTitle = document.title;
  /** Dirección del proyecto abierto. */
  #path: string | null = null;
  #hidden: HTMLElement | null = null;
  #leaving = false;
  #descent = 0;
  #usesKeyboard = false;

  /** `onContent` avisa de que ha entrado contenido nuevo en la página. */
  constructor(
    dialog: HTMLDialogElement,
    pages: ProjectPages,
    list: ProjectList,
    onContent: () => void,
  ) {
    this.#dialog = dialog;
    this.#pages = pages;
    this.#list = list;
    this.#onContent = onContent;
    document.addEventListener('click', (event) => this.#follow(event));
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      this.#usesKeyboard = true;
      this.#leave();
    });
    dialog.addEventListener('scroll', () => this.#descend(), { passive: true });
    // Un gesto empezado justo antes de abrir la ficha seguiría moviendo la lista, que ya no se ve
    addEventListener('touchmove', (event) => this.#stopOutside(event), { passive: false });
    addEventListener('scroll', () => this.#holdList(), { passive: true });
    addEventListener('popstate', () => void this.#followAddress());
    addEventListener('resize', () => requestAnimationFrame(() => this.#refit()));
  }

  #follow(event: MouseEvent): void {
    if (!isPlainClick(event) || !(event.target instanceof Element)) return;
    const link = event.target.closest('a');
    if (!link) return;
    // Un enlace activado con Intro llega como un clic sin pulsaciones
    this.#usesKeyboard = event.detail === 0;
    if (link.matches('[data-project-link]') && this.#list.ready) {
      event.preventDefault();
      void this.#visit(link);
    } else if (this.#path && link.matches('[data-back]')) {
      event.preventDefault();
      this.#leave();
    } else if (this.#path && link.matches('[data-continue]')) {
      event.preventDefault();
      this.#dialog.scrollTo({ top: this.#dialog.scrollHeight, behavior: 'smooth' });
    }
  }

  /** Abre el proyecto de un enlace, de la lista o de la ficha que ya está abierta. */
  async #visit(link: HTMLAnchorElement): Promise<void> {
    if (this.#leaving) return;
    const path = link.pathname;
    const isNext = this.#path !== null;
    try {
      await inTime(this.#pages.get(path));
    } catch {
      location.assign(path);
      return;
    }
    if (this.#leaving || (this.#path !== null) !== isNext) return;
    if (isNext) history.replaceState(VIEWER_STATE, '', path);
    else {
      // Al volver no debe moverse el scroll: la foto regresa al punto del que salió
      history.scrollRestoration = 'manual';
      history.pushState(VIEWER_STATE, '', path);
    }
    await this.#show(path, isNext ? link.querySelector('.device') : this.#list.thumbnail(path));
    if (isNext) this.#list.reveal(path);
  }

  /** Atrás y Adelante. */
  async #followAddress(): Promise<void> {
    if (isViewerEntry()) {
      if (location.pathname === this.#path && !this.#leaving) return;
      if (!this.#list.ready) {
        location.reload();
        return;
      }
      this.#list.reveal(location.pathname);
      await this.#show(location.pathname, null).catch(() => location.reload());
    } else if (this.#path) this.#return();
    else this.#releaseScroll();
  }

  async #show(path: string, from: Element | null): Promise<void> {
    const page = await this.#pages.get(path);
    const isFirst = this.#path === null;
    const place = from?.getBoundingClientRect();
    const picture = from?.querySelector('img')?.currentSrc;
    this.#path = path;
    this.#leaving = false;
    this.#clear();
    this.#dialog.replaceChildren(page.content());
    document.title = page.title;
    this.#onContent();
    this.#coverPage(true);
    if (!this.#dialog.open) this.#dialog.showModal();
    this.#dialog.scrollTop = 0;
    this.#setDescent(0);
    this.#holdList();

    // El foco va al título: con un lector de pantalla se oye qué proyecto es
    const title = find(this.#dialog, 'h1');
    title.id = 'viewer-title';
    title.tabIndex = -1;
    title.focus({ preventScroll: true });

    const cover = this.#cover();
    if (place?.width) {
      if (isFirst && from instanceof HTMLElement) this.#hide(from);
      // Mientras llega la foto grande se ve la de la lista
      if (picture) find(cover, 'img').style.background = `url("${picture}") center / cover`;
      flyFrom(cover, place);
    }
    rise(
      [find(this.#dialog, 'header'), ...find(this.#dialog, '[data-story]').children],
      place ? 200 : 0,
    );
    const next = this.#dialog.querySelector<HTMLAnchorElement>('[data-project-link]');
    if (next) void this.#pages.get(next.pathname).catch(() => undefined);
  }

  #cover(): HTMLElement {
    return find(this.#dialog, '[data-cover] .device');
  }

  /** Sale por donde se entró. El historial avisa y entonces vuelve la foto. */
  #leave(): void {
    if (!this.#path || this.#leaving) return;
    this.#leaving = true;
    history.back();
  }

  /** La foto regresa a su sitio en la lista. */
  #return(): void {
    const path = this.#path;
    if (!path) return;
    this.#leaving = true;
    // A mitad de la bajada la foto ya no está a la vista: la ficha se funde sobre la lista
    if (this.#descent) {
      this.#list.reveal(path);
      this.#coverPage(false);
      this.#finishAfter(vanish(this.#dialog, 240));
      return;
    }
    const thumbnail = this.#list.thumbnail(path);
    const place = thumbnail?.getBoundingClientRect();
    this.#coverPage(false);
    if (!thumbnail || !place?.width) {
      this.#close();
      return;
    }
    if (thumbnail !== this.#hidden) this.#hide(thumbnail);
    const cover = this.#cover();
    for (const element of findAll(this.#dialog, 'header, [data-story], [data-next]')) {
      vanish(element, 130);
    }
    this.#finishAfter(flyTo(cover, place));
  }

  #finishAfter(animation: Animation): void {
    // Si mientras tanto se abre otra ficha, ya no hay nada que cerrar
    const close = (): void => {
      if (this.#leaving) this.#close();
    };
    animation.finished.then(close, close);
  }

  #stopOutside(event: TouchEvent): void {
    const isOutside = event.target instanceof Node && !this.#dialog.contains(event.target);
    if (this.#path && isOutside && event.cancelable) event.preventDefault();
  }

  /** La lista no se mueve de su proyecto mientras hay una ficha encima. */
  #holdList(): void {
    if (this.#path && !this.#leaving && !this.#descent) this.#list.hold(this.#path);
  }

  /** Al final del último proyecto, el scroll de la ficha mueve también la portada. */
  #descend(): void {
    const ending = this.#dialog.querySelector<HTMLElement>('[data-ending]');
    // Con el final recogido no hay por dónde bajar
    if (!ending?.offsetHeight || !this.#path || this.#leaving) return;
    const { scrollHeight, clientHeight, scrollTop } = this.#dialog;
    const left = scrollHeight - clientHeight - scrollTop;
    const descent = clamp(1 - left / ending.offsetHeight);
    if (descent === this.#descent) return;
    this.#setDescent(descent);
    // La foto vuelve a su sitio en la lista antes de que la lista se vea detrás
    this.#hide(null);
    this.#list.descend(descent);
    if (descent > 0.985) this.#land();
  }

  #setDescent(descent: number): void {
    this.#descent = descent;
    const fade = (selector: string, from: number, to: number): void => {
      const element = this.#dialog.querySelector<HTMLElement>(selector);
      if (element) element.style.opacity = descent ? String(1 - ramp(descent, from, to)) : '';
    };
    fade('article', 0.05, 0.4);
    fade('header', 0, 0.25);
    fade('[data-hint]', 0.45, 0.8);
    find(this.#dialog, 'header').inert = descent > 0.25;
  }

  /** La ficha desaparece y la portada sigue. En el historial se quita: al subir está la lista. */
  #land(): void {
    this.#close();
    this.#list.land();
    history.back();
  }

  #close(): void {
    const path = this.#path;
    this.#path = null;
    this.#leaving = false;
    this.#descent = 0;
    this.#dialog.close();
    // El navegador devuelve el foco al primero que se abrió, y puede que ahora se vea otro
    if (path) this.#list.focus(path, this.#usesKeyboard);
    this.#clear();
    this.#hide(null);
    this.#coverPage(false);
    document.title = this.#homeTitle;
    this.#releaseScroll();
  }

  /**
   * En la lista, el scroll vuelve a ser cosa del navegador. Se espera un momento porque Safari lo recoloca
   * justo después de avisar de que se ha vuelto atrás, y movería la página.
   */
  #releaseScroll(): void {
    setTimeout(() => {
      if (!isViewerEntry()) history.scrollRestoration = 'auto';
    });
  }

  #clear(): void {
    for (const animation of this.#dialog.getAnimations()) animation.cancel();
    this.#dialog.replaceChildren();
  }

  /** Aparta la lista y la barra mientras hay una ficha encima. */
  #coverPage(covered: boolean): void {
    document.body.toggleAttribute('data-viewing', covered);
    this.#list.fade(covered ? 0 : 1);
  }

  /** Esconde la foto de la lista que está volando, y enseña la anterior. */
  #hide(thumbnail: HTMLElement | null): void {
    if (this.#hidden) this.#hidden.style.visibility = '';
    this.#hidden = thumbnail;
    if (thumbnail) thumbnail.style.visibility = 'hidden';
  }

  /** Al cambiar el tamaño de la ventana, la lista sigue en el proyecto abierto. */
  #refit(): void {
    if (!this.#path || this.#leaving || this.#descent) return;
    // Sin recorrido no hay lista detrás: se queda la página del proyecto, que es la dirección actual
    if (this.#list.ready) this.#list.reveal(this.#path);
    else location.reload();
  }
}
