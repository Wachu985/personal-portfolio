import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { describe, expect, it } from 'vitest';

const files = (folder: string) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));

const contentFiles = files('content').filter((path) => path.endsWith('.yaml'));
const sources = files('src')
  .filter((path) => /\.(astro|css|ts)$/.test(path))
  .map((path) => ({ path, code: readFileSync(path, 'utf8') }));

function namesIn(path: string): string[] {
  const id = path.endsWith('project.yaml') ? basename(join(path, '..')) : basename(path, '.yaml');
  const visible = /^(?:name|company): (.+)$/m.exec(readFileSync(path, 'utf8'))?.[1];
  if (!visible) throw new Error(`${path} has no name`);
  return id === 'profile' ? [visible] : [id, visible];
}

describe('the code knows nothing about the content', () => {
  it('finds files to check', () => {
    expect(contentFiles.length).toBeGreaterThan(0);
    expect(sources.length).toBeGreaterThan(0);
  });

  it.each(contentFiles.flatMap(namesIn))('no file in src mentions "%s"', (name) => {
    expect(sources.filter(({ code }) => code.includes(name)).map(({ path }) => path)).toEqual([]);
  });
});
