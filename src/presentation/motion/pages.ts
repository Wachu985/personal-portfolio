import { clamp, ramp } from './math';
import type { Rest } from './rests';
import { restsToRead } from './rests';

export interface Reading {
  readonly page: number;
  readonly isOpen: boolean;
  readonly progress: number;
}

const OPEN = 0.9;
const READING = [0.2, 0.75] as const;

export function readingAt(position: number, count: number): Reading {
  if (position < 0) return { page: -1, isOpen: false, progress: 0 };
  const page = clamp(Math.floor(position), 0, count - 1);
  const within = position - page;
  return { page, isOpen: within < OPEN, progress: ramp(within, ...READING) };
}

export const restsOfPage = (page: number, excess: number): readonly Rest[] =>
  restsToRead(page + READING[0], page + READING[1], excess);
