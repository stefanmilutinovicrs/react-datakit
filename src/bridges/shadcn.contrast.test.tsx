import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { contrast, toHex } from '../test/color';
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

describe.each(themes)('shadcn colors, %s', (theme) => {
  it('axe, with every popup open in turn', async () => {
    const screen = await render(
      <Page theme={theme}>
        <IssueFilters />
        <AssigneeField />
        <LabelsField />
        <PeriodField />
        <VisitsSparkline />
      </Page>,
    );
    expect(await axeIssuesWithPopups(screen.container)).toEqual([]);
  });

  it('what axe skips', async () => {
    await render(
      <Page theme={theme}>
        <Fields />
        <SparklineMarks />
      </Page>,
    );
    expect([...(await fieldContrastFailures()), ...sparklineContrastFailures()]).toEqual([]);
  });

  it('the focus ring of a FilterBar segment, also while it is hovered', async () => {
    await render(
      <Page theme={theme}>
        <IssueFilters />
      </Page>,
    );
    await userEvent.tab();
    const operator = page.getByRole('button', { name: 'Status is', exact: true });
    const segment = operator.element();
    expect(segment.matches(':focus-visible')).toBe(true);
    const ring = () => getComputedStyle(segment).outlineColor;
    const chip = segment.closest('[data-dk-part="filterbar-chip"]') as Element;
    expect(contrast(ring(), getComputedStyle(chip).backgroundColor)).toBeGreaterThanOrEqual(3);

    await userEvent.hover(operator);
    const hovered = getComputedStyle(segment);
    expect(toHex(hovered.backgroundColor)).not.toBe(toHex(getComputedStyle(chip).backgroundColor));
    expect(contrast(ring(), hovered.backgroundColor)).toBeGreaterThanOrEqual(3);
    expect(contrast(hovered.color, hovered.backgroundColor)).toBeGreaterThanOrEqual(4.5);
  });
});
