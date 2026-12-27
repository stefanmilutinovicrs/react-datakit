import type { ComponentType, ReactNode } from 'react';
import { expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { resolve } from './bridge';
import { contrast, layered, toHex } from './color';
import {
  axeIssuesWithPopups,
  backgroundOf,
  fieldContrastFailures,
  Fields,
  sparklineContrastFailures,
  SparklineMarks,
} from './contrast';
import { AllComponents, IssueFilters } from './showcase';

/** The contrast tests of a bridge in one theme; `Page` sets the theme and paints the page. */
export function testBridgeContrast(Page: ComponentType<{ children: ReactNode }>) {
  it('axe, with every popup open in turn', async () => {
    const screen = await render(
      <Page>
        <AllComponents />
      </Page>,
    );
    expect(await axeIssuesWithPopups(screen.container)).toEqual([]);
  });

  it('what axe skips', async () => {
    await render(
      <Page>
        <Fields />
        <SparklineMarks />
      </Page>,
    );
    expect([...(await fieldContrastFailures()), ...sparklineContrastFailures()]).toEqual([]);
  });

  it('the focus ring of a FilterBar segment, also while it is hovered', async () => {
    await render(
      <Page>
        <IssueFilters />
      </Page>,
    );
    await userEvent.tab();
    const operator = page.getByRole('button', { name: 'Status is', exact: true });
    const segment = operator.element();
    expect(segment.matches(':focus-visible')).toBe(true);
    const ring = () => getComputedStyle(segment).outlineColor;
    const chip = segment.closest('[data-dk-part="filterbar-chip"]') as Element;
    expect(contrast(ring(), backgroundOf(chip))).toBeGreaterThanOrEqual(3);

    await userEvent.hover(operator);
    const hovered = backgroundOf(segment);
    expect(toHex(hovered)).not.toBe(toHex(backgroundOf(chip)));
    expect(contrast(ring(), hovered)).toBeGreaterThanOrEqual(3);
    expect(contrast(layered(hovered, getComputedStyle(segment).color), hovered)).toBeGreaterThanOrEqual(4.5);
  });
}

/** Pairs of the outputs on `theme` with too little contrast, on every background they are used on. */
export function outputFailures(theme: Element): string[] {
  const color = (output: string) => resolve(theme, `var(--dk-color-${output})`);
  const page = color('background');
  const surface = color('surface');
  const hover = layered(surface, color('muted'));
  const fills = { page, surface, hover };
  const subtle = {
    surface,
    'subtle on the surface': layered(surface, color('accent-subtle')),
    'subtle on the page': layered(page, color('accent-subtle')),
  };
  const checks: [output: string, backgrounds: Record<string, string>, minimum: number][] = [
    ['accent', { ...fills, 'the range band': subtle['subtle on the surface'] }, 3],
    ['ring', fills, 3],
    ['text-muted', fills, 4.5],
    ['accent-text', subtle, 4.5],
    ['on-accent', { accent: color('accent') }, 4.5],
  ];
  return checks.flatMap(([output, backgrounds, minimum]) =>
    Object.entries(backgrounds).flatMap(([name, background]) => {
      const ratio = contrast(color(output), background);
      return ratio < minimum ? [`${output} on ${name} is ${ratio.toFixed(2)}`] : [];
    }),
  );
}
