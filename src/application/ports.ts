import type { Job } from '@/domain/job';
import type { Message } from '@/domain/message';
import type { Profile } from '@/domain/profile';
import type { Project } from '@/domain/project';

export interface ProfileRepository {
  get(): Promise<Profile>;
}

/** De dónde salen los proyectos. Llegan en el orden en que se enseñan. */
export interface ProjectRepository {
  findAll(): Promise<readonly Project[]>;
}

/** De dónde salen los trabajos, en cualquier orden. */
export interface JobRepository {
  findAll(): Promise<readonly Job[]>;
}

/** A dónde va a parar un mensaje escrito desde la web. */
export interface Mailbox {
  deliver(message: Message): Promise<void>;
}
