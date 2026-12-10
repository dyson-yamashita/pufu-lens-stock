import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import importBoundaries from './scripts/lint/import-boundaries.js';

export default tseslint.config(
  { ignores: ['dist/**', '.wrangler/**', '**/node_modules/**', '**/.e2e/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: [
      'src/**/*.{js,jsx,ts,tsx}',
      'server/**/*.{js,jsx,ts,tsx}',
      'shared/**/*.{js,jsx,ts,tsx}',
    ],
    plugins: { pufu: { rules: { 'import-boundaries': importBoundaries } } },
    rules: { 'pufu/import-boundaries': 'error' },
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }] },
  },
  {
    files: ['src/**/*.{js,jsx,ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-i18next',
              importNames: ['initReactI18next'],
              message: 'Pufu Editor owns the global React i18next instance. Use the app instance.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['scripts/*.mjs'],
    languageOptions: { globals: { console: 'readonly', process: 'readonly', fetch: 'readonly' } },
  },
);
