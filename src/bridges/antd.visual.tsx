import { describe } from 'vitest';
import { frameStyle, testBridgeScreenshots } from '../test/bridgeScreenshots';
import { AntdPage } from './fixtures/AntdPage';
import '../styles/theme.css';

describe.each(['light', 'dark'] as const)('antd, %s', (scheme) => {
  testBridgeScreenshots('antd', scheme, ({ children }) => (
    <AntdPage data-testid="frame" scheme={scheme} style={frameStyle}>
      {children}
    </AntdPage>
  ));
});
