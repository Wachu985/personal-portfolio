import { mix, ramp, smoother } from './math';
import { CHIPS, FULLY_OPEN, HINGE, LID_CENTER } from './measures';
import type { Vector } from './vector';
import { cross, dot, mixVector, normalize, subtract } from './vector';

/*
 * El portátil y la cámara en tres dimensiones, con las mismas cuentas que calcularon los fotogramas.
 * Así se sabe en cada instante dónde caen la tapa, la pantalla y los chips, y qué tapa el portátil.
 * Las medidas van en metros.
 */

/** Tomas de la película: se abre, se entra hasta la placa, se recorre y se aleja. */
export type Shot = 'open' | 'dive' | 'board' | 'retreat';

/** Pasos de cámara de cada toma. */
export const SHOT_STEPS: Readonly<Record<Shot, number>> = {
  open: 35,
  dive: 39,
  board: 36,
  retreat: 11,
};

/** Un punto de la película. */
export interface Take {
  readonly shot: Shot;
  readonly step: number;
}

/** Postura del portátil y de la cámara en un instante. */
export interface Pose {
  /** Grados de apertura de la tapa. */
  readonly opening: number;
  /** Altura a la que flota el teclado. */
  readonly lift: number;
  readonly position: Vector;
  readonly target: Vector;
}

/** Lleva un punto del espacio a la imagen: x, y (0 a 1) y distancia a la cámara. */
export type Lens = (point: Vector) => Vector;

const DEGREE = Math.PI / 180;
const ASPECT = 1.6;
const TAN_HALF_FIELD = Math.tan(15 * DEGREE);

const KEYBOARD_LIFT = 0.62;

type Aim = Pick<Pose, 'position' | 'target'>;

const mixAim = (a: Aim, b: Aim, amount: number): Aim => ({
  position: mixVector(a.position, b.position, amount),
  target: mixVector(a.target, b.target, amount),
});

const TILT = (FULLY_OPEN - 90) * DEGREE;
const SCREEN_CENTER: Vector = [
  0,
  HINGE[0] + Math.cos(TILT) * LID_CENTER,
  HINGE[1] - Math.sin(TILT) * LID_CENTER,
];
const ABOVE_LID: Aim = { position: [0, 0.6, 0.1], target: [0, 0, 0] };
const IN_FRONT: Aim = { position: [0, 0.23, 0.66], target: [0, 0.085, -0.07] };
/** Justo delante de la pantalla: la llena entera. */
const INSIDE_SCREEN: Aim = {
  position: [
    0,
    SCREEN_CENTER[1] + Math.sin(TILT) * 0.343,
    SCREEN_CENTER[2] + Math.cos(TILT) * 0.343,
  ],
  target: SCREEN_CENTER,
};
const HIGH_ABOVE: Aim = { position: [0, 0.47, 0.13], target: [0, 0, -0.005] };

const overBoard = (x: number, z: number, height = 1): Aim => ({
  position: [x + 0.008 * height, 0.004 + 0.062 * height, z + 0.054 * height],
  target: [x + 0.0165 * height, 0.005, z + 0.003],
});
const overChip = (index: number): Aim => {
  const chip = CHIPS[index] ?? CHIPS[0];
  return overBoard(chip.x, chip.z);
};

const eased = (value: number, from: number, to: number): number => smoother(ramp(value, from, to));

const poses: Readonly<Record<Shot, (progress: number) => Pose>> = {
  open: (progress) => ({
    opening: FULLY_OPEN * eased(progress, 0.12, 0.62),
    lift: 0,
    ...mixAim(
      mixAim(ABOVE_LID, IN_FRONT, eased(progress, 0.05, 0.66)),
      INSIDE_SCREEN,
      eased(progress, 0.5, 1),
    ),
  }),
  dive: (progress) => ({
    opening: FULLY_OPEN,
    lift: KEYBOARD_LIFT * ramp(progress, 0.3, 0.64) ** 2,
    ...mixAim(
      mixAim(INSIDE_SCREEN, HIGH_ABOVE, eased(progress, 0, 0.36)),
      overChip(0),
      eased(progress, 0.54, 1),
    ),
  }),
  board: (progress) => {
    const leg = Math.min(CHIPS.length - 2, Math.floor(progress * (CHIPS.length - 1)));
    const amount = eased(progress * (CHIPS.length - 1) - leg, 0.12, 0.88);
    const from = CHIPS[leg] ?? CHIPS[0];
    const to = CHIPS[leg + 1] ?? CHIPS[0];
    const height = 1 + 0.25 * Math.sin(Math.PI * amount);
    return {
      opening: FULLY_OPEN,
      lift: KEYBOARD_LIFT,
      ...overBoard(mix(from.x, to.x, amount), mix(from.z, to.z, amount), height),
    };
  },
  retreat: (progress) => ({
    opening: FULLY_OPEN,
    lift: KEYBOARD_LIFT,
    ...mixAim(overChip(CHIPS.length - 1), HIGH_ABOVE, smoother(progress)),
  }),
};

export const poseAt = ({ shot, step }: Take): Pose => poses[shot](step / SHOT_STEPS[shot]);

/** Con la cámara dentro de la pantalla, donde se leen los proyectos. */
export const READING_POSE = poseAt({ shot: 'open', step: SHOT_STEPS.open });

/** La placa entera a la vista, con el teclado ya apartado. Por aquí se pasa de una toma a otra. */
export const ABOVE_BOARD: Take = { shot: 'dive', step: 26 };

export function lensOf({ position, target }: Pose): Lens {
  const forward = normalize(subtract(target, position));
  const right = normalize(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  return (point) => {
    const offset = subtract(point, position);
    const depth = dot(offset, forward);
    const scale = 1 / (2 * TAN_HALF_FIELD * depth);
    return [0.5 + (dot(offset, right) * scale) / ASPECT, 0.5 - dot(offset, up) * scale, depth];
  };
}
