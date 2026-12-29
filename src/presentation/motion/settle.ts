import type { Take } from './camera';
import { mix, ramp, smooth } from './math';

export function settle({ shot, step }: Take, calm: number): Take {
  const frame = step * 2;
  const whole = Math.floor(frame);
  const moving = whole + smooth(ramp(frame - whole, 0.3, 0.7));
  return { shot, step: mix(moving, Math.round(frame), smooth(calm)) / 2 };
}
