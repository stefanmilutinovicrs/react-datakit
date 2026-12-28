import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import jsdoc from 'eslint-plugin-jsdoc';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { exampleImports, libraryImports } from './eslint-rules/importBoundary.js';
import local from './eslint-rules/index.js';

export default defineConfig(
  globalIgnores(['dist', 'storybook-static', 'coverage', '.vitest', '**/.next', '**/next-env.d.ts', 'examples/*/dist']),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  reactHooks.configs.flat['recommended-latest'],
  {
    plugins: { jsdoc, local },
    rules: {
      'local/no-section-comments': 'error',
      'local/no-todo-without-issue': 'error',
      'jsdoc/no-restricted-syntax': [
        'error',
        {
          contexts: [
            {
              comment: 'JsdocBlock:has(JsdocTag[tag=example])',
              message: 'Use Storybook for examples instead of @example.',
            },
          ],
        },
      ],
    },
  },
  {
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  {
    files: ['src/**'],
    rules: { 'no-restricted-imports': ['error', libraryImports] },
  },
  {
    files: ['examples/*/src/**'],
    rules: { 'no-restricted-imports': ['error', exampleImports] },
  },
  {
    // An example's own tsconfig has no paths to the source and no node_modules in CI, so it is
    // linted with the root one, which includes it and resolves react-datakit to src/.
    files: ['examples/**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: false, project: './tsconfig.json' } },
  },
  {
    // MUI, antd, shadcn's packages and the Tailwind plugin are installed only in the examples, so
    // the root tsconfig can't resolve their types; `npm run check:examples` type-checks these files.
    files: ['examples/{mui,antd,shadcn-table}/**', 'examples/tailwind/vite.config.ts'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    files: ['**/*.test.{ts,tsx}'],
    rules: {
      // Test callbacks often return promises from act()/rerender on purpose.
      '@typescript-eslint/no-confusing-void-expression': 'off',
      '@typescript-eslint/no-empty-function': 'off',
    },
  },
  {
    // The fixture has its own dependencies and tsconfig; `next build` type-checks it.
    files: ['test/next-app/**'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: { ...globals.node } },
  },
);
