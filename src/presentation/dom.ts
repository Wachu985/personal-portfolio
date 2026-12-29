/** Un elemento que tiene que estar en la página. Si falta, el fallo dice cuál. */
export function find<T extends Element = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Falta "${selector}" en la página.`);
  return element;
}

export const findAll = <T extends Element = HTMLElement>(
  root: ParentNode,
  selector: string,
): T[] => [...root.querySelectorAll<T>(selector)];
