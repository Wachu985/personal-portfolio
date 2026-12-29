import type { Job } from '@/domain/job';
import { compareByMostRecent } from '@/domain/period';
import type { Profile } from '@/domain/profile';
import type { Project } from '@/domain/project';
import type { JobRepository, ProfileRepository, ProjectRepository } from './ports';

export interface Portfolio {
  readonly profile: Profile;
  readonly projects: readonly Project[];
  /** Del más reciente al más antiguo. */
  readonly jobs: readonly Job[];
}

export type GetPortfolio = () => Promise<Portfolio>;

interface Dependencies {
  readonly profile: ProfileRepository;
  readonly projects: ProjectRepository;
  readonly jobs: JobRepository;
}

/** Caso de uso: todo lo que enseña la web. */
export function createGetPortfolio(repositories: Dependencies): GetPortfolio {
  return async () => {
    const [profile, projects, jobs] = await Promise.all([
      repositories.profile.get(),
      repositories.projects.findAll(),
      repositories.jobs.findAll(),
    ]);
    return {
      profile,
      projects,
      jobs: jobs.toSorted((a, b) => compareByMostRecent(a.period, b.period)),
    };
  };
}
