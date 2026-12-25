import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import themeCss from '../styles/theme.css?inline';
import { addCss, expectMapped, Field, removeCss, resolve, schemeOf, styleOf } from '../test/bridge';
import { toHex } from '../test/color';
import { emulateMedia } from '../test/media';
import { ShadowRoot } from '../test/ShadowRoot';
import radixCss from './fixtures/radix.css?inline';
import { RadixTheme } from './fixtures/RadixTheme';
import bridgeCss from './radix.css?inline';

// The outputs that are the same in every Theme, and the variable each has to resolve to.
const shared = {
  background: 'var(--color-background)',
  surface: 'var(--color-panel-solid)',
  text: 'var(--gray-12)',
  'text-muted': 'var(--gray-11)',
  muted: 'var(--gray-a3)',
  border: 'var(--gray-a6)',
  'accent-subtle': 'var(--accent-a3)',
};
const mixed = (color: string, percent: number) => `color-mix(in oklab, var(--${color}), var(--gray-12) ${percent}%)`;
const light = { ...shared, 'accent-text': mixed('accent-11', 10), ring: mixed('focus-8', 25) };
const dark = { ...shared, 'accent-text': mixed('accent-11', 0), ring: mixed('focus-8', 14) };

// How the accent and the text on it resolve in each group of accents.
const step9 = { accent: mixed('accent-9', 0), 'on-accent': 'var(--accent-contrast)' };
const exact = { ...step9, accent: 'var(--accent-9)' };
const step9Lighter = { accent: mixed('accent-9', 7), 'on-accent': 'var(--accent-contrast)' };
const step9DarkText = { accent: 'var(--accent-9)', 'on-accent': 'var(--gray-1)' };
const step11 = { accent: 'var(--accent-11)', 'on-accent': 'white' };

const theme = (id = 'theme') => page.getByTestId(id).element();

describe('Radix Themes bridge', () => {
  // A dark OS, which Radix Themes ignores: every light result below also shows that the bridge does.
  beforeEach(() => emulateMedia({ colorScheme: 'dark' }));

  afterEach(async () => {
    removeCss();
    document.documentElement.removeAttribute('class');
    await emulateMedia({ colorScheme: null });
  });

  describe.each([
    ['theme first', [themeCss, bridgeCss]],
    ['bridge first', [bridgeCss, themeCss]],
  ])('%s', (_, order) => {
    beforeEach(() => addCss(radixCss, ...order));

    it('maps the variables of a Theme, light on a dark OS', async () => {
      await render(
        <RadixTheme data-testid="theme">
          <Field id="field" />
        </RadixTheme>,
      );
      expectMapped(theme(), { ...light, ...step9 });
      expect(schemeOf(theme())).toBe('light');
      expect(toHex(styleOf('field').backgroundColor)).toBe('#ffffff');
      expect(toHex(styleOf('field').color)).toBe('#1c2024');
      expect(styleOf('field').colorScheme).toBe('light');
      expect(styleOf('field').borderRadius).toBe('4px');
      expect(styleOf('field').minHeight).toBe('32px');
    });

    it.each(['dark', 'dark-theme'])('.%s on <html> switches a Theme that inherits its appearance', async (name) => {
      document.documentElement.className = name;
      await render(
        <RadixTheme data-testid="theme">
          <Field id="field" />
        </RadixTheme>,
      );
      expectMapped(theme(), { ...dark, ...step9Lighter });
      expect(schemeOf(theme())).toBe('dark');
      expect(toHex(styleOf('field').backgroundColor)).toBe('#18191b');
      expect(styleOf('field').colorScheme).toBe('dark');
    });

    it('a nested Theme switches only its subtree, either way', async () => {
      await render(
        <RadixTheme data-testid="outer">
          <Field id="outside" />
          <RadixTheme data-testid="dark" appearance="dark">
            <Field id="inside" />
            <RadixTheme data-testid="light" appearance="light">
              <Field id="innermost" />
            </RadixTheme>
          </RadixTheme>
        </RadixTheme>,
      );
      expectMapped(theme('outer'), { ...light, ...step9 });
      expectMapped(theme('dark'), { ...dark, ...step9Lighter });
      expectMapped(theme('light'), { ...light, ...step9 });
      expect(['outer', 'dark', 'light'].map((id) => schemeOf(theme(id)))).toEqual(['light', 'dark', 'light']);
      const backgrounds = ['outside', 'inside', 'innermost'].map((id) => toHex(styleOf(id).backgroundColor));
      expect(backgrounds).toEqual(['#ffffff', '#18191b', '#ffffff']);
    });

    it.each([
      ['purple', step9, step9Lighter],
      ['plum', step9, { ...step9, accent: mixed('accent-9', 2) }],
      ['violet', step9, { ...step9Lighter, accent: mixed('accent-9', 9) }],
      [
        'orange',
        { ...step11, accent: mixed('accent-11', 3), 'accent-text': mixed('accent-11', 12), ring: mixed('focus-8', 26) },
        step9DarkText,
      ],
      ['amber', step11, step9DarkText],
    ])('a nested Theme with the %s accent', async (accent, inLight, inDark) => {
      await render(
        <RadixTheme>
          <RadixTheme data-testid="light" accentColor={accent} />
          <RadixTheme data-testid="dark" appearance="dark" accentColor={accent} />
        </RadixTheme>,
      );
      expectMapped(theme('light'), { ...light, ...inLight });
      expectMapped(theme('dark'), { ...dark, ...inDark });
    });

    it('a nested Theme with the gray accent, which has its own ring in light', async () => {
      await render(
        <RadixTheme accentColor="gray">
          <RadixTheme data-testid="light" accentColor="gray" />
          <RadixTheme data-testid="dark" appearance="dark" accentColor="gray" />
        </RadixTheme>,
      );
      expectMapped(theme('light'), { ...light, ...step11, ring: mixed('focus-8', 29) });
      expectMapped(theme('dark'), { ...dark, ...step9Lighter });
    });

    it('a nested Theme with another grayColor', async () => {
      await render(
        <RadixTheme data-testid="outer">
          <RadixTheme data-testid="nested" grayColor="sand" />
        </RadixTheme>,
      );
      expectMapped(theme('nested'), { ...light, ...step9 });
      const text = (id: string) => toHex(resolve(theme(id), 'var(--dk-color-text)'));
      expect([text('outer'), text('nested')]).toEqual(['#1c2024', '#21201c']);
    });

    it('a Radix component with its own color', async () => {
      await render(
        <RadixTheme>
          <div data-testid="callout" data-accent-color="red">
            <Field id="field" />
          </div>
          <div data-testid="empty" data-accent-color="" />
        </RadixTheme>,
      );
      expectMapped(theme('callout'), { ...light, ...step11 });
      expect(resolve(theme('field-chip'), 'var(--dk-color-accent)')).toBe('rgb(206, 44, 49)');
      expect(resolve(theme('empty'), 'var(--dk-color-accent)')).toBe(resolve(theme('empty'), mixed('indigo-9', 0)));
    });

    it('follows the radius and scaling of the Theme', async () => {
      await render(
        <>
          <RadixTheme radius="none">
            <Field id="square" />
          </RadixTheme>
          <RadixTheme radius="large" scaling="110%">
            <Field id="scaled" />
          </RadixTheme>
        </>,
      );
      expect(styleOf('square').borderRadius).toBe('0px');
      expect(parseFloat(styleOf('scaled').borderRadius)).toBeCloseTo(6.6, 1);
      expect(parseFloat(styleOf('scaled').minHeight)).toBeCloseTo(35.2, 1);
    });

    it('keeps the default theme outside a Theme, also under .dark', async () => {
      document.documentElement.className = 'dark';
      await render(<Field id="field" />);
      expect(schemeOf(document.documentElement)).toBe('dark');
      expect(toHex(styleOf('field').backgroundColor)).toBe('#18181b');
      expect(toHex(styleOf('field').color)).toBe('#fafafa');
      expect(styleOf('field').borderRadius).toBe('8px');
    });

    it('app CSS without a layer wins over the bridge, as the README shows', async () => {
      addCss('[data-accent-color] { --dk-accent: var(--accent-9); --dk-on-accent: var(--accent-contrast); }');
      await render(<RadixTheme data-testid="theme" accentColor="amber" />);
      expectMapped(theme(), { ...light, ...exact });
    });
  });

  it('maps the variables of a Theme in a shadow root', async () => {
    await render(
      <ShadowRoot data-testid="host">
        <style>{[radixCss, themeCss, bridgeCss].join('\n')}</style>
        <RadixTheme appearance="dark" />
      </ShadowRoot>,
    );
    const root = theme('host').shadowRoot;
    if (!root) throw new Error('No shadow root.');
    await expect.poll(() => root.querySelector('.dark')).not.toBeNull();
    const nested = root.querySelector('.dark') as Element;
    expectMapped(nested, { ...dark, ...step9Lighter });
    expect(schemeOf(nested)).toBe('dark');
  });
});
