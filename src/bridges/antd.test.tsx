import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { expectMapped, Field, schemeOf, styleOf } from '../test/bridge';
import { emulateMedia } from '../test/media';
import { antdTokens } from './fixtures/antd';
import { AntdPage } from './fixtures/AntdPage';
import '../styles/theme.css';

const element = (id: string) => page.getByTestId(id).element();

const mapping = (scheme: 'light' | 'dark', colorPrimary = antdTokens[scheme].colorPrimary) => {
  const token = antdTokens[scheme];
  const accent = `color-mix(in oklab, ${colorPrimary}, ${token.colorTextBase} 6%)`;
  return {
    background: token.colorBgLayout,
    surface: token.colorBgElevated,
    text: token.colorText,
    'text-muted': token.colorTextSecondary,
    muted: `color-mix(in srgb, ${token.controlItemBgHover} ${scheme === 'dark' ? 75 : 100}%, transparent)`,
    border: token.colorBorder,
    accent,
    'on-accent': token.colorTextLightSolid,
    ring: accent,
  };
};

describe('Ant Design recipe', () => {
  afterEach(() => emulateMedia({ colorScheme: null }));

  describe.each(['light', 'dark'] as const)('%s', (scheme) => {
    // The other scheme in the OS: the wrapper has to win over it.
    beforeEach(() => emulateMedia({ colorScheme: scheme === 'light' ? 'dark' : 'light' }));

    it.each([undefined, '#722ed1'])('maps the tokens, colorPrimary %s', async (colorPrimary) => {
      await render(
        <AntdPage data-testid="page" scheme={scheme} colorPrimary={colorPrimary}>
          <Field id="field" />
        </AntdPage>,
      );
      expectMapped(element('page'), mapping(scheme, colorPrimary));
      expect(schemeOf(element('page'))).toBe(scheme);
      expect(styleOf('field').colorScheme).toBe(scheme);
      expect(styleOf('field').borderRadius).toBe('6px');
      expect(styleOf('field').minHeight).toBe('32px');
    });
  });

  it('a nested wrapper switches only its subtree', async () => {
    await render(
      <AntdPage data-testid="outer" scheme="light">
        <AntdPage data-testid="inner" scheme="dark" colorPrimary="#642ab5">
          <Field id="inside" />
        </AntdPage>
        <Field id="outside" />
      </AntdPage>,
    );
    expectMapped(element('outer'), mapping('light'));
    expectMapped(element('inner'), mapping('dark', '#642ab5'));
    expect(styleOf('inside').colorScheme).toBe('dark');
    expect(styleOf('outside').colorScheme).toBe('light');
  });
});
