import { find, findAll } from '@/presentation/dom';
import { clamp, ramp } from '@/presentation/motion/math';
import { flyFrom, flyTo, rise, vanish } from './flight';
import type { ProjectList } from './project-list';
import type { ProjectPage, ProjectPages } from './project-pages';
import { canonicalLink } from './project-pages';

const VIEWER_STATE = { viewer: true };
const isViewerEntry = (): boolean =>
  Boolean((history.state as { viewer?: boolean } | null)?.viewer);

const PATIENCE = 1200;

async function inTime<Value>(promise: Promise<Value>): Promise<Value> {
  let timer = 0;
  const tooLate = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => reject(new Error('The page took too long to load')), PATIENCE);
  });
  return Promise.race([promise, tooLate]).finally(() => clearTimeout(timer));
}

const isPlainClick = (event: MouseEvent): boolean =>
  !event.button && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

export class ProjectViewer {
  readonly #dialog: HTMLDialogElement;
  readonly #pages: ProjectPages;
  readonly #list: ProjectList;
  readonly #onContent: () => void;
  readonly #home = { title: document.title, address: canonicalLink(document).href };
  #path: string | null = null;
  #hidden: HTMLElement | null = null;
  #leaving = false;
  #descent = 0;
  #usesKeyboard = false;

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
    addEventListener('touchmove', (event) => this.#stopOutside(event), { passive: false });
    addEventListener('scroll', () => this.#holdList(), { passive: true });
    addEventListener('popstate', () => void this.#followAddress());
    addEventListener('resize', () => requestAnimationFrame(() => this.#refit()));
  }

  #follow(event: MouseEvent): void {
    if (!isPlainClick(event) || !(event.target instanceof Element)) return;
    const link = event.target.closest('a');
    if (!link) return;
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
      history.scrollRestoration = 'manual';
      history.pushState(VIEWER_STATE, '', path);
    }
    await this.#show(path, isNext ? link.querySelector('.device') : this.#list.thumbnail(path));
    if (isNext) this.#list.reveal(path);
  }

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
    this.#identifyAs(page);
    this.#onContent();
    this.#coverPage(true);
    if (!this.#dialog.open) this.#dialog.showModal();
    this.#dialog.scrollTop = 0;
    this.#setDescent(0);
    this.#holdList();

    const title = find(this.#dialog, 'h1');
    title.id = 'viewer-title';
    title.tabIndex = -1;
    title.focus({ preventScroll: true });

    const cover = this.#cover();
    if (place?.width) {
      if (isFirst && from instanceof HTMLElement) this.#hide(from);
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

  #identifyAs({ title, address }: Pick<ProjectPage, 'title' | 'address'>): void {
    document.title = title;
    canonicalLink(document).href = address;
  }

  #cover(): HTMLElement {
    return find(this.#dialog, '[data-cover] .device');
  }

  #leave(): void {
    if (!this.#path || this.#leaving) return;
    this.#leaving = true;
    history.back();
  }

  #return(): void {
    const path = this.#path;
    if (!path) return;
    this.#leaving = true;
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
    const close = (): void => {
      if (this.#leaving) this.#close();
    };
    animation.finished.then(close, close);
  }

  #stopOutside(event: TouchEvent): void {
    const isOutside = event.target instanceof Node && !this.#dialog.contains(event.target);
    if (this.#path && isOutside && event.cancelable) event.preventDefault();
  }

  #holdList(): void {
    if (this.#path && !this.#leaving && !this.#descent) this.#list.hold(this.#path);
  }

  #descend(): void {
    const ending = this.#dialog.querySelector<HTMLElement>('[data-ending]');
    if (!ending?.offsetHeight || !this.#path || this.#leaving) return;
    const { scrollHeight, clientHeight, scrollTop } = this.#dialog;
    const left = scrollHeight - clientHeight - scrollTop;
    const descent = clamp(1 - left / ending.offsetHeight);
    if (descent === this.#descent) return;
    this.#setDescent(descent);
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
    if (path) this.#list.focus(path, this.#usesKeyboard);
    this.#clear();
    this.#hide(null);
    this.#coverPage(false);
    this.#identifyAs(this.#home);
    this.#releaseScroll();
  }

  #releaseScroll(): void {
    setTimeout(() => {
      if (!isViewerEntry()) history.scrollRestoration = 'auto';
    });
  }

  #clear(): void {
    for (const animation of this.#dialog.getAnimations()) animation.cancel();
    this.#dialog.replaceChildren();
  }

  #coverPage(covered: boolean): void {
    document.body.toggleAttribute('data-viewing', covered);
    this.#list.fade(covered ? 0 : 1);
  }

  #hide(thumbnail: HTMLElement | null): void {
    if (this.#hidden) this.#hidden.style.visibility = '';
    this.#hidden = thumbnail;
    if (thumbnail) thumbnail.style.visibility = 'hidden';
  }

  #refit(): void {
    if (!this.#path || this.#leaving || this.#descent) return;
    if (this.#list.ready) this.#list.reveal(this.#path);
    else location.reload();
  }
}
