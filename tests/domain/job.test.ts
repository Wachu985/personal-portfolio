import { describe, expect, it } from 'vitest';
import { createJob } from '@/domain/job';
import { aJob } from '../builders';

describe('createJob', () => {
  it('acepta un trabajo completo', () => {
    expect(createJob(aJob())).toEqual(aJob());
  });

  it('pide al menos un lenguaje', () => {
    expect(() => createJob(aJob({ languages: [] }))).toThrow('al menos un lenguaje');
  });

  it('pide al menos un logro', () => {
    expect(() => createJob(aJob({ achievements: [] }))).toThrow('al menos un logro');
  });
});
