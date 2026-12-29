/**
 * Qué puede importar cada capa: otras capas y paquetes de fuera.
 * Lo que no está en la lista falla, y una carpeta que no está aquí no puede importar nada.
 */
const LAYERS = [
  { name: 'domain', layers: [], packages: [] },
  { name: 'application', layers: ['domain'], packages: [] },
  {
    name: 'infrastructure',
    layers: ['domain', 'application'],
    packages: ['astro:content', 'astro/loaders', 'astro/zod', 'node:fs'],
  },
  { name: 'composition', layers: ['domain', 'application', 'infrastructure'], packages: [] },
  { name: 'presentation', layers: ['domain', 'application'], packages: ['astro:assets'] },
  // El fondo y las animaciones funcionan sin Astro (decisión 0001, regla 2)
  { name: 'presentation/motion', layers: [], packages: [] },
  { name: 'pages', layers: ['domain', 'composition', 'presentation'], packages: [] },
];

const HIDDEN_IMPORTS = [
  { selector: 'ImportExpression', message: 'Usa un import normal: así se revisa la capa.' },
  { selector: 'TSImportType', message: 'Usa "import type": así se revisa la capa.' },
  {
    selector: 'CallExpression[callee.object.type="MetaProperty"][callee.property.name="glob"]',
    message: 'import.meta.glob se salta la revisión de capas.',
  },
];

const escape = (value) => value.replace(/[/.]/g, (character) => `\\${character}`);

function onlyAllows({ name, layers, packages }) {
  const folders = [name, ...layers].map((layer) => escape(`@/${layer}/`));
  const local = ['\\.\\/', ...folders].join('|');
  const external = packages.map(escape).join('|') || '(?!)';
  return [
    'error',
    {
      patterns: [
        {
          regex: `^(?!(?:${local})(?!.*\\.\\.)|(?:${external})$)`,
          message: `La capa "${name}" solo importa de: ${[...layers, ...packages].join(', ') || 'ella misma'}.`,
        },
      ],
    },
  ];
}

const rules = (layer) => ({
  'no-restricted-imports': onlyAllows(layer),
  'no-restricted-syntax': ['error', ...HIDDEN_IMPORTS],
});

export const layers = [
  {
    name: 'capas/carpeta-desconocida',
    files: ['src/**'],
    rules: rules({ name: 'desconocida', layers: [], packages: [] }),
  },
  {
    name: 'capas/content.config',
    files: ['src/content.config.ts'],
    rules: rules({ name: 'content.config', layers: ['infrastructure'], packages: [] }),
  },
  ...LAYERS.map((layer) => ({
    name: `capas/${layer.name}`,
    files: [`src/${layer.name}/**`],
    rules: rules(layer),
  })),
];
