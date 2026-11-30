import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig } from 'vite';
import { packageResolve } from '../packageAlias.ts';

const config: StorybookConfig = {
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: '@storybook/react-vite',
  core: { disableTelemetry: true },
  viteFinal: (vite) => mergeConfig(vite, { resolve: packageResolve }),
};

export default config;
