import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();
const LAYER_RULES = ['no-restricted-imports', 'no-restricted-syntax'];

/** Errores de capas que daría este código si estuviera en ese archivo. */
async function layerErrors(filePath: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  if (!result) throw new Error(`ESLint no revisa ${filePath}`);
  const broken = result.messages.find(({ fatal }) => fatal);
  if (broken) throw new Error(broken.message);
  return result.messages
    .filter(({ ruleId }) => ruleId !== null && LAYER_RULES.includes(ruleId))
    .map(({ message }) => message);
}

const from = (path: string) => `import { x } from '${path}';\nexport const y = x;\n`;

describe('una capa no importa lo que no debe', () => {
  it.each([
    ['src/domain/x.ts', '@/application/ports'],
    ['src/domain/x.ts', '@/infrastructure/content/to-domain'],
    ['src/domain/x.ts', 'astro:content'],
    ['src/domain/x.ts', 'node:fs'],
    ['src/domain/x.ts', '../infrastructure/content/to-domain'],
    ['src/domain/x.ts', './../infrastructure/content/to-domain'],
    ['src/domain/x.ts', '@/domain/../infrastructure/content/to-domain'],
    ['src/application/x.ts', '@/infrastructure/content/to-domain'],
    ['src/application/x.ts', '@/presentation/format/list'],
    ['src/application/x.ts', 'astro/zod'],
    ['src/infrastructure/x.ts', '@/presentation/format/list'],
    ['src/infrastructure/x.ts', '@/composition/portfolio'],
    ['src/composition/x.ts', '@/presentation/format/list'],
    ['src/presentation/x.ts', '@/infrastructure/content/to-domain'],
    ['src/presentation/x.ts', '@/composition/portfolio'],
    ['src/presentation/x.ts', 'astro:content'],
    ['src/presentation/motion/x.ts', 'astro:assets'],
    ['src/presentation/motion/x.ts', '@/domain/project'],
    ['src/pages/x.ts', '@/infrastructure/content/to-domain'],
    ['src/pages/x.ts', '@/application/ports'],
    ['src/utils/x.ts', '@/domain/project'],
  ])('%s no puede usar %s', async (file, path) => {
    expect(await layerErrors(file, from(path))).toHaveLength(1);
  });

  it.each([
    ['import de tipos', `import type { X } from '@/infrastructure/x';\nexport type Y = X;\n`],
    ['reexportación', `export { x } from '@/infrastructure/x';\n`],
    ['import sin nombre', `import '@/infrastructure/x';\n`],
    ['import dinámico', `export const x = import('@/infrastructure/x');\n`],
    ['tipo importado en línea', `export type X = import('@/infrastructure/x').X;\n`],
    ['import.meta.glob', `export const x = import.meta.glob('../infrastructure/*.ts');\n`],
  ])('tampoco con %s', async (_, code) => {
    expect(await layerErrors('src/domain/x.ts', code)).toHaveLength(1);
  });

  it('revisa los datos de un componente .astro', async () => {
    const code = `---\nimport { x } from '@/infrastructure/x';\n---\n\n<p>{x}</p>\n`;
    expect(await layerErrors('src/presentation/components/X.astro', code)).toHaveLength(1);
  });

  it('revisa el <script> de un componente .astro', async () => {
    const code = `<p>x</p>\n\n<script>\n  import { x } from '@/infrastructure/x';\n  x();\n</script>\n`;
    expect(await layerErrors('src/presentation/components/X.astro', code)).toHaveLength(1);
  });
});

describe('una capa sí importa lo que le toca', () => {
  it.each([
    ['src/domain/x.ts', './project'],
    ['src/application/x.ts', '@/domain/project'],
    ['src/infrastructure/x.ts', '@/application/ports'],
    ['src/infrastructure/x.ts', 'astro:content'],
    ['src/composition/x.ts', '@/infrastructure/content/to-domain'],
    ['src/presentation/x.ts', '@/domain/project'],
    ['src/presentation/x.ts', 'astro:assets'],
    ['src/presentation/motion/x.ts', './camera'],
    ['src/pages/x.ts', '@/composition/portfolio'],
    ['src/pages/x.ts', '@/domain/project'],
  ])('%s puede usar %s', async (file, path) => {
    expect(await layerErrors(file, from(path))).toEqual([]);
  });
});
