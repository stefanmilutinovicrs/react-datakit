import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('./src/', import.meta.url)).replaceAll('\\', '/');

// The examples import the package by name, the way an app does; the aliases point those imports
// at the source, so Storybook and the tests run them without a build. dedupe keeps an example
// with its own node_modules (after `npm install` there) from loading a second React.
export const packageResolve = {
  alias: [
    { find: /^react-datakit$/, replacement: `${src}index.ts` },
    { find: /^react-datakit\/styles\.css$/, replacement: `${src}styles/theme.css` },
    { find: /^react-datakit\/([a-z/]+)$/, replacement: `${src}$1/index.ts` },
  ],
  dedupe: ['react', 'react-dom'],
};
