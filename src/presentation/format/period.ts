import type { Period } from '@/domain/period';

export function formatPeriod({ start, end }: Period): string {
  if (end === undefined) return `Since ${start}`;
  return start === end ? String(start) : `${start}–${end}`;
}
