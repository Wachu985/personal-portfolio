export const homePath = import.meta.env.BASE_URL;

export const publicPath = (path: string): string => `${homePath}${path.replace(/^\//, '')}`;

export const sections = {
  projects: { id: 'projects', label: 'Projects' },
  experience: { id: 'experience', label: 'Experience' },
  contact: { id: 'contact', label: 'Contact' },
} as const;

export const sectionPath = ({ id }: { readonly id: string }): string => `${homePath}#${id}`;

export const projectPath = (slug: string): string => publicPath(`/projects/${slug}/`);

export const projectAnchor = (slug: string): string => `project-${slug}`;
