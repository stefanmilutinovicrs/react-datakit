import { composeStories } from '@storybook/react-vite';
import type { ComponentType, ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import {
  axeIssuesWithPopups,
  fieldContrastFailures,
  Fields,
  sparklineContrastFailures,
  SparklineMarks,
} from '../test/contrast';
import './theme.css';

type StoryModule = Parameters<typeof composeStories>[0];

// Bridge stories bring their own theme, so each bridge has its own contrast tests.
const modules = import.meta.glob<StoryModule>(['../**/*.stories.tsx', '!../bridges/**'], { eager: true });
const stories = Object.entries(modules).flatMap(([file, module]) =>
  Object.entries(composeStories(module)).map(([name, Story]) => ({
    id: `${file.replace(/^.*\/(\w+)\.stories\.tsx$/, '$1')} ${name}`,
    Story: Story as ComponentType,
  })),
);

const themes = ['light', 'dark'] as const;
const accents = ['indigo', 'teal', 'violet', 'blue'] as const;

// The page around the components, as Storybook's preview and an app would set it.
function Page({ theme, accent, children }: { theme: string; accent: string; children: ReactNode }) {
  return (
    <div
      data-dk-theme={theme}
      data-dk-accent={accent}
      style={{
        colorScheme: theme,
        background: theme === 'dark' ? '#09090b' : '#ffffff',
        color: theme === 'dark' ? '#fafafa' : '#18181b',
        font: '14px system-ui, sans-serif',
        padding: 16,
      }}
    >
      {children}
    </div>
  );
}

describe('axe', () => {
  describe.each(themes)('%s', (theme) => {
    describe.each(accents)('%s', (accent) => {
      it.each(stories)('$id', async ({ Story }) => {
        const screen = await render(
          <Page theme={theme} accent={accent}>
            <Story />
          </Page>,
        );
        expect(await axeIssuesWithPopups(screen.container)).toEqual([]);
      });
    });
  });
});

describe.each(themes)('contrast of what axe skips, %s', (theme) => {
  it.each(accents)('fields, %s', async (accent) => {
    await render(
      <Page theme={theme} accent={accent}>
        <Fields />
      </Page>,
    );
    expect(await fieldContrastFailures()).toEqual([]);
  });

  it.each(accents)('sparkline marks, %s', async (accent) => {
    await render(
      <Page theme={theme} accent={accent}>
        <SparklineMarks />
      </Page>,
    );
    expect(sparklineContrastFailures()).toEqual([]);
  });
});
