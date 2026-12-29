import { existsSync } from 'node:fs';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** Forma de los archivos de `content/`. Si a uno le falta un dato, la web no se genera. */
const text = z.string().trim().min(1);
const textBlock = z.strictObject({ title: text, body: text });
const link = z.strictObject({ label: text, url: text });
const publicFile = text.refine((path) => existsSync(`public${path}`), 'No está en public/.');

const projects = defineCollection({
  // Una carpeta por proyecto. Su nombre es la dirección del proyecto en la web.
  loader: glob({
    base: './content/projects',
    pattern: '*/project.yaml',
    generateId: ({ entry }) => entry.replace('/project.yaml', ''),
  }),
  schema: ({ image }) =>
    z.strictObject({
      order: z.number().int(),
      name: text,
      tagline: text,
      summary: text,
      technologies: z.array(text),
      cover: z.strictObject({ file: image(), alt: text, provisional: z.boolean().default(false) }),
      sections: z.array(textBlock),
      gallery: z.array(z.strictObject({ file: image(), alt: text, caption: text })).default([]),
      code: z.strictObject({ language: text, source: text }).optional(),
      links: z.array(link).default([]),
    }),
});

const jobs = defineCollection({
  loader: glob({
    base: './content/jobs',
    pattern: '*.yaml',
    generateId: ({ entry }) => entry.replace('.yaml', ''),
  }),
  schema: z.strictObject({
    company: text,
    role: text,
    start: z.number().int(),
    end: z.number().int().optional(),
    place: text,
    languages: z.array(text),
    achievements: z.array(textBlock),
  }),
});

const profile = defineCollection({
  loader: glob({ base: './content', pattern: 'profile.yaml' }),
  schema: z.strictObject({
    name: text,
    fullName: text,
    role: text,
    location: text,
    description: text,
    introduction: z.array(text),
    projectsIntro: z.strictObject({ title: text, paragraphs: z.array(text) }),
    skills: z.array(z.strictObject({ title: text, items: z.array(text) })),
    education: z.array(textBlock),
    contact: z.strictObject({
      title: text,
      body: text,
      email: text,
      whatsapp: text,
      networks: z.array(link),
    }),
    resume: publicFile,
  }),
});

export const collections = { projects, jobs, profile };
