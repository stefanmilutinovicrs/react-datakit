import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import themeCss from '../styles/theme.css?inline';
import { addCss, expectMapped, Field, removeCss, resolve, schemeOf, styleOf } from '../test/bridge';
import { toHex } from '../test/color';
import { emulateMedia } from '../test/media';
import { ShadowRoot } from '../test/ShadowRoot';
import muiCss from './fixtures/mui.css?inline';
import bridgeCss from './mui.css?inline';

// Each output and the variable it has to resolve to.
const mapping = {
  background: 'var(--mui-palette-background-default)',
  surface: 'var(--mui-palette-background-paper)',
  text: 'var(--mui-palette-text-primary)',
  'text-muted': 'var(--mui-palette-text-secondary)',
  muted: 'var(--mui-palette-action-hover)',
  border: 'var(--mui-palette-divider)',
  accent: 'var(--mui-palette-primary-main)',
  'on-accent': 'var(--mui-palette-primary-contrastText)',
  ring: 'var(--mui-palette-primary-main)',
};

const darkBlock = /\.dark\s*\{([^}]*)\}/;
const withSelector = (selector: string) =>
  muiCss.replaceAll('.light', selector.replace('%s', 'light')).replaceAll('.dark', selector.replace('%s', 'dark'));

// The style sheets of each `colorSchemeSelector` and of a theme with only one scheme.
const mediaCss = muiCss.replace(darkBlock, '@media (prefers-color-scheme: dark) { :root, :host {$1} }');
const lightOnlyCss = muiCss.replace(darkBlock, '');
const darkOnlyCss = muiCss.replace(darkBlock, ':root, :host {$1}');

const root = document.documentElement;
const element = (id: string) => page.getByTestId(id).element();

function expectScheme(scheme: 'light' | 'dark', id = 'field') {
  expect(toHex(styleOf(id).backgroundColor)).toBe(scheme === 'light' ? '#ffffff' : '#121212');
  expect(styleOf(id).colorScheme).toBe(scheme);
  expect(schemeOf(element(id))).toBe(scheme);
}

describe('MUI bridge', () => {
  // A dark OS: every light result below also shows that the bridge doesn't follow it by itself.
  beforeEach(() => emulateMedia({ colorScheme: 'dark' }));

  afterEach(async () => {
    removeCss();
    for (const name of ['class', 'data-dark', 'data-mui-color-scheme']) root.removeAttribute(name);
    await emulateMedia({ colorScheme: null });
  });

  describe.each([
    ['theme first', [themeCss, bridgeCss]],
    ['bridge first', [bridgeCss, themeCss]],
  ])('%s', (_, order) => {
    it('a theme without a dark scheme stays light on a dark OS', async () => {
      addCss(lightOnlyCss, ...order);
      await render(<Field id="field" />);
      expectMapped(root, mapping);
      expectScheme('light');
      expect(schemeOf(document.body)).toBe('light');
      expect(styleOf('field').color).toBe('rgba(0, 0, 0, 0.87)');
      expect(styleOf('field').borderRadius).toBe('4px');
    });

    it('a theme with only a dark scheme stays dark on a light OS', async () => {
      await emulateMedia({ colorScheme: 'light' });
      addCss(darkOnlyCss, ...order);
      await render(<Field id="field" />);
      expectMapped(root, mapping);
      expectScheme('dark');
      expect(schemeOf(document.body)).toBe('dark');
    });

    it('the media selector follows the OS', async () => {
      addCss(mediaCss, ...order);
      await render(<Field id="field" />);
      expectMapped(root, mapping);
      expectScheme('dark');
      await emulateMedia({ colorScheme: 'light' });
      expectMapped(root, mapping);
      expectScheme('light');
    });

    it.each([
      ['class', '.%s', 'class', 'dark'],
      ['data', '[data-%s]', 'data-dark', ''],
      ['data-mui-color-scheme', "[data-mui-color-scheme='%s']", 'data-mui-color-scheme', 'dark'],
    ])('the %s selector on <html>', async (_name, selector, attribute, value) => {
      addCss(withSelector(selector), ...order);
      await render(<Field id="field" />);
      expectMapped(root, mapping);
      expectScheme('light');
      root.setAttribute(attribute, value);
      expectMapped(root, mapping);
      expectScheme('dark');
      expect(schemeOf(root)).toBe('dark');
    });

    it.each([
      ['class', '.%s', (scheme: string) => ({ className: scheme })],
      ['data', '[data-%s]', (scheme: string) => ({ [`data-${scheme}`]: '' })],
      [
        'data-mui-color-scheme',
        "[data-mui-color-scheme='%s']",
        (scheme: string) => ({ 'data-mui-color-scheme': scheme }),
      ],
    ])('a nested %s selector switches only its subtree, either way', async (_name, selector, props) => {
      addCss(withSelector(selector), ...order);
      const Nested = ({ scheme, children }: { scheme: string; children: ReactNode }) => (
        <div data-testid={scheme} {...props(scheme)}>
          {children}
        </div>
      );
      await render(
        <>
          <Field id="outside" />
          <Nested scheme="dark">
            <Field id="inside" />
            <Nested scheme="light">
              <Field id="innermost" />
            </Nested>
          </Nested>
        </>,
      );
      expectScheme('light', 'outside');
      expectScheme('dark', 'inside');
      expectScheme('light', 'innermost');
      for (const scheme of ['dark', 'light']) expectMapped(element(scheme), mapping);
    });

    it('a custom selector works on <html>', async () => {
      addCss(withSelector('.mode-%s'), ...order);
      root.className = 'mode-dark';
      await render(<Field id="field" />);
      expectMapped(root, mapping);
      expectScheme('dark');
    });

    it('data-dk-theme still switches color-scheme for a subtree', async () => {
      addCss(muiCss, ...order);
      await render(
        <div data-dk-theme="dark">
          <Field id="field" />
        </div>,
      );
      expect(styleOf('field').colorScheme).toBe('dark');
    });

    it('app CSS without a layer wins over the bridge', async () => {
      addCss(muiCss, ...order, ':root { --dk-accent: #0f766e; --dk-radius: 3px; }');
      await render(<Field id="field" />);
      expect(resolve(root, 'var(--dk-color-accent)')).toBe('rgb(15, 118, 110)');
      expect(styleOf('field').borderRadius).toBe('3px');
    });
  });

  it('maps the variables of a shadow root on its host', async () => {
    await render(
      <ShadowRoot data-testid="host">
        <style>{[muiCss, themeCss, bridgeCss].join('\n')}</style>
        <div className="dark" />
      </ShadowRoot>,
    );
    const shadow = element('host').shadowRoot;
    if (!shadow) throw new Error('No shadow root.');
    await expect.poll(() => shadow.querySelector('.dark')).not.toBeNull();
    const dark = shadow.querySelector('.dark') as Element;
    expectMapped(shadow, mapping);
    expect(schemeOf(shadow.host)).toBe('light');
    expectMapped(dark, mapping);
    expect(schemeOf(dark)).toBe('dark');
  });
});
