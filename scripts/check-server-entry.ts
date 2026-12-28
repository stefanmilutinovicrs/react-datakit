import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const problems: string[] = [];

const schema = 'react-datakit/filterbar/schema';

// These entries must run in React Server Components: no "use client", no React and no shared
// chunk (the client build's chunks all start with "use client").
const serverEntries: { dir: string; imports: string[] }[] = [
  { dir: 'dist/filterbar/schema/', imports: [] },
  { dir: 'dist/filterbar/match/', imports: [schema] },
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

if (problems.length > 0) {
  console.error(`Server entry check failed:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(
  `Server entry check passed: ${serverFiles.map(({ file }) => file).join(', ')}; ${otherFiles.length} other files have no copy of the schema`,
);
