import { getCollection } from 'astro:content';
import type { ProjectRepository } from '@/application/ports';
import { createProject } from '@/domain/project';
import { sortByOrder } from './sort-by-order';
import { toDomain } from './to-domain';

export const astroProjectRepository: ProjectRepository = {
  async findAll() {
    const entries = sortByOrder(await getCollection('projects'));
    return entries.map((entry) =>
      toDomain(entry, ({ id, data }) =>
        createProject({
          slug: id,
          name: data.name,
          tagline: data.tagline,
          summary: data.summary,
          technologies: data.technologies,
          // Las imágenes se pasan tal cual: Astro reconoce el objeto original al optimizarlas, no una copia.
          cover: data.cover,
          sections: data.sections,
          gallery: data.gallery,
          code: data.code,
          links: data.links,
        }),
      ),
    );
  },
};
