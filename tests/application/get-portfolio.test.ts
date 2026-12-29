import { describe, expect, it } from 'vitest';
import { createGetPortfolio } from '@/application/get-portfolio';
import { aJob, aProfile, aProject } from '../builders';

const repositories = {
  profile: { get: async () => aProfile() },
  projects: { findAll: async () => [aProject()] },
  jobs: { findAll: async () => [aJob()] },
};

describe('getPortfolio', () => {
  it('reúne el perfil, los proyectos y los trabajos', async () => {
    expect(await createGetPortfolio(repositories)()).toEqual({
      profile: aProfile(),
      projects: [aProject()],
      jobs: [aJob()],
    });
  });

  it('respeta el orden de los proyectos', async () => {
    const projects = [aProject({ slug: 'b' }), aProject({ slug: 'a' })];
    const getPortfolio = createGetPortfolio({
      ...repositories,
      projects: { findAll: async () => projects },
    });

    expect((await getPortfolio()).projects).toEqual(projects);
  });

  it('pone primero el trabajo más reciente', async () => {
    const jobs = [
      aJob({ id: 'antiguo', period: { start: 2016 } }),
      aJob({ id: 'reciente', period: { start: 2024 } }),
    ];
    const getPortfolio = createGetPortfolio({
      ...repositories,
      jobs: { findAll: async () => jobs },
    });

    expect((await getPortfolio()).jobs.map(({ id }) => id)).toEqual(['reciente', 'antiguo']);
  });

  it('no esconde un fallo al leer el contenido', async () => {
    const getPortfolio = createGetPortfolio({
      ...repositories,
      projects: { findAll: () => Promise.reject(new Error('archivo roto')) },
    });

    await expect(getPortfolio()).rejects.toThrow('archivo roto');
  });
});
