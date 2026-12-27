import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { outputFailures, testBridgeContrast } from '../test/bridgeContrast';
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
