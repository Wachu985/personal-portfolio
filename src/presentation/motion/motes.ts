import { mix } from './math';
import type { Vector } from './vector';

export const REACH = 1.7;

export interface Mote {
  readonly start: Vector;
  readonly velocity: Vector;
  readonly size: number;
  readonly brightness: number;
}

function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
  };
}

export function createMotes(count: number, seed = 1985): Mote[] {
  const random = seededRandom(seed);
  const within = (reach: number): number => mix(-reach, reach, random());
  return Array.from({ length: count }, () => {
    const turn = random() * Math.PI * 2;
    const rise = within(1);
    const speed = mix(0.01, 0.034, random());
    const across = Math.sqrt(1 - rise * rise) * speed;
    return {
      start: [within(REACH), within(REACH), within(REACH)],
      velocity: [Math.cos(turn) * across, rise * speed, Math.sin(turn) * across],
      size: mix(0.7, 3.3, random() ** 1.6),
      brightness: mix(0.28, 0.88, random()),
    };
  });
}

const wrap = (value: number): number =>
  value - Math.floor((value + REACH) / (REACH * 2)) * REACH * 2;

export const moteAt = ({ start, velocity }: Mote, seconds: number, shift: number): Vector => [
  wrap(start[0] + velocity[0] * seconds - shift),
  wrap(start[1] + velocity[1] * seconds),
  wrap(start[2] + velocity[2] * seconds),
];
