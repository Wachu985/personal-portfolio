import type { Take } from './camera';
import { poseAt } from './camera';
import type { Box, View } from './geometry';
import { centered, isPortrait } from './geometry';
import { boardAxis, chipCenter } from './laptop';
import { clamp, mix } from './math';

/* Qué sitio ocupa la imagen en la ventana. Los fotogramas son apaisados (16:10). */

const RATIO = 1.6;

const laptop = (view: View, width: number): Box => centered(view, { width, height: width / RATIO });

/**
 * La imagen con el portátil. Con `fill` a 1 llena la ventana, que es lo que hace falta dentro de la
 * pantalla; con 0 encoge lo justo para que el portátil se vea entero en cualquier ventana.
 */
export function laptopBox(view: View, fill: number): Box {
  const full = Math.max(view.width, view.height * RATIO);
  const whole = isPortrait(view)
    ? Math.min(view.width * 1.52, full)
    : Math.min(view.height * 1.9, full);
  return laptop(view, mix(whole, full, fill));
}

/** La placa. En vertical ocupa la mitad de arriba, con el chip centrado; en horizontal, todo. */
export function chipBox(view: View, take: Take, chip: number): Box {
  if (!isPortrait(view)) return laptopBox(view, 1);
  const width = view.width * 1.8;
  const box = { x: 0, y: 0, width, height: width / RATIO };
  const [center] = chipCenter(chip, poseAt(take), box);
  return { ...box, x: clamp(view.width / 2 - center, view.width - width, 0) };
}

/**
 * Sitio que tiene que ocupar una toma para que la placa caiga donde cae en otra. Así se pasa de una a otra
 * sin que se note el corte.
 */
export function alignedBox(take: Take, other: Take, otherBox: Box): Box {
  const unit = { x: 0, y: 0, width: RATIO, height: 1 };
  const mine = boardAxis(poseAt(take), unit);
  const target = boardAxis(poseAt(other), otherBox);
  const scale = target.length / mine.length;
  return {
    x: target.middle[0] - mine.middle[0] * scale,
    y: target.middle[1] - mine.middle[1] * scale,
    width: unit.width * scale,
    height: unit.height * scale,
  };
}
