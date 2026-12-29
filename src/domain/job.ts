import type { Period } from './period';
import type { TextBlock } from './text-block';

export interface Job {
  readonly id: string;
  readonly company: string;
  readonly role: string;
  readonly period: Period;
  readonly place: string;
  readonly languages: readonly string[];
  readonly achievements: readonly TextBlock[];
}

export function createJob(job: Job): Job {
  if (job.languages.length === 0) {
    throw new Error(`The job at "${job.company}" needs at least one language.`);
  }
  if (job.achievements.length === 0) {
    throw new Error(`The job at "${job.company}" needs at least one entry in "achievements".`);
  }
  return job;
}
