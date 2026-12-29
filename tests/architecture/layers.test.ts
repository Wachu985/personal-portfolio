import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();
const LAYER_RULES = ['no-restricted-imports', 'no-restricted-syntax'];

async function layerErrors(filePath: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  if (!result) throw new Error(`ESLint does not check ${filePath}`);
  const broken = result.messages.find(({ fatal }) => fatal);
  if (broken) throw new Error(broken.message);
  return result.messages
    .filter(({ ruleId }) => ruleId !== null && LAYER_RULES.includes(ruleId))
    .map(({ message }) => message);
}

const from = (path: string) => `import { x } from '${path}';\nexport const y = x;\n`;

describe('a layer does not import what it must not', () => {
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
    ['src/presentation/x.ts', 'sharp'],
    ['src/presentation/motion/x.ts', 'astro:assets'],
    ['src/presentation/motion/x.ts', '@/domain/project'],
    ['src/pages/x.ts', '@/infrastructure/content/to-domain'],
    ['src/pages/x.ts', '@/application/ports'],
    ['src/utils/x.ts', '@/domain/project'],
  ])('%s cannot use %s', async (file, path) => {
    expect(await layerErrors(file, from(path))).toHaveLength(1);
  });

  it.each([
    ['a type import', `import type { X } from '@/infrastructure/x';\nexport type Y = X;\n`],
    ['a re-export', `export { x } from '@/infrastructure/x';\n`],
    ['a side-effect import', `import '@/infrastructure/x';\n`],
    ['a dynamic import', `export const x = import('@/infrastructure/x');\n`],
    ['an inline type import', `export type X = import('@/infrastructure/x').X;\n`],
    ['import.meta.glob', `export const x = import.meta.glob('../infrastructure/*.ts');\n`],
  ])('not even with %s', async (_, code) => {
    expect(await layerErrors('src/domain/x.ts', code)).toHaveLength(1);
  });

  it('checks the frontmatter of an .astro component', async () => {
    const code = `---\nimport { x } from '@/infrastructure/x';\n---\n\n<p>{x}</p>\n`;
    expect(await layerErrors('src/presentation/components/X.astro', code)).toHaveLength(1);
  });

  it('checks the <script> of an .astro component', async () => {
    const code = `<p>x</p>\n\n<script>\n  import { x } from '@/infrastructure/x';\n  x();\n</script>\n`;
    expect(await layerErrors('src/presentation/components/X.astro', code)).toHaveLength(1);
  });
});

describe('a layer imports what it is allowed to', () => {
  it.each([
    ['src/domain/x.ts', './project'],
    ['src/application/x.ts', '@/domain/project'],
    ['src/infrastructure/x.ts', '@/application/ports'],
    ['src/infrastructure/x.ts', 'astro:content'],
    ['src/infrastructure/x.ts', 'sharp'],
    ['src/composition/x.ts', '@/infrastructure/content/to-domain'],
    ['src/presentation/x.ts', '@/domain/project'],
    ['src/presentation/x.ts', 'astro:assets'],
    ['src/presentation/motion/x.ts', './camera'],
    ['src/pages/x.ts', '@/composition/portfolio'],
    ['src/pages/x.ts', '@/domain/project'],
  ])('%s can use %s', async (file, path) => {
    expect(await layerErrors(file, from(path))).toEqual([]);
  });
});
