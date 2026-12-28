# Contributing

Everyone taking part in this project follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Questions

If you have questions about usage, help or support, please use [GitHub Discussions](https://github.com/stefanmilutinovicrs/react-datakit/discussions). Issues that are questions will be closed and redirected there.

## Reporting issues

If you have found what you think is a bug, first search the [open and closed issues](https://github.com/stefanmilutinovicrs/react-datakit/issues?q=is%3Aissue) to make sure it has not already been reported. If you cannot find an existing report, use the [bug report template](https://github.com/stefanmilutinovicrs/react-datakit/issues/new?template=bug_report.yml).

## Suggesting new features

Open a [feature request](https://github.com/stefanmilutinovicrs/react-datakit/issues/new?template=feature_request.yml) first, so we can agree on the use case before any code is written. A proposal for a new component should describe the problem, the [WAI-ARIA pattern](https://www.w3.org/WAI/ARIA/apg/patterns/) it follows, an API sketch and the list of tests.

## Pull request guidelines

Every pull request must follow the [pull request template](.github/pull_request_template.md).

- Search the [open and closed pull requests](https://github.com/stefanmilutinovicrs/react-datakit/pulls?q=is%3Apr) before starting work.
- Keep each pull request focused on one change. Unrelated changes belong in separate pull requests.
- Explain what changed and why.
- Never deviate from the spec, raise a size limit, or skip a styling rule on your own. Stop and ask first, with the trade-off.
- Never weaken accessibility to work around a test tool; skip the assertion for that browser with an issue link instead.
- You may use AI tools, but you remain responsible for understanding, testing and verifying every line you submit.

## Development

- Fork this repository.
- Use the Node.js version from [.nvmrc](./.nvmrc):

  ```bash
  nvm use
  ```

- Install dependencies and the browsers used by the tests:

  ```bash
  npm install
  npx playwright install chromium
  ```

  `npm install` also turns on the pre-commit hook in `.githooks/`, which runs `npm run lint`.

- Start Storybook while you work:

  ```bash
  npm run storybook
  ```

- Implement your changes and tests in `src/`, then open a pull request.

### Adding a component

1. Write failing tests for keyboard behavior and ARIA attributes before the implementation.
2. Put the logic in a hook (`src/<name>/use<Name>.ts`) and build compound components on it. Shared logic goes to `src/shared/`.
3. Register the subpath in `tsdown.config.ts`, the `"exports"` field of `package.json` and `.size-limit.json`.
4. Mark the component `@experimental` (JSDoc and Storybook tag) until it is stable.
5. Add Storybook stories: basic, controlled, edge cases and themed.

Checklist:

- [ ] Follows the WAI-ARIA pattern, with full keyboard support
- [ ] Controlled and uncontrolled via `useControllableState`
- [ ] Every part has `data-dk-part`, state data attributes, `className`, `style`, a render prop and a forwarded ref
- [ ] Text users can't reach through a part (ARIA names, list names, live region announcements) is in a `labels` option with English defaults, exported as `default<Name>Labels`; visible content is changed through parts, never `labels`
- [ ] Theme rules live in `@layer datakit` and use `:where()` selectors only
- [ ] axe passes in every state; tested in Chromium, Firefox and WebKit
- [ ] No hydration warnings in the Next.js App Router

## Code style

### Rules

- TypeScript runs in strict mode; never use `any`. Public APIs are generic over the item type instead of taking `unknown` or `any`.
- No new runtime dependencies without asking first. React (`react` and `react-dom`) is the only peer dependency.
- Tests never rely on jsdom for focus, scrolling or layout; they run in real browsers.
- Inline styles only for computed positions (e.g. virtualized rows); everything else goes through `data-dk-part`, data attributes and the theme.
- `typescript` is pinned to 6.0 for the tools that need its API, while `npm run typecheck` runs TypeScript 7 (the `typescript-7` alias).

### Comments

- Comments explain why, never what. No section headers or dividers, no comments that restate the code, no commented-out code, no TODOs without an issue link.
- Write a `//` comment only for a non-obvious decision: a browser or screen reader quirk, a race condition, a WAI-ARIA requirement (link the spec).
- Write JSDoc only when it adds something the name and the type don't say: one sentence, no `@example` (examples live in Storybook). `@experimental` and `@deprecated` are allowed.
- JSDoc only on exported code: components, props and types.
- JSDoc on a prop only when it states a requirement or behavior that the name and the type don't show: a default, a unit, what `null` or `-1` means, when it is called. `itemToKey` says the key must be stable and unique; `items` or `open` need nothing.

### Component folders

A component folder is split by group of parts, not one file per part:

```
src/<name>/
  context.ts           React context and its hook
  use<Name>.ts         the headless hook
  <Group>.tsx          one file per group of related parts, e.g. Chips.tsx, Calendar.tsx
  <Name>.tsx           the root part and the compound export
  index.ts             the public exports of the subpath
  <Name>.test.tsx
  <Name>.stories.tsx
```

- Files with components are PascalCase (`Chips.tsx`, `Trigger.tsx`); hooks and everything else are camelCase (`useMultiSelect.ts`, `context.ts`, `presets.ts`).
- Logic used by more than one component lives in `src/shared/`, never copied.
- Leave out a file that would only re-export something; don't add files just to match the layout.
- `npm run new-component <name>` creates a folder that follows these rules.

### What lint checks

`npm run lint` fails on section-header and divider comments, TODOs without an issue link and `@example` in JSDoc. Stylelint fails on `light-dark()` in CSS that apps build, and on theme rules outside `@layer datakit` (`@layer datakit-bridge` in `src/bridges/`) or with a selector outside `:where()` (`stylelint-rules/where-only.js`). It runs in CI and in the pre-commit hook. Everything else in this section is checked in review: lint can't tell a "why" comment from a "what" comment.

## Changesets

This repo uses [Changesets](https://github.com/changesets/changesets). Every change that affects the published package must include a changeset: run `npx changeset` and commit the generated file. Descriptions end up in the changelog, so make them clear. Documentation, CI and other development-only changes do not need one.

Versioning follows semver: a fix is a patch, a new option or prop is a minor, and changed behavior or a removed prop is a major (after 1.0).

## Releases

Releases are made with the [Changesets Action](https://github.com/changesets/action) in `.github/workflows/release.yml`. Changesets merged to `main` open or update a "chore: version packages" pull request. Merging it builds the package, and a job in the `npm` environment publishes it with [trusted publishing](https://docs.npmjs.com/trusted-publishers) (no npm token, provenance included), then creates the git tag and the GitHub release.

## Test

All checks that CI runs:

```bash
npm run lint
npm run format:check
npm run typecheck
npm run test:all-browsers
npm run build
npm run check:package
npm run check:types
npm run size
npm run build-storybook
npm run check:examples
npm run test:examples
npm run test:visual
npm run test:next
```

`npm test` runs the tests in Chromium only, which is enough while you work.

On Windows, a WebKit test sometimes fails with `locator.click: Timeout … exceeded` at `waiting for element to be visible, enabled and stable`, often for several tests in the same file. Playwright's WebKit on Windows can stop rendering a page for up to a minute; this isn't a bug in the components or the tests, and CI, which runs on Linux, doesn't hit it. Run the file again, for example `npx vitest run --project webkit src/combobox`.

`npm run check:types` checks the built declarations and `test/types/consumer.tsx` with TypeScript 5.4, the oldest version the README promises. It runs without `skipLibCheck`, so an error inside our own `.d.ts` files fails too. Run `npm run build` first.

`npm run test:visual` compares screenshots of the default theme with the ones in `src/styles/screenshots/`. Screenshots depend on the OS, so they are always taken on Linux, in the Playwright Docker image that matches the installed Playwright; you need [Docker](https://docs.docker.com/get-started/get-docker/) running. After a change to the theme, run `npm run test:visual:update` and commit the new screenshots. Without Docker, push your change: when the CI job fails, its `visual-diffs` artifact holds the new screenshots (`<name>-actual.png`, or `<name>-reference.png` for a new one) to commit as `src/styles/screenshots/<name>.png`.

`npm run check:examples` builds each app in `examples/` the way StackBlitz runs it, but with the packed local package: `npm ci` from the example's lockfile, then the `npm pack` tarball installed with `--no-save`, then `npm run build`. It fails if an example's `react-datakit` isn't a semver range resolved from the npm registry, since StackBlitz installs from those files.

`npm run test:examples` opens those builds with `vite preview` in Chromium and runs axe in light and dark. It also fails on console errors and checks the roles that render props could replace. Run `npm run check:examples` first, because it tests what is in `examples/*/dist`.

`npm run test:next` checks the package the way users get it, in a Next.js App Router app (`test/next-app`). It builds the package, installs the `npm pack` tarball into the fixture, runs `next build`, and then runs Playwright against `next start` and `next dev`. Those tests check server rendering, hydration without console errors, each component, and `data-dk-theme`. The fixture has its own dependencies, so Next.js never becomes a dependency of the package. Install them once, and again when its lockfile changes:

```bash
npm ci --prefix test/next-app
npx --prefix test/next-app playwright install chromium
npm run test:next
```
