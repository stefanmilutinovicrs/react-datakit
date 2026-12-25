import type { ReactNode } from 'react';
import { describe } from 'vitest';
import { testBridgeContrast } from '../test/bridgeContrast';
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
  testBridgeContrast(({ children }) => <Page theme={theme}>{children}</Page>);
});
