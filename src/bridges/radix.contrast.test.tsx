import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { resolve } from '../test/bridge';
import { testBridgeContrast } from '../test/bridgeContrast';
import { contrast, layered } from '../test/color';
import { radixAccents, radixGrays, RadixTheme } from './fixtures/RadixTheme';
import '../styles/theme.css';
import './fixtures/radix.css';
import './radix.css';

const appearances = ['light', 'dark'] as const;
type Appearance = (typeof appearances)[number];

function Page({ accent, theme, children }: { accent: string; theme: Appearance; children: ReactNode }) {
  return (
    <RadixTheme
      appearance={theme}
      accentColor={accent}
      style={{
        colorScheme: theme,
        background: 'var(--color-background)',
        color: 'var(--gray-12)',
        font: '14px system-ui, sans-serif',
        padding: 16,
      }}
    >
      {children}
    </RadixTheme>
  );
}

// The default accent and the bright ones; the computed check below covers the others.
describe.each(['indigo', 'amber', 'yellow', 'lime', 'mint', 'sky'])('Radix Themes colors, %s', (accent) => {
  describe.each(appearances)('%s', (theme) => {
    testBridgeContrast(({ children }) => (
      <Page accent={accent} theme={theme}>
        {children}
      </Page>
    ));
  });
});

/** Pairs of the outputs on `theme` with too little contrast, on every background they are used on. */
function outputFailures(theme: Element): string[] {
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

describe.each(appearances)('every accent of Radix Themes, %s', (appearance) => {
  it.each(radixGrays)('with the %s gray', async (gray) => {
    const { container } = await render(
      radixAccents.map((accent) => (
        <RadixTheme key={accent} appearance={appearance} accentColor={accent} grayColor={gray} />
      )),
    );
    const failures = [...container.children].flatMap((theme) =>
      outputFailures(theme).map((failure) => `${theme.getAttribute('data-accent-color') ?? ''}: ${failure}`),
    );
    expect(container.children).toHaveLength(26);
    expect(failures).toEqual([]);
  });
});
