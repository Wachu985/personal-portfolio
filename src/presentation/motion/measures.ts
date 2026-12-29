/* Medidas del portátil, en metros y grados. Son las mismas con las que se calcularon los fotogramas. */

export const LAPTOP = { width: 0.312, depth: 0.221, corner: 0.0115 };
export const HINGE = [0.0098, -0.1085] as const;
export const LID_CENTER = 0.1135;
export const FULLY_OPEN = 108;

export const CHIPS = [
  { x: 0.058, z: -0.047, width: 0.031, height: 0.0232 },
  { x: 0.018, z: -0.069, width: 0.022, height: 0.0165 },
  { x: -0.029, z: -0.045, width: 0.022, height: 0.0165 },
  { x: -0.066, z: -0.071, width: 0.02, height: 0.015 },
] as const;

/** Proporción de la tapa: alto entre ancho. */
export const LID_RATIO = LAPTOP.depth / LAPTOP.width;
