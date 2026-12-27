import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { outputFailures, testBridgeContrast } from '../test/bridgeContrast';
import { AntdPage } from './fixtures/AntdPage';
import '../styles/theme.css';

// No custom color in dark: antd's own dark #722ed1 has less than 3:1 on its surfaces, as the README says.
describe.each([
  ['light', undefined],
  ['dark', undefined],
  ['light', '#722ed1'],
] as const)('Ant Design colors, %s, colorPrimary %s', (scheme, colorPrimary) => {
  testBridgeContrast(({ children }) => (
    <AntdPage scheme={scheme} colorPrimary={colorPrimary} style={{ font: '14px system-ui, sans-serif', padding: 16 }}>
      {children}
    </AntdPage>
  ));

  it('every output on every background it is used on', async () => {
    await render(<AntdPage data-testid="page" scheme={scheme} colorPrimary={colorPrimary} />);
    expect(outputFailures(page.getByTestId('page').element())).toEqual([]);
  });
});
