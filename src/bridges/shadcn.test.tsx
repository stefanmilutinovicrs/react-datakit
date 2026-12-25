import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { MultiSelect } from '../multiselect';
import themeCss from '../styles/theme.css?inline';
import { toHex, toRgb } from '../test/color';
import { emulateMedia } from '../test/media';
import { ShadowRoot } from '../test/ShadowRoot';
import shadcnCss from './fixtures/shadcn.css?inline';
import bridgeCss from './shadcn.css?inline';

const ring = 'color-mix(in oklab, var(--ring), var(--popover-foreground) 11%)';
const textMuted = 'color-mix(in oklab, var(--muted-foreground), var(--popover-foreground) 3%)';

// Each output and the value it has to resolve to.
const mapping = {
  background: 'var(--background)',
  surface: 'var(--popover)',
  text: 'var(--popover-foreground)',
  'text-muted': textMuted,
  muted: 'var(--accent)',
  border: 'var(--border)',
  accent: 'var(--primary)',
  'on-accent': 'var(--primary-foreground)',
  ring,
};

const sheets: HTMLStyleElement[] = [];

function addCss(...files: string[]) {
  for (const css of files) {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
    sheets.push(style);
  }
}

/** A color as computed on `parent`, so two variables compare equal however they are written. */
function resolve(parent: Element | ShadowRoot, value: string): string {
  const probe = document.createElement('div');
  probe.style.backgroundColor = value;
  parent.append(probe);
  const color = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return color;
}

function expectMapped(element: Element | ShadowRoot) {
  for (const [output, value] of Object.entries(mapping)) {
    const expected = resolve(element, value);
    expect(expected, value).not.toBe('rgba(0, 0, 0, 0)');
    expect(resolve(element, `var(--dk-color-${output})`), output).toBe(expected);
  }
}

const tag = { id: 'bug' };

function Field({ id }: { id: string }) {
  return (
    <MultiSelect items={[tag]} defaultValue={[tag]} itemToString={(t) => t?.id ?? ''} itemToKey={(t) => t.id}>
      <MultiSelect.Label>{id}</MultiSelect.Label>
      <MultiSelect.Control data-testid={id}>
        <MultiSelect.Chips>
          {() => <MultiSelect.Chip data-testid={`${id}-chip`}>bug</MultiSelect.Chip>}
        </MultiSelect.Chips>
        <MultiSelect.Input />
      </MultiSelect.Control>
    </MultiSelect>
  );
}

const styleOf = (id: string) => getComputedStyle(page.getByTestId(id).element());
const schemeOf = (element: Element) => getComputedStyle(element).getPropertyValue('--dk-scheme').trim();
const Dark = ({ children }: { children: ReactNode }) => (
  <div className="dark" data-testid="dark">
    {children}
  </div>
);

describe('shadcn bridge', () => {
  // A dark OS, which shadcn ignores: every light result below also shows that the bridge does.
  beforeEach(() => emulateMedia({ colorScheme: 'dark' }));

  afterEach(async () => {
    for (const style of sheets.splice(0)) style.remove();
    document.documentElement.removeAttribute('class');
    await emulateMedia({ colorScheme: null });
  });

  describe.each([
    ['theme first', [themeCss, bridgeCss]],
    ['bridge first', [bridgeCss, themeCss]],
  ])('%s', (_, order) => {
    beforeEach(() => addCss(shadcnCss, ...order));

    it('maps the variables on :root, light on a dark OS', async () => {
      await render(<Field id="field" />);
      expectMapped(document.documentElement);
      expect(schemeOf(document.documentElement)).toBe('light');
      expect(toHex(styleOf('field').backgroundColor)).toBe('#ffffff');
      expect(toHex(styleOf('field').color)).toBe('#0a0a0a');
      expect(styleOf('field').colorScheme).toBe('light');
      expect(styleOf('field').borderRadius).toBe('8px');
    });

    it('.dark on <html> switches the page to dark', async () => {
      document.documentElement.className = 'dark';
      await render(<Field id="field" />);
      expectMapped(document.documentElement);
      expect(schemeOf(document.documentElement)).toBe('dark');
      expect(toHex(styleOf('field').backgroundColor)).toBe('#171717');
      expect(toHex(styleOf('field').color)).toBe('#fafafa');
      expect(styleOf('field').colorScheme).toBe('dark');
    });

    it('a nested .dark switches only its subtree', async () => {
      await render(
        <>
          <Field id="outside" />
          <Dark>
            <Field id="inside" />
          </Dark>
        </>,
      );
      const dark = page.getByTestId('dark').element();
      expectMapped(dark);
      expect(schemeOf(dark)).toBe('dark');
      expect(toHex(styleOf('inside').backgroundColor)).toBe('#171717');
      expect(styleOf('inside').colorScheme).toBe('dark');
      expect(toHex(styleOf('outside').backgroundColor)).toBe('#ffffff');
      expect(styleOf('outside').colorScheme).toBe('light');
    });

    it('follows a custom --primary, a different one in .dark', async () => {
      addCss(':root { --primary: #be185d; } .dark { --primary: #f9a8d4; }');
      await render(
        <>
          <Field id="light" />
          <Dark>
            <Field id="dark-field" />
          </Dark>
        </>,
      );
      expect(resolve(document.documentElement, 'var(--dk-color-accent)')).toBe('rgb(190, 24, 93)');
      expect(resolve(page.getByTestId('dark').element(), 'var(--dk-color-accent)')).toBe('rgb(249, 168, 212)');
      const subtle = (accent: string, surface: string) =>
        toHex(resolve(document.body, `color-mix(in srgb, ${accent} 12%, ${surface})`));
      expect(toHex(styleOf('light-chip').backgroundColor)).toBe(subtle('#be185d', '#ffffff'));
      expect(toHex(styleOf('dark-field-chip').backgroundColor)).toBe(subtle('#f9a8d4', 'oklch(0.205 0 0)'));
    });

    it('shifts a custom --ring and --muted-foreground only slightly, and the README lines restore them', () => {
      const custom = { ring: '#3b82f6', 'text-muted': '#7c5e4a' };
      addCss(`:root { --ring: ${custom.ring}; --muted-foreground: ${custom['text-muted']}; }`);
      const root = document.documentElement;
      for (const [output, color] of Object.entries(custom)) {
        const shifted = toRgb(resolve(root, `var(--dk-color-${output})`));
        const distance = Math.max(...toRgb(color).map((channel, i) => Math.abs(channel - (shifted[i] ?? 0))));
        expect(distance, output).toBeGreaterThan(0);
        // An eighth of the channel's range: the 11% mix can't move a color further than about that.
        expect(distance, output).toBeLessThanOrEqual(32);
      }
      addCss(':root, .dark { --dk-ring: var(--ring); --dk-text-muted: var(--muted-foreground); }');
      for (const [output, color] of Object.entries(custom)) {
        expect(resolve(root, `var(--dk-color-${output})`), output).toBe(resolve(root, color));
      }
    });

    it('app CSS without a layer wins over the bridge', async () => {
      addCss(':root { --dk-accent: #0f766e; --dk-radius: 3px; }');
      await render(<Field id="field" />);
      expect(resolve(document.documentElement, 'var(--dk-color-accent)')).toBe('rgb(15, 118, 110)');
      expect(styleOf('field').borderRadius).toBe('3px');
    });
  });

  it('maps the variables of a shadow root on its host', async () => {
    await render(
      <ShadowRoot data-testid="host">
        <style>{[shadcnCss, themeCss, bridgeCss].join('\n')}</style>
        <div className="dark" />
      </ShadowRoot>,
    );
    const root = page.getByTestId('host').element().shadowRoot;
    if (!root) throw new Error('No shadow root.');
    await expect.poll(() => root.querySelector('.dark')).not.toBeNull();
    const dark = root.querySelector('.dark') as Element;
    expectMapped(root);
    expect(schemeOf(root.host)).toBe('light');
    expectMapped(dark);
    expect(schemeOf(dark)).toBe('dark');
  });

  // shadcn/ui on Tailwind v3 keeps bare HSL components in its variables.
  it('takes HSL components once the inputs wrap them, as the README shows', async () => {
    addCss(
      ':root { --primary: 336 78% 42%; } .dark { --primary: 327 87% 82%; }',
      themeCss,
      bridgeCss,
      ':root, .dark { --dk-accent: hsl(var(--primary)); }',
    );
    await render(<Dark>dark</Dark>);
    expect(resolve(document.documentElement, 'var(--dk-color-accent)')).toBe(
      resolve(document.body, 'hsl(336 78% 42%)'),
    );
    expect(resolve(page.getByTestId('dark').element(), 'var(--dk-color-accent)')).toBe(
      resolve(document.body, 'hsl(327 87% 82%)'),
    );
  });
});
