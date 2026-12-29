import { getEntry } from 'astro:content';
import type { ProfileRepository } from '@/application/ports';
import { createProfile } from '@/domain/profile';
import { toDomain } from './to-domain';

export const astroProfileRepository: ProfileRepository = {
  async get() {
    const entry = await getEntry('profile', 'profile');
    if (!entry) throw new Error('The file content/profile.yaml is missing.');
    return toDomain(entry, ({ data }) => createProfile(data));
  },
};
