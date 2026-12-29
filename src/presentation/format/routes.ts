export const homePath = '/';

/** Partes de la portada a las que se puede enlazar. */
export const sections = {
  projects: { id: 'projects', label: 'Projects' },
  experience: { id: 'experience', label: 'Experience' },
  contact: { id: 'contact', label: 'Contact' },
} as const;

export const sectionPath = ({ id }: { readonly id: string }): string => `${homePath}#${id}`;

export const projectPath = (slug: string): string => `/projects/${slug}/`;

/** Sitio de un proyecto en la portada, para volver justo a él. */
export const projectAnchor = (slug: string): string => `project-${slug}`;
