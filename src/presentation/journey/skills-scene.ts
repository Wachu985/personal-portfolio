import { find, findAll } from '@/presentation/dom';
import { chipOfStop, leaveBoard, takeOfChip } from '@/presentation/motion/board-tour';
import { ABOVE_BOARD } from '@/presentation/motion/camera';
import { alignedBox, chipBox, laptopBox } from '@/presentation/motion/framing';
import type { Box, View } from '@/presentation/motion/geometry';
import { mixBox } from '@/presentation/motion/geometry';
import { clamp, ramp, smooth } from '@/presentation/motion/math';
import type { Reading } from '@/presentation/motion/pages';
import { readingAt, restsOfPage } from '@/presentation/motion/pages';
import type { Rest } from '@/presentation/motion/rests';
import { settle } from '@/presentation/motion/settle';
import type { Stage } from '@/presentation/motion/stage';
import type { Moment, Scene } from '@/presentation/motion/timeline';
import type { Bar } from './bar';

const RETREAT_SCREENS = 1.2;
const TEXT_AT = 1.1;
const STOP_SCREENS = 1.5;
const VEIL = 0.8;
const PAGE_SHARE = 0.8;

export class SkillsScene implements Scene {
  readonly section: HTMLElement;
  readonly #stage: Stage;
  readonly #bar: Bar;
  readonly #jobCount: number;
  readonly #sheet: HTMLElement;
  readonly #groups: readonly HTMLElement[];
  #excess: readonly number[] = [0];

  constructor(section: HTMLElement, stage: Stage, bar: Bar, jobCount: number) {
    this.section = section;
    this.#stage = stage;
    this.#bar = bar;
    this.#jobCount = jobCount;
    this.#sheet = find(section, '[data-groups]');
    this.#groups = findAll(section, '[data-group]');
  }

  resize(): void {
    const free = this.#sheet.clientHeight;
    const over = (height: number): number => Math.max(0, height - free);
    this.#sheet.removeAttribute('data-split');
    const together = over(this.#heightTogether());
    const split = together > 0 && this.#groups.length > 1;
    this.#sheet.toggleAttribute('data-split', split);
    this.#excess = split ? this.#groups.map((group) => over(group.offsetHeight)) : [together];
    this.section.style.setProperty('--stops', String(this.#excess.length));
  }

  #heightTogether(): number {
    const first = this.#groups[0];
    const last = this.#groups.at(-1);
    return first && last ? last.offsetTop + last.offsetHeight - first.offsetTop : 0;
  }

  paint({ screens, total, view, calm }: Moment): void {
    const left = total - screens;
    const retreat = clamp(screens / RETREAT_SCREENS);
    const { take, exit, approach, away } = leaveBoard(clamp(retreat * 1.4), this.#jobCount);
    const shown = settle(take, calm);

    const start = this.#startBox(view, exit, approach);
    const far = mixBox(start, laptopBox(view, 0), smooth(away));
    const next = alignedBox(shown, ABOVE_BOARD, laptopBox(view, 0));
    const box = away < 1 ? far : mixBox(far, next, smooth(1 - ramp(left, 0.05, 0.9)));

    this.#stage.show(shown, box, VEIL * ramp(retreat, 0.72, 1) * ramp(left, 0.05, 0.9));
    this.#read(readingAt((screens - TEXT_AT) / STOP_SCREENS, this.#excess.length));
  }

  rests(): readonly Rest[] {
    const height = this.#sheet.clientHeight * PAGE_SHARE;
    return this.#excess
      .flatMap((excess, page) => restsOfPage(page, excess / height))
      .map(({ from, to }) => ({
        from: TEXT_AT + from * STOP_SCREENS,
        to: TEXT_AT + to * STOP_SCREENS,
      }));
  }

  #startBox(view: View, exit: number, approach: number): Box {
    const there = chipBox(view, takeOfChip(exit), exit);
    if (approach === 1) return there;
    const last = chipOfStop(Math.max(0, this.#jobCount - 1));
    return mixBox(chipBox(view, takeOfChip(last), last), there, smooth(approach));
  }

  #read({ page, isOpen, progress }: Reading): void {
    const isSplit = this.#excess.length > 1;
    this.#groups.forEach((group, index) => {
      const own = isSplit ? index : 0;
      const place = own > page ? 'next' : own === page && isOpen ? 'here' : 'past';
      if (group.dataset['place'] !== place) group.dataset['place'] = place;
    });
    const excess = this.#excess[page] ?? 0;
    this.#sheet.style.transform = excess ? `translateY(${excess * (0.5 - progress)}px)` : '';
    this.#bar.set(excess && isOpen ? 'solid' : 'clear');
  }

  leave(): void {
    for (const group of this.#groups) {
      if (group.dataset['place'] === 'here') group.dataset['place'] = 'past';
    }
    this.#bar.set('clear');
  }

  release(): void {
    this.section.style.removeProperty('--stops');
    this.#sheet.removeAttribute('style');
    this.#sheet.removeAttribute('data-split');
    for (const group of this.#groups) delete group.dataset['place'];
  }
}
