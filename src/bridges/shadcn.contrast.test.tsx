import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { contrast } from '../test/color';
import {
  axeIssuesWithPopups,
  fieldContrastFailures,
  Fields,
  sparklineContrastFailures,
  SparklineMarks,
} from '../test/contrast';
import { AssigneeField, IssueFilters, LabelsField, PeriodField, VisitsSparkline } from '../test/showcase';
import '../styles/theme.css';
import './fixtures/shadcn.css';
import './shadcn.css';

const themes = ['light', 'dark'] as const;
type Theme = (typeof themes)[number];

function Page({ theme, children }: { theme: Theme; children: ReactNode }) {
  return (
    <div
      className={theme}
      style={{
        colorScheme: theme,
        background: 'var(--background)',
        color: 'var(--foreground)',
        font: '14px system-ui, sans-serif',
        padding: 16,
      }}
    >
      {children}
    </div>
  );
}

/** Failures without the generated ids and dates, each once. */
function distinct(failures: string[]): string[] {
  const names = failures.map((failure) =>
    failure
      .replace(/^color-contrast #dk-\S+-(\w+):[^]*contrast of ([\d.]+)[^]*$/, '$1 text is $2')
      .replace(/ on \d{4}-\d{2}-\d{2}/, ' on a day'),
  );
  return [...new Set(names)];
}

async function failuresOf(theme: Theme) {
  const screen = await render(
    <Page theme={theme}>
      <IssueFilters />
      <AssigneeField />
      <LabelsField />
      <PeriodField />
      <VisitsSparkline />
    </Page>,
  );
  await userEvent.tab();
  const segment = page.getByRole('button', { name: 'Status is', exact: true }).element();
  expect(segment.matches(':focus-visible')).toBe(true);
  const chip = segment.closest('[data-dk-part="filterbar-chip"]') as Element;
  const ring = contrast(getComputedStyle(segment).outlineColor, getComputedStyle(chip).backgroundColor);
  const segmentRing = ring < 3 ? [`FilterBar focus ring is ${ring.toFixed(2)}`] : [];
  const axe = await axeIssuesWithPopups(screen.container);

  await screen.rerender(
    <Page theme={theme}>
      <Fields />
      <SparklineMarks />
    </Page>,
  );
  const fields = await fieldContrastFailures();
  return distinct([...segmentRing, ...axe, ...fields, ...sparklineContrastFailures()]);
}

describe('shadcn colors', () => {
  // shadcn's own light defaults, mapped as they are: --ring on white, and --muted-foreground on
  // --accent (an open or hovered FilterBar operator). The README names both, with the fix below.
  it('light: only the two known pairs of default colors fail', async () => {
    expect(await failuresOf('light')).toEqual([
      'FilterBar focus ring is 2.58',
      'operator text is 4.34',
      'focused field border: #a1a1a1 on #ffffff is 2.58',
      'focused field border on the page: #a1a1a1 on #ffffff is 2.58',
      'focus ring on a day: #a1a1a1 on #ffffff is 2.58',
    ]);
  });

  it('dark: everything passes', async () => {
    expect(await failuresOf('dark')).toEqual([]);
  });

  it.each(themes)('%s: everything passes with the fix from the README', async (theme) => {
    const style = document.createElement('style');
    style.textContent = `:root, .dark {
      --dk-ring: var(--primary);
      --dk-text-muted: color-mix(in oklab, var(--muted-foreground) 90%, var(--foreground));
    }`;
    document.head.append(style);
    try {
      expect(await failuresOf(theme)).toEqual([]);
    } finally {
      style.remove();
    }
  });
});
