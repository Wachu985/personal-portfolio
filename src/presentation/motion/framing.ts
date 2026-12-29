import type { Take } from './camera';
import { poseAt } from './camera';
import type { Box, View } from './geometry';
import { centered, isPortrait } from './geometry';
import { boardAxis, chipCenter } from './laptop';
import { clamp, mix } from './math';

const RATIO = 1.6;

const laptop = (view: View, width: number): Box => centered(view, { width, height: width / RATIO });

export function laptopBox(view: View, fill: number): Box {
  const full = Math.max(view.width, view.height * RATIO);
  const whole = isPortrait(view)
    ? Math.min(view.width * 1.52, full)
    : Math.min(view.height * 1.9, full);
  return laptop(view, mix(whole, full, fill));
}

export function chipBox(view: View, take: Take, chip: number): Box {
  if (!isPortrait(view)) return laptopBox(view, 1);
  const width = view.width * 1.8;
  const box = { x: 0, y: 0, width, height: width / RATIO };
  const [center] = chipCenter(chip, poseAt(take), box);
  return { ...box, x: clamp(view.width / 2 - center, view.width - width, 0) };
}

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
