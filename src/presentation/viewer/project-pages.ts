import { find, findAll } from '@/presentation/dom';

export interface ProjectPage {
  readonly title: string;
  /** Una copia nueva de la cabecera y el contenido de la página. */
  content(): DocumentFragment;
}

/** Añade los estilos de otra página que falten en esta, y espera a que lleguen. */
async function adoptStyles(source: Document): Promise<void> {
  const present = new Set(
    findAll(document, 'link[rel="stylesheet"], style').map((style) => style.outerHTML),
  );
  const missing = findAll(source, 'link[rel="stylesheet"], style').filter(
    (style) => !present.has(style.outerHTML),
  );
  await Promise.all(
    missing.map((style) => {
      const copy = document.importNode(style, true);
      const loaded = new Promise((resolve, reject) => {
        if (copy instanceof HTMLLinkElement) {
          copy.addEventListener('load', resolve);
          copy.addEventListener('error', reject);
        } else resolve(null);
      });
      document.head.append(copy);
      return loaded;
    }),
  );
}

async function load(path: string): Promise<ProjectPage> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path} responde ${response.status}`);
  const page = new DOMParser().parseFromString(await response.text(), 'text/html');
  const content = document.createDocumentFragment();
  content.append(find(page, 'header'), ...find(page, 'main').children);
  await adoptStyles(page);
  return {
    title: page.title,
    content: () => document.importNode(content, true),
  };
}

/** Páginas de proyecto, tal como se publican. Cada una se pide una vez. */
export class ProjectPages {
  readonly #pages = new Map<string, Promise<ProjectPage>>();

  get(path: string): Promise<ProjectPage> {
    const known = this.#pages.get(path);
    if (known) return known;
    const page = load(path);
    this.#pages.set(path, page);
    // Un fallo de red no se recuerda: la próxima vez se vuelve a pedir
    page.catch(() => this.#pages.delete(path));
    return page;
  }
}
