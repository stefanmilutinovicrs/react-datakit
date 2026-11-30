import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Builds every app in examples/ against the packed local package, the way CI checks it.
// StackBlitz installs an example from its own package.json and lockfile, so those must keep
// react-datakit as a registry range: the tarball goes in with --no-save and git checks it left
// both untouched.
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run this through npm: `npm run check:examples` in the repo root.');

const runNpm = (args: string[], cwd: string) => {
  execFileSync(process.execPath, [npm, ...args], { cwd, stdio: 'inherit' });
};

const examples = readdirSync('examples', { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => join('examples', entry.name));

for (const example of examples) {
  const manifest = JSON.parse(readFileSync(join(example, 'package.json'), 'utf8')) as {
    dependencies?: Record<string, string>;
  };
  const range = manifest.dependencies?.['react-datakit'] ?? '';
  // A semver range has a digit and no protocol, path or URL (file:, link:, ../, https://, user/repo).
  if (!/\d/.test(range) || /[:/\\]/.test(range) || range.endsWith('.tgz')) {
    throw new Error(`${example}/package.json: react-datakit must be a semver range from npm, not "${range}".`);
  }
  const lock = JSON.parse(readFileSync(join(example, 'package-lock.json'), 'utf8')) as {
    packages: Record<string, { resolved?: string } | undefined>;
  };
  const resolved = lock.packages['node_modules/react-datakit']?.resolved ?? '';
  if (!resolved.startsWith('https://registry.npmjs.org/react-datakit/-/')) {
    throw new Error(
      `${example}/package-lock.json: react-datakit must resolve from the npm registry, not "${resolved}".`,
    );
  }

  if (readFileSync(join(example, '.nvmrc'), 'utf8') !== readFileSync('.nvmrc', 'utf8')) {
    throw new Error(`${example}/.nvmrc must match the root .nvmrc.`);
  }

  // npm ci replaces node_modules, so it runs before the tarball goes in.
  runNpm(['ci', '--no-audit', '--no-fund'], example);
  execFileSync(process.execPath, ['scripts/installPackage.ts', example], { stdio: 'inherit' });
  runNpm(['run', 'build'], example);
  const manifests = [join(example, 'package.json'), join(example, 'package-lock.json')];
  execFileSync('git', ['diff', '--exit-code', '--', ...manifests], { stdio: 'inherit' });
}
