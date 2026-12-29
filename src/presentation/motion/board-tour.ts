import type { Take } from './camera';
import { ABOVE_BOARD, SHOT_STEPS } from './camera';
import { clamp, mix, ramp, smooth } from './math';
import { CHIPS } from './measures';

const LAST_CHIP = CHIPS.length - 1;
const LEG = SHOT_STEPS.board / LAST_CHIP;

function chipPosition(stop: number): number {
  const cycle = stop % (LAST_CHIP * 2);
  return cycle > LAST_CHIP ? LAST_CHIP * 2 - cycle : cycle;
}

export const chipOfStop = (stop: number): number => Math.round(chipPosition(stop));

export const takeOfChip = (chip: number): Take => ({ shot: 'board', step: chip * LEG });

export const takeOfStop = (stop: number): Take => takeOfChip(chipPosition(stop));

export function stopAt(progress: number, count: number): number {
  const last = count - 1;
  if (last <= 0) return 0;
  const position = progress * (count - 0.1) - 0.15;
  const current = clamp(Math.floor(position), 0, last - 1);
  return current + smooth(ramp(position - current, 0.55, 1));
}

export const progressOfStop = (stop: number, count: number): number =>
  (stop + 0.25) / (count - 0.1);

export interface Leaving {
  readonly take: Take;
  readonly exit: number;
  readonly approach: number;
  readonly away: number;
}

export function leaveBoard(progress: number, count: number): Leaving {
  const from = chipPosition(Math.max(0, count - 1));
  const exit = from < LAST_CHIP / 2 ? 0 : LAST_CHIP;
  const detour = from === exit ? 0 : 0.4;
  const approach = detour ? ramp(progress, 0, detour) : 1;
  const away = ramp(progress, detour, 1);
  if (approach < 1) {
    const step = mix(from, exit, smooth(approach)) * LEG;
    return { take: { shot: 'board', step }, exit, approach, away };
  }
  const take: Take =
    exit === 0
      ? { shot: 'dive', step: mix(SHOT_STEPS.dive, ABOVE_BOARD.step, away) }
      : { shot: 'retreat', step: away * SHOT_STEPS.retreat };
  return { take, exit, approach, away };
}
