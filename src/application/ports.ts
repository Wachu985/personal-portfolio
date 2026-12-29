import type { Job } from '@/domain/job';
import type { Message } from '@/domain/message';
import type { Profile } from '@/domain/profile';
import type { Project } from '@/domain/project';

export interface ProfileRepository {
  get(): Promise<Profile>;
}

export interface ProjectRepository {
  findAll(): Promise<readonly Project[]>;
}

export interface JobRepository {
  findAll(): Promise<readonly Job[]>;
}

export interface Mailbox {
  deliver(message: Message): Promise<void>;
}
