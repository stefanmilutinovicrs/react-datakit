import { describe } from 'vitest';
import { frameStyle, testBridgeScreenshots } from '../test/bridgeScreenshots';
import { RadixTheme } from './fixtures/RadixTheme';
import '../styles/theme.css';
import './fixtures/radix.css';
import './radix.css';

describe.each(['light', 'dark'] as const)('radix, %s', (appearance) => {
  testBridgeScreenshots('radix', appearance, ({ children }) => (
    <RadixTheme
      data-testid="frame"
      appearance={appearance}
      style={{
        ...frameStyle,
        colorScheme: appearance,
        background: 'var(--color-background)',
        color: 'var(--gray-12)',
      }}
    >
      {children}
    </RadixTheme>
  ));
});
