import type { Job } from '@/domain/job';
import type { Message } from '@/domain/message';
import type { Profile } from '@/domain/profile';
import type { Project } from '@/domain/project';

export const aProject = (changes: Partial<Project> = {}): Project => ({
  slug: 'a-project',
  name: 'A project',
  tagline: 'One sentence.',
  summary: 'A summary.',
  technologies: ['TypeScript'],
  cover: {
    file: { src: '/cover.webp', width: 800, height: 600, format: 'webp' },
    alt: 'Cover',
    provisional: false,
  },
  sections: [{ title: 'What it solves', body: 'Something.' }],
  gallery: [],
  links: [],
  ...changes,
});

export const aJob = (changes: Partial<Job> = {}): Job => ({
  id: 'a-job',
  company: 'A company',
  role: 'Development',
  period: { start: 2020 },
  place: 'Remote',
  languages: ['TypeScript'],
  achievements: [{ title: 'An achievement', body: 'What I did.' }],
  ...changes,
});

export const aProfile = (changes: Partial<Profile> = {}): Profile => ({
  name: 'Ada',
  fullName: 'Ada Lovelace',
  role: 'Development',
  location: 'London',
  description: 'Ada, development.',
  introduction: ['Hello.'],
  projectsIntro: { title: 'Projects', paragraphs: ['Take a look.'] },
  skills: [{ title: 'Web', items: ['TypeScript'] }],
  education: [{ title: 'Mathematics', body: 'London.' }],
  contact: {
    title: 'Write to me',
    body: 'I will reply.',
    email: 'ada@example.com',
    whatsapp: '+44 20 7946 0958',
    networks: [],
  },
  resume: '/cv/ada.pdf',
  ...changes,
});

export const aMessage = (changes: Partial<Message> = {}): Message => ({
  name: 'Ada',
  email: 'ada@example.com',
  body: 'Hello, shall we talk?',
  ...changes,
});
