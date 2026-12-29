import type { Job } from '@/domain/job';
import type { Message } from '@/domain/message';
import type { Profile } from '@/domain/profile';
import type { Project } from '@/domain/project';

export const aProject = (changes: Partial<Project> = {}): Project => ({
  slug: 'un-proyecto',
  name: 'Un proyecto',
  tagline: 'Una frase.',
  summary: 'Un resumen.',
  technologies: ['TypeScript'],
  cover: {
    file: { src: '/portada.webp', width: 800, height: 600, format: 'webp' },
    alt: 'Portada',
    provisional: false,
  },
  sections: [{ title: 'Qué resuelve', body: 'Algo.' }],
  gallery: [],
  links: [],
  ...changes,
});

export const aJob = (changes: Partial<Job> = {}): Job => ({
  id: 'un-trabajo',
  company: 'Una empresa',
  role: 'Desarrollo',
  period: { start: 2020 },
  place: 'En remoto',
  languages: ['TypeScript'],
  achievements: [{ title: 'Un logro', body: 'Lo que hice.' }],
  ...changes,
});

export const aProfile = (changes: Partial<Profile> = {}): Profile => ({
  name: 'Ada',
  fullName: 'Ada Lovelace',
  role: 'Desarrollo',
  location: 'Londres',
  description: 'Ada, desarrollo.',
  introduction: ['Hola.'],
  projectsIntro: { title: 'Proyectos', paragraphs: ['Míralos.'] },
  skills: [{ title: 'Web', items: ['TypeScript'] }],
  education: [{ title: 'Matemáticas', body: 'Londres.' }],
  contact: {
    title: 'Escríbeme',
    body: 'Te respondo.',
    email: 'ada@ejemplo.com',
    whatsapp: '+44 20 7946 0958',
    networks: [],
  },
  resume: '/cv/ada.pdf',
  ...changes,
});

export const aMessage = (changes: Partial<Message> = {}): Message => ({
  name: 'Ada',
  email: 'ada@ejemplo.com',
  body: 'Hola, ¿hablamos?',
  ...changes,
});
