import { createGetPortfolio } from '@/application/get-portfolio';
import { astroJobRepository } from '@/infrastructure/content/astro-job-repository';
import { astroProfileRepository } from '@/infrastructure/content/astro-profile-repository';
import { astroProjectRepository } from '@/infrastructure/content/astro-project-repository';

/** Único sitio que une cada puerto con su implementación. */
export const getPortfolio = createGetPortfolio({
  profile: astroProfileRepository,
  projects: astroProjectRepository,
  jobs: astroJobRepository,
});
