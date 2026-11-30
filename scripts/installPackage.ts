import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// Installs what `npm publish` would ship into the app at the given folder, not the source: its
// tests must catch a broken "exports" map, a missing "use client" banner or a styles.css left
// out of the tarball. --no-save keeps the tarball out of the app's package.json and lockfile,
// whose integrity hash would change with every build (and which StackBlitz installs from).
const target = process.argv[2];
if (!target) throw new Error('Usage: node scripts/installPackage.ts <app folder>');
const app = resolve(target);
const root = resolve(import.meta.dirname, '..');

// npm sets npm_execpath to its own CLI script; running that with node avoids spawning
// npm.cmd through a shell on Windows.
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run this through an npm script, e.g. `npm run test:next` in the repo root.');

const run = (args: string[], cwd: string) =>
  execFileSync(process.execPath, [npm, ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

console.log(run(['run', 'build'], root));
const destination = mkdtempSync(join(tmpdir(), 'react-datakit-'));
const [packed] = JSON.parse(run(['pack', '--json', '--pack-destination', destination], root)) as { filename: string }[];
if (!packed) throw new Error('npm pack did not report a tarball.');
const tarball = join(destination, packed.filename);
run(['install', '--no-save', '--no-audit', '--no-fund', tarball], app);

// When the app already has react-datakit from the registry (the examples), a version that
// satisfies its range could quietly stay installed; only the resolved path proves the tarball won.
const installed = JSON.parse(readFileSync(join(app, 'node_modules/.package-lock.json'), 'utf8')) as {
  packages: Record<string, { resolved?: string } | undefined>;
};
const resolved = installed.packages['node_modules/react-datakit']?.resolved ?? '';
if (!resolved.startsWith('file:') || resolve(app, resolved.slice('file:'.length)) !== tarball) {
  throw new Error(`react-datakit in ${app} resolves to "${resolved}", not the packed ${tarball}.`);
}
console.log(`Installed ${packed.filename} into ${app}`);
