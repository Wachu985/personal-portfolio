import type { Lens, Pose } from './camera';
import { lensOf } from './camera';
import type { Box, Point, Quad } from './geometry';
import { convexHull } from './geometry';
import { CHIPS, HINGE, LAPTOP, LID_CENTER } from './measures';
import type { Vector } from './vector';
import { dot, mixVector, normalize, subtract } from './vector';

/* Dónde cae cada pieza del portátil en la imagen: sirve para poner texto encima y para saber qué tapa. */

const DEGREE = Math.PI / 180;
/** Más cerca de esto, una pieza queda detrás de la cámara. */
const NEAREST = 0.004;

/** De las medidas de la tapa al espacio: gira con la bisagra. */
function lidToWorld(opening: number): (point: Vector) => Vector {
  const angle = Math.PI / 2 - opening * DEGREE;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return ([x, y, z]) => [x, y * cos - z * sin + HINGE[0], y * sin + z * cos + HINGE[1]];
}

const onImage = (lens: Lens, box: Box, point: Vector): Point => {
  const [x, y] = lens(point);
  return [box.x + x * box.width, box.y + y * box.height];
};

/** Rectángulo de esquinas (-1, 1), (1, 1), (1, -1) y (-1, -1), con cada una donde diga `place`. */
const quadOf = (lens: Lens, box: Box, place: (x: number, y: number) => Vector): Quad => [
  onImage(lens, box, place(-1, 1)),
  onImage(lens, box, place(1, 1)),
  onImage(lens, box, place(1, -1)),
  onImage(lens, box, place(-1, -1)),
];

/** Un punto de la pantalla, de -1 a 1 en cada eje, en las medidas de la tapa. */
const onScreen = (x: number, y: number): Vector => [x * 0.15, LID_CENTER + y * 0.09675, 0.0005];

/** Dónde se ve la pantalla del portátil. */
export function screenQuad(pose: Pose, box: Box): Quad {
  const toWorld = lidToWorld(pose.opening);
  return quadOf(lensOf(pose), box, (x, y) => toWorld(onScreen(x, y)));
}

/** Dónde se ve la tapa por fuera, o `null` cuando ya mira hacia otro lado. */
export function lidQuad(pose: Pose, box: Box): Quad | null {
  const toWorld = lidToWorld(pose.opening);
  const outside = -0.0042;
  const surface = toWorld([0, LAPTOP.depth / 2, outside]);
  const normal = subtract(toWorld([0, 0, -1]), toWorld([0, 0, 0]));
  if (dot(subtract(pose.position, surface), normal) <= 0) return null;
  // Por fuera la tapa se lee al revés: su borde de arriba es el de la bisagra
  return quadOf(lensOf(pose), box, (x, y) =>
    toWorld([(x * LAPTOP.width) / 2, ((1 - y) / 2) * LAPTOP.depth - 0.002, outside]),
  );
}

/** Dónde se ve un chip de la placa. */
export function chipQuad(index: number, pose: Pose, box: Box): Quad {
  const chip = CHIPS[index] ?? CHIPS[0];
  return quadOf(lensOf(pose), box, (x, y) => [
    chip.x + (x * chip.width) / 2,
    0.00636,
    chip.z - (y * chip.height) / 2,
  ]);
}

/** Dónde se ve el centro de un chip. */
export function chipCenter(index: number, pose: Pose, box: Box): Point {
  const chip = CHIPS[index] ?? CHIPS[0];
  return onImage(lensOf(pose), box, [chip.x, 0.00636, chip.z]);
}

/** Línea que une el primer chip con el último: da el sitio y el tamaño de la placa en la imagen. */
export function boardAxis(pose: Pose, box: Box): { middle: Point; length: number } {
  const [x0, y0] = chipCenter(0, pose, box);
  const [x1, y1] = chipCenter(CHIPS.length - 1, pose, box);
  return { middle: [(x0 + x1) / 2, (y0 + y1) / 2], length: Math.hypot(x1 - x0, y1 - y0) };
}

/** Contorno del portátil visto desde arriba, con las esquinas redondeadas en tres puntos. */
const OUTLINE: readonly Point[] = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
].flatMap(([sideX = 1, sideY = 1], corner) =>
  [0, 45, 90].map((degrees): Point => {
    const angle = (corner * 90 + degrees) * DEGREE;
    return [
      sideX * (LAPTOP.width / 2 - LAPTOP.corner) + Math.cos(angle) * LAPTOP.corner,
      sideY * (LAPTOP.depth / 2 - LAPTOP.corner) + Math.sin(angle) * LAPTOP.corner,
    ];
  }),
);

/** Silueta de una pieza maciza. Lo que queda detrás de la cámara se recorta. */
function silhouetteOf(
  bottom: readonly Vector[],
  top: readonly Vector[],
  pose: Pose,
  box: Box,
): Point[] {
  const lens = lensOf(pose);
  const forward = normalize(subtract(pose.target, pose.position));
  const depthOf = (point: Vector): number => dot(subtract(point, pose.position), forward);
  const points: Point[] = [];
  const addEdge = (a: Vector | undefined, b: Vector | undefined): void => {
    if (!a || !b) return;
    const depthA = depthOf(a);
    const depthB = depthOf(b);
    if (depthA < NEAREST && depthB < NEAREST) return;
    const cut = mixVector(a, b, (NEAREST - depthA) / (depthB - depthA || 1));
    points.push(onImage(lens, box, depthA < NEAREST ? cut : a));
    points.push(onImage(lens, box, depthB < NEAREST ? cut : b));
  };
  bottom.forEach((point, index) => {
    const next = (index + 1) % bottom.length;
    addEdge(point, bottom[next]);
    addEdge(top[index], top[next]);
    addEdge(point, top[index]);
  });
  return convexHull(points);
}

export interface Silhouettes {
  /** La tapa, con su pantalla: a través de ella se ve el fondo. */
  readonly lid: readonly Point[];
  readonly screen: readonly Point[];
  /** El cuerpo y, mientras sube, el teclado. */
  readonly body: readonly (readonly Point[])[];
}

/** Lo que tapa el portátil en la imagen. */
export function silhouettesOf(pose: Pose, box: Box): Silhouettes {
  const toWorld = lidToWorld(pose.opening);
  const lidAt = (z: number): Vector[] =>
    OUTLINE.map(([x, y]) => toWorld([x, y + LAPTOP.depth / 2 - 0.002, z]));
  const flatAt = (y: number): Vector[] => OUTLINE.map(([x, z]) => [x, y, z]);
  const solid = (bottom: Vector[], top: Vector[]): Point[] => silhouetteOf(bottom, top, pose, box);

  const corner = (x: number, y: number): Vector => toWorld(onScreen(x, y));
  const topLeft = corner(-1, 1);
  const screen = [topLeft, corner(1, 1), corner(1, -1), corner(-1, -1)];
  const inward = subtract(toWorld([0, 0, 1]), toWorld([0, 0, 0]));
  const facesCamera = dot(subtract(pose.position, topLeft), inward) > 0;

  const body = [solid(flatAt(0), flatAt(pose.lift ? 0.0079 : 0.0115))];
  const keyboardInSight = pose.lift > 0 && pose.lift < 0.6;
  if (keyboardInSight) body.push(solid(flatAt(pose.lift + 0.0074), flatAt(pose.lift + 0.0115)));

  return {
    lid: solid(lidAt(-0.0042), lidAt(0.0003)),
    screen: facesCamera ? solid(screen, screen) : [],
    body,
  };
}
