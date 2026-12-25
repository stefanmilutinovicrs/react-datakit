import { describe } from 'vitest';
import { testBridgeContrast } from '../test/bridgeContrast';
import { MuiPage } from './fixtures/MuiPage';
import '../styles/theme.css';
import './fixtures/mui.css';
import './mui.css';

describe.each(['light', 'dark'] as const)('MUI colors, %s', (scheme) => {
  testBridgeContrast(({ children }) => (
    <MuiPage scheme={scheme} style={{ font: '14px system-ui, sans-serif', padding: 16 }}>
      {children}
    </MuiPage>
  ));
});
