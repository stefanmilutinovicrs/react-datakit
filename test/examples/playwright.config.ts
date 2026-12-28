import { defineConfig, devices } from 'playwright/test';

// Serves the builds that `npm run check:examples` leaves in examples/*/dist.
const examples = [
  { name: 'issue-tracker', port: 3201 },
  { name: 'mui', port: 3202 },
  { name: 'antd', port: 3203 },
  { name: 'tailwind', port: 3204 },
  { name: 'shadcn-table', port: 3205 },
];

export default defineConfig({
  testDir: '.',
  outputDir: 'test-results',
  forbidOnly: !!process.env.CI,
  fullyParallel: true,
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], locale: 'en-US', trace: 'retain-on-failure' },
  projects: examples.map(({ name, port }) => ({
    name,
    testMatch: `${name}.spec.ts`,
    use: { baseURL: `http://localhost:${port}` },
  })),
  webServer: examples.map(({ name, port }) => ({
    command: `npm run preview -- --port ${port} --strictPort`,
    cwd: `../../examples/${name}`,
    url: `http://localhost:${port}`,
  })),
});
