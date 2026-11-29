import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('./src/', import.meta.url)).replaceAll('\\', '/');

// The demo imports the package by name, the way an app does; these point those imports at the
// source, so Storybook and the tests run it without a build.
export const packageAlias = [
  { find: /^react-datakit$/, replacement: `${src}index.ts` },
  { find: /^react-datakit\/styles\.css$/, replacement: `${src}styles/theme.css` },
  { find: /^react-datakit\/([a-z/]+)$/, replacement: `${src}$1/index.ts` },
];
