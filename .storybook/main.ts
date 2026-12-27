import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig } from 'vite';
import { packageResolve } from '../packageAlias.ts';

// Storybook reads `title` as a preset for the <title> of its static index.html, but StorybookConfig doesn't declare it.
const config: StorybookConfig & { title: string } = {
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: '@storybook/react-vite',
  core: { disableTelemetry: true },
  title: 'react-datakit: accessible React filter bar, combobox, multi-select and date range picker',
  staticDirs: ['./public'],
  viteFinal: (vite) => mergeConfig(vite, { resolve: packageResolve }),
  storySorts: [{ order: ['Demo', 'Introduction', 'Components', '*', 'Integrations', ['Overview']] }],
};

export default config;
