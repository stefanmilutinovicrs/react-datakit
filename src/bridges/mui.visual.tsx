import { describe } from 'vitest';
import { frameStyle, testBridgeScreenshots } from '../test/bridgeScreenshots';
import { MuiPage } from './fixtures/MuiPage';
import '../styles/theme.css';
import './fixtures/mui.css';
import './mui.css';

describe.each(['light', 'dark'] as const)('mui, %s', (scheme) => {
  testBridgeScreenshots('mui', scheme, ({ children }) => (
    <MuiPage data-testid="frame" scheme={scheme} style={frameStyle}>
      {children}
    </MuiPage>
  ));
});
