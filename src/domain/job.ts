import type { Period } from './period';
import type { TextBlock } from './text-block';

export interface Job {
  readonly id: string;
  readonly company: string;
  readonly role: string;
  readonly period: Period;
  readonly place: string;
  /** Lenguajes principales, del más usado al menos usado. */
  readonly languages: readonly string[];
  readonly achievements: readonly TextBlock[];
}

export function createJob(job: Job): Job {
  if (job.languages.length === 0) {
    throw new Error(`El trabajo en "${job.company}" necesita al menos un lenguaje.`);
  }
  if (job.achievements.length === 0) {
    throw new Error(`El trabajo en "${job.company}" necesita al menos un logro en "achievements".`);
  }
  return job;
}
