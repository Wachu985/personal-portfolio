import type { Take } from '@/presentation/motion/camera';
import type { Quad } from '@/presentation/motion/geometry';

/* Esquinas que apuntó el programa que dibujó los fotogramas (Three.js), de 0 a 1 en la imagen. */

export const RENDERED_SCREENS: readonly { take: Take; quad: Quad }[] = [
  {
    take: { shot: 'open', step: 0 },
    quad: [
      [0.1996, 0.8167],
      [0.8004, 0.8167],
      [0.7848, 0.2204],
      [0.2152, 0.2204],
    ],
  },
  {
    take: { shot: 'open', step: 12 },
    quad: [
      [0.0804, 0.3846],
      [0.9196, 0.3846],
      [0.7867, 0.403],
      [0.2134, 0.403],
    ],
  },
  {
    take: { shot: 'open', step: 20 },
    quad: [
      [0.2794, 0.1573],
      [0.7207, 0.1573],
      [0.7252, 0.6135],
      [0.2748, 0.6135],
    ],
  },
  {
    take: { shot: 'open', step: 28 },
    quad: [
      [0.1464, 0.0755],
      [0.8536, 0.0755],
      [0.862, 0.8112],
      [0.138, 0.8112],
    ],
  },
  {
    take: { shot: 'open', step: 35 },
    quad: [
      [-0.0108, -0.0271],
      [1.0108, -0.0271],
      [1.0108, 1.0271],
      [-0.0108, 1.0271],
    ],
  },
  {
    take: { shot: 'dive', step: 0 },
    quad: [
      [-0.0108, -0.0271],
      [1.0108, -0.0271],
      [1.0108, 1.0271],
      [-0.0108, 1.0271],
    ],
  },
  {
    take: { shot: 'dive', step: 5 },
    quad: [
      [-0.0408, -0.2814],
      [1.0409, -0.2814],
      [0.9606, 0.744],
      [0.0394, 0.744],
    ],
  },
];

export const RENDERED_CHIPS: readonly { take: Take; chip: number; quad: Quad }[] = [
  {
    take: { shot: 'board', step: 0 },
    chip: 0,
    quad: [
      [0.0331, 0.3273],
      [0.4552, 0.2514],
      [0.5068, 0.6455],
      [-0.002, 0.7559],
    ],
  },
  {
    take: { shot: 'board', step: 6 },
    chip: 0,
    quad: [
      [0.3081, 0.4703],
      [0.6589, 0.4022],
      [0.7352, 0.7524],
      [0.3261, 0.8458],
    ],
  },
  {
    take: { shot: 'board', step: 12 },
    chip: 1,
    quad: [
      [0.0937, 0.3677],
      [0.4008, 0.3112],
      [0.4291, 0.5936],
      [0.0784, 0.6675],
    ],
  },
  {
    take: { shot: 'board', step: 24 },
    chip: 2,
    quad: [
      [0.0937, 0.3677],
      [0.4008, 0.3112],
      [0.4291, 0.5936],
      [0.0784, 0.6675],
    ],
  },
  {
    take: { shot: 'board', step: 36 },
    chip: 3,
    quad: [
      [0.1075, 0.377],
      [0.3883, 0.325],
      [0.4122, 0.5823],
      [0.0955, 0.6485],
    ],
  },
  {
    take: { shot: 'retreat', step: 0 },
    chip: 3,
    quad: [
      [0.1075, 0.377],
      [0.3883, 0.325],
      [0.4122, 0.5823],
      [0.0955, 0.6485],
    ],
  },
  {
    take: { shot: 'retreat', step: 5.5 },
    chip: 3,
    quad: [
      [0.287, 0.2519],
      [0.3673, 0.2467],
      [0.3678, 0.3345],
      [0.2861, 0.3399],
    ],
  },
  {
    take: { shot: 'retreat', step: 11 },
    chip: 0,
    quad: [
      [0.5996, 0.3003],
      [0.6722, 0.3003],
      [0.6745, 0.3824],
      [0.6009, 0.3824],
    ],
  },
  {
    take: { shot: 'retreat', step: 11 },
    chip: 3,
    quad: [
      [0.3239, 0.2315],
      [0.3702, 0.2315],
      [0.3691, 0.2832],
      [0.3224, 0.2832],
    ],
  },
];
