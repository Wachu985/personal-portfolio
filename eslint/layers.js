const LAYERS = [
  { name: 'domain', layers: [], packages: [] },
  { name: 'application', layers: ['domain'], packages: [] },
  {
    name: 'infrastructure',
    layers: ['domain', 'application'],
    packages: [
      'astro',
      'astro:content',
      'astro/assets/services/sharp',
      'astro/loaders',
      'astro/zod',
      'node:fs',
      'sharp',
    ],
  },
  { name: 'composition', layers: ['domain', 'application', 'infrastructure'], packages: [] },
  { name: 'presentation', layers: ['domain', 'application'], packages: ['astro:assets'] },
  { name: 'presentation/motion', layers: [], packages: [] },
  { name: 'pages', layers: ['domain', 'composition', 'presentation'], packages: [] },
];

const HIDDEN_IMPORTS = [
  { selector: 'ImportExpression', message: 'Use a regular import so the layer can be checked.' },
  { selector: 'TSImportType', message: 'Use "import type" so the layer can be checked.' },
  {
    selector: 'CallExpression[callee.object.type="MetaProperty"][callee.property.name="glob"]',
    message: 'import.meta.glob bypasses the layer check.',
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
          message: `The "${name}" layer may only import from: ${[...layers, ...packages].join(', ') || 'itself'}.`,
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
    name: 'layers/unknown-folder',
    files: ['src/**'],
    rules: rules({ name: 'unknown', layers: [], packages: [] }),
  },
  {
    name: 'layers/content.config',
    files: ['src/content.config.ts'],
    rules: rules({ name: 'content.config', layers: ['infrastructure'], packages: [] }),
  },
  ...LAYERS.map((layer) => ({
    name: `layers/${layer.name}`,
    files: [`src/${layer.name}/**`],
    rules: rules(layer),
  })),
];
