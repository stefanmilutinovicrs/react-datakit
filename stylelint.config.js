import whereOnly from './stylelint-rules/where-only.js';

/** @type {import('stylelint').Config} */
export default {
  plugins: [whereOnly],
  ignoreFiles: ['dist/**', 'storybook-static/**', 'coverage/**', '**/.next/**', 'examples/*/dist/**'],
  rules: {
    // Apps build our CSS with Lightning CSS (Vite, Next.js), which rewrites light-dark() into
    // variables resolved on :root, so a data-dk-theme on a subtree would be ignored.
    'function-disallowed-list': [
      ['light-dark'],
      { message: 'No light-dark(): see the note at the top of src/styles/theme.css.' },
    ],
  },
  overrides: [
    {
      files: ['src/styles/**/*.css'],
      rules: { 'local/where-only': [true, { layers: ['datakit'] }] },
    },
    {
      files: ['src/bridges/*.css'],
      rules: { 'local/where-only': [true, { layers: ['datakit-bridge'] }] },
    },
    {
      // Storybook's own pages are built by Storybook, not by an app.
      files: ['.storybook/**/*.css'],
      rules: { 'function-disallowed-list': null },
    },
  ],
};
