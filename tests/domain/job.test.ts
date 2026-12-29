import { describe, expect, it } from 'vitest';
import { createJob } from '@/domain/job';
import { aJob } from '../builders';

describe('createJob', () => {
  it('accepts a complete job', () => {
    expect(createJob(aJob())).toEqual(aJob());
  });

  it('requires at least one language', () => {
    expect(() => createJob(aJob({ languages: [] }))).toThrow('at least one language');
  });

  it('requires at least one achievement', () => {
    expect(() => createJob(aJob({ achievements: [] }))).toThrow(
      'at least one entry in "achievements"',
    );
  });
});
