import { describe, expect, it } from 'vitest';
import { createProject } from '@/domain/project';
import { aProject } from '../builders';

describe('createProject', () => {
  it('acepta un proyecto completo', () => {
    expect(createProject(aProject())).toEqual(aProject());
  });

  it.each(['Video Downloader', 'vídeo', 'a--b', '-a', ''])('rechaza la dirección "%s"', (slug) => {
    expect(() => createProject(aProject({ slug }))).toThrow('no sirve como dirección');
  });

  it('pide al menos una tecnología', () => {
    expect(() => createProject(aProject({ technologies: [] }))).toThrow('al menos una tecnología');
  });

  it('pide al menos un apartado', () => {
    expect(() => createProject(aProject({ sections: [] }))).toThrow('al menos un apartado');
  });

  it('revisa sus enlaces', () => {
    const links = [{ label: 'Código', url: 'github.com/ada' }];
    expect(() => createProject(aProject({ links }))).toThrow('"Código" necesita una dirección');
  });
});
