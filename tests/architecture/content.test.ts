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

/** Cómo se llama lo que cuenta un archivo: su dirección y su nombre visible. */
function namesIn(path: string): string[] {
  const id = path.endsWith('project.yaml') ? basename(join(path, '..')) : basename(path, '.yaml');
  const visible = /^(?:name|company): (.+)$/m.exec(readFileSync(path, 'utf8'))?.[1];
  if (!visible) throw new Error(`${path} no tiene nombre`);
  return id === 'profile' ? [visible] : [id, visible];
}

// Añadir, cambiar o quitar un proyecto o un trabajo solo toca content/
describe('el código no conoce el contenido', () => {
  it('encuentra archivos que revisar', () => {
    expect(contentFiles.length).toBeGreaterThan(0);
    expect(sources.length).toBeGreaterThan(0);
  });

  it.each(contentFiles.flatMap(namesIn))('ningún archivo de src nombra "%s"', (name) => {
    expect(sources.filter(({ code }) => code.includes(name)).map(({ path }) => path)).toEqual([]);
  });
});
