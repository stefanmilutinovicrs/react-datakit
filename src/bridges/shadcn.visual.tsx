import { describe } from 'vitest';
import { frameStyle, testBridgeScreenshots } from '../test/bridgeScreenshots';
import '../styles/theme.css';
import './fixtures/shadcn.css';
import './shadcn.css';

describe.each(['light', 'dark'])('shadcn, %s', (theme) => {
  testBridgeScreenshots('shadcn', theme, ({ children }) => (
    <div
      data-testid="frame"
      className={theme}
      style={{ ...frameStyle, colorScheme: theme, background: 'var(--background)', color: 'var(--foreground)' }}
    >
      {children}
    </div>
  ));
});
