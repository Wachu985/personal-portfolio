import { describe, expect, it } from 'vitest';
import { createGetPortfolio } from '@/application/get-portfolio';
import { aJob, aProfile, aProject } from '../builders';

const repositories = {
  profile: { get: async () => aProfile() },
  projects: { findAll: async () => [aProject()] },
  jobs: { findAll: async () => [aJob()] },
};

describe('getPortfolio', () => {
  it('gathers the profile, the projects and the jobs', async () => {
    expect(await createGetPortfolio(repositories)()).toEqual({
      profile: aProfile(),
      projects: [aProject()],
      jobs: [aJob()],
    });
  });

  it('keeps the order of the projects', async () => {
    const projects = [aProject({ slug: 'b' }), aProject({ slug: 'a' })];
    const getPortfolio = createGetPortfolio({
      ...repositories,
      projects: { findAll: async () => projects },
    });

    expect((await getPortfolio()).projects).toEqual(projects);
  });

  it('puts the most recent job first', async () => {
    const jobs = [
      aJob({ id: 'older', period: { start: 2016 } }),
      aJob({ id: 'recent', period: { start: 2024 } }),
    ];
    const getPortfolio = createGetPortfolio({
      ...repositories,
      jobs: { findAll: async () => jobs },
    });

    expect((await getPortfolio()).jobs.map(({ id }) => id)).toEqual(['recent', 'older']);
  });

  it('does not hide a failure to read the content', async () => {
    const getPortfolio = createGetPortfolio({
      ...repositories,
      projects: { findAll: () => Promise.reject(new Error('broken file')) },
    });

    await expect(getPortfolio()).rejects.toThrow('broken file');
  });
});
