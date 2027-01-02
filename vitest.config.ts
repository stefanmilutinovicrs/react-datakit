import react from '@vitejs/plugin-react';
import { defineBrowserCommand, playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import { packageResolve } from './packageAlias.ts';
import { axOption } from './src/test/axTreeCommand.ts';
import type { EmulatedMedia } from './src/test/media';
import { press } from './src/test/pressCommand.ts';

// Tests run in real browsers (Vitest Browser Mode), never in jsdom:
// focus, scrolling and virtualization only behave correctly in a real engine.
// `npm test` runs Chromium; CI and `npm run test:all-browsers` run all three.
const browsers = ['chromium', 'firefox', 'webkit'] as const;

const emulateMedia = defineBrowserCommand<[EmulatedMedia]>(({ page }, media) => page.emulateMedia(media));

const contrastTests = 'src/**/*contrast.test.tsx';

export default defineConfig({
  plugins: [react()],
  resolve: packageResolve,
  test: {
    projects: [
      {
        // The filter schema, the row filter, the date math and the text helpers run in server code, so their tests also run without a DOM.
        test: {
          name: 'node',
          include: [
            'eslint-rules/**/*.test.js',
            'stylelint-rules/**/*.test.js',
            'src/bridges/bridges.test.ts',
            'src/filterbar/match/**/*.test.ts',
            'src/filterbar/schema/**/*.test.ts',
            'src/shared/date.test.ts',
            'src/shared/plainSpaces.test.ts',
            'src/sparkline/geometry.test.ts',
          ],
          environment: 'node',
          // Otherwise Vitest empties CSS files, also with ?raw, and the bridge test reads them.
          css: true,
        },
      },
      ...browsers.map((browser, index) => ({
        extends: true,
        test: {
          name: browser,
          include: ['src/**/*.test.{ts,tsx}'],
          exclude: [contrastTests],
          // One browser at a time, with all the pages, as CI runs them. Three engines at once
          // saturated the CPU: tests took twice as long and long ones hit the timeout, and the
          // run was no faster than one browser after another.
          sequence: { groupOrder: index },
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser }],
            commands: { emulateMedia, axOption, press },
          },
        },
      })),
      {
        extends: true,
        test: {
          name: 'contrast',
          include: [contrastTests],
          // A minute of axe runs on every story; alongside the browser projects it starved
          // their pages, so it runs on its own once they are done.
          sequence: { groupOrder: browsers.length },
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
            // Stories are written for the Storybook canvas; at the default 414px some demo text
            // runs past the viewport with Linux fonts, which axe reports as obscured.
            viewport: { width: 1280, height: 800 },
          },
        },
      },
    ],
  },
});
