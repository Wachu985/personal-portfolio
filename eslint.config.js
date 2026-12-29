import eslint from '@eslint/js';
import astro from 'eslint-plugin-astro';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import { layers } from './eslint/layers.js';

export default defineConfig(
  { ignores: ['dist/', '.astro/', 'designs/', 'docs/'] },
  eslint.configs.recommended,
  tseslint.configs.strict,
  astro.configs.recommended,
  layers,
);
