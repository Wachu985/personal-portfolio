import type { Link } from './link';
import { createLink } from './link';
import type { CaptionedPicture, Cover } from './picture';
import type { TextBlock } from './text-block';

export interface CodeSample {
  readonly language: string;
  readonly source: string;
}

export interface Project {
  /** Identifica al proyecto en su dirección web. */
  readonly slug: string;
  readonly name: string;
  /** Una frase que dice qué hace. */
  readonly tagline: string;
  readonly summary: string;
  readonly technologies: readonly string[];
  readonly cover: Cover;
  /** Lo que se cuenta en su página, por apartados. */
  readonly sections: readonly TextBlock[];
  readonly gallery: readonly CaptionedPicture[];
  readonly code?: CodeSample | undefined;
  readonly links: readonly Link[];
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function createProject(project: Project): Project {
  if (!SLUG.test(project.slug)) {
    throw new Error(
      `"${project.slug}" no sirve como dirección: usa minúsculas, números y guiones.`,
    );
  }
  if (project.technologies.length === 0) {
    throw new Error(`"${project.name}" necesita al menos una tecnología.`);
  }
  if (project.sections.length === 0) {
    throw new Error(`"${project.name}" necesita al menos un apartado en "sections".`);
  }
  return { ...project, links: project.links.map(createLink) };
}
