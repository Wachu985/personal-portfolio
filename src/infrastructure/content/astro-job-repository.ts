import { getCollection } from 'astro:content';
import type { JobRepository } from '@/application/ports';
import { createJob } from '@/domain/job';
import { createPeriod } from '@/domain/period';
import { toDomain } from './to-domain';

export const astroJobRepository: JobRepository = {
  async findAll() {
    const entries = await getCollection('jobs');
    return entries.map((entry) =>
      toDomain(entry, ({ id, data }) =>
        createJob({
          id,
          company: data.company,
          role: data.role,
          period: createPeriod(data.start, data.end),
          place: data.place,
          languages: data.languages,
          achievements: data.achievements,
        }),
      ),
    );
  },
};
