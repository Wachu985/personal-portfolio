import { describe, expect, it } from 'vitest';
import { createProject } from '@/domain/project';
import { aProject } from '../builders';

describe('createProject', () => {
  it('accepts a complete project', () => {
    expect(createProject(aProject())).toEqual(aProject());
  });

  it.each(['Video Downloader', 'café', 'a--b', '-a', ''])('rejects the slug "%s"', (slug) => {
    expect(() => createProject(aProject({ slug }))).toThrow('is not a valid slug');
  });

  it('requires at least one technology', () => {
    expect(() => createProject(aProject({ technologies: [] }))).toThrow('at least one technology');
  });

  it('requires at least one section', () => {
    expect(() => createProject(aProject({ sections: [] }))).toThrow(
      'at least one entry in "sections"',
    );
  });

  it('checks its links', () => {
    const links = [{ label: 'Code', url: 'github.com/ada' }];
    expect(() => createProject(aProject({ links }))).toThrow(
      '"Code" needs a full https:// address',
    );
  });
});
