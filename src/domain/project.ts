import type { Link } from './link';
import { createLink } from './link';
import type { CaptionedPicture, Cover } from './picture';
import type { TextBlock } from './text-block';

export interface CodeSample {
  readonly language: string;
  readonly source: string;
}

export interface Project {
  readonly slug: string;
  readonly name: string;
  readonly tagline: string;
  readonly summary: string;
  readonly technologies: readonly string[];
  readonly cover: Cover;
  readonly sections: readonly TextBlock[];
  readonly gallery: readonly CaptionedPicture[];
  readonly code?: CodeSample | undefined;
  readonly links: readonly Link[];
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function createProject(project: Project): Project {
  if (!SLUG.test(project.slug)) {
    throw new Error(
      `"${project.slug}" is not a valid slug: use lowercase letters, numbers and hyphens.`,
    );
  }
  if (project.technologies.length === 0) {
    throw new Error(`"${project.name}" needs at least one technology.`);
  }
  if (project.sections.length === 0) {
    throw new Error(`"${project.name}" needs at least one entry in "sections".`);
  }
  return { ...project, links: project.links.map(createLink) };
}
