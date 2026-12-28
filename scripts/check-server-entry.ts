import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const problems: string[] = [];

const schema = 'react-datakit/filterbar/schema';

// These entries must run in React Server Components: no "use client", no React and no shared
// chunk (the client build's chunks all start with "use client").
const serverEntries: { dir: string; imports: string[] }[] = [
  { dir: 'dist/filterbar/schema/', imports: [] },
  { dir: 'dist/filterbar/match/', imports: [schema] },
  { dir: 'dist/filterbar/tanstack/', imports: ['react-datakit/filterbar/match'] },
];
const serverFiles = serverEntries.flatMap(({ dir, imports }) =>
  ['index.js', 'index.cjs'].map((name) => ({ file: dir + name, allowed: imports })),
);
for (const { file, allowed } of serverFiles) {
  const code = readFileSync(file, 'utf8');
  if (code.includes('use client')) problems.push(`${file} contains "use client"`);
  const imports = [...code.matchAll(/(?:from\s*|import\s*\(?|require\()\s*["']([^"']+)["']/g)].map((match) => match[1]);
  if (imports.join() !== allowed.join())
    problems.push(`${file} imports ${imports.join(', ') || 'nothing'}, not ${allowed.join(', ') || 'nothing'}`);
}

// The other entries import the schema as `react-datakit/filterbar/schema` instead of bundling a
// second copy; a dev message that only the schema has gives a copy away.
const schemaOnly = 'may only use letters, digits';
const otherFiles = readdirSync('dist', { recursive: true, encoding: 'utf8' })
  .map((file) => join('dist', file).split('\\').join('/'))
  .filter((file) => /\.c?js$/.test(file) && !file.startsWith('dist/filterbar/schema/'));
for (const file of otherFiles)
  if (readFileSync(file, 'utf8').includes(schemaOnly)) problems.push(`${file} bundles a copy of the filter schema`);
for (const file of ['dist/filterbar/index.js', 'dist/filterbar/index.cjs'])
  if (!readFileSync(file, 'utf8').includes(schema)) problems.push(`${file} does not import ${schema}`);

// The adapter only describes the parts of TanStack Table it needs; types imported from it would break every
// app that doesn't have it installed.
const typeFiles = readdirSync('dist', { recursive: true, encoding: 'utf8' }).filter((file) => /\.d\.c?ts$/.test(file));
for (const file of typeFiles)
  if (/tanstack/i.test(readFileSync(join('dist', file), 'utf8'))) problems.push(`dist/${file} mentions TanStack`);

if (problems.length > 0) {
  console.error(`Server entry check failed:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(
  `Server entry check passed: ${serverFiles.map(({ file }) => file).join(', ')}; ${otherFiles.length} other files have no copy of the schema`,
);
