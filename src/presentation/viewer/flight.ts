const EASING = 'cubic-bezier(0.2, 0.75, 0.2, 1)';

/** Transformación que pone un elemento donde está otro rectángulo, con su mismo ancho. */
function over(element: HTMLElement, place: DOMRect): string {
  const own = element.getBoundingClientRect();
  const scale = place.width / own.width;
  return `translate(${place.x - own.x}px, ${place.y - own.y}px) scale(${scale})`;
}

/** El elemento llega volando desde donde estaba otro. */
export function flyFrom(element: HTMLElement, place: DOMRect): Animation {
  element.style.transformOrigin = '0 0';
  return element.animate([{ transform: over(element, place) }, { transform: 'none' }], {
    duration: 680,
    easing: EASING,
  });
}

/** El elemento se va volando hasta donde está otro. */
export function flyTo(element: HTMLElement, place: DOMRect): Animation {
  element.style.transformOrigin = '0 0';
  return element.animate([{ transform: 'none' }, { transform: over(element, place) }], {
    duration: 460,
    easing: EASING,
    fill: 'forwards',
  });
}

/** Los textos suben uno tras otro. */
export function rise(elements: readonly Element[], delay: number): void {
  elements.forEach((element, index) =>
    element.animate(
      [
        { opacity: 0, transform: 'translateY(18px)' },
        { opacity: 1, transform: 'none' },
      ],
      {
        duration: 420,
        delay: delay && delay + Math.min(index, 6) * 45,
        easing: EASING,
        fill: 'backwards',
      },
    ),
  );
}

export const vanish = (element: Element, duration: number): Animation =>
  element.animate([{ opacity: 1 }, { opacity: 0 }], { duration, fill: 'forwards' });
