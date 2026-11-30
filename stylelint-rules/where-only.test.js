import stylelint from 'stylelint';
import { describe, expect, it } from 'vitest';
import whereOnly from './where-only.js';

const config = {
  plugins: [whereOnly],
  rules: {
    'local/where-only': [true, { layers: ['datakit'] }],
    'function-disallowed-list': [['light-dark']],
  },
};

async function problems(code) {
  const { results } = await stylelint.lint({ code, config });
  return results[0].warnings.map((warning) => warning.rule);
}

describe('local/where-only', () => {
  it.each([
    ":where([data-dk-part='combobox']) { color: red; }",
    ':where(:root, :host) { --dk-radius: 8px; }',
    ":where([data-dk-part='a']) > :where(:not([data-dk-part])) { color: red; }",
    ":where([data-dk-part='a'])::before { content: ''; }",
    ":where([data-dk-part='a'], [data-dk-part='b'])::placeholder { opacity: 1; }",
    "@media (forced-colors: active) { :where([data-dk-part='a']:focus-visible) { outline: none; } }",
    '@supports (anchor-name: --a) { @position-try --x { left: 8px; } :where(a) { top: 0; } }',
    '@keyframes spin { from { rotate: 0; } to { rotate: 1turn; } }',
  ])('allows %s', async (rule) => {
    expect(await problems(`@layer datakit { ${rule} }`)).toEqual([]);
  });

  it.each([
    "[data-dk-part='a'] { color: red; }",
    ":where([data-dk-part='a']):focus-visible { outline: none; }",
    ':root { --dk-radius: 8px; }',
    ':where(a) .b, :where(c) { color: red; }',
    ':is(:where(a)) { color: red; }',
    'div::before { content: none; }',
  ])('reports %s', async (rule) => {
    expect(await problems(`@layer datakit { ${rule} }`)).toEqual(['local/where-only']);
  });

  it('reports rules outside the layer, and in another layer', async () => {
    expect(await problems(':where(a) { color: red; } @layer other { :where(b) { color: red; } }')).toEqual([
      'local/where-only',
      'local/where-only',
    ]);
  });

  it('allows rules nested in at-rules inside the layer', async () => {
    expect(await problems('@layer datakit { @media (width < 30rem) { :where(a) { color: red; } } }')).toEqual([]);
  });
});

describe('light-dark()', () => {
  it('is reported', async () => {
    expect(await problems('@layer datakit { :where(a) { --x: light-dark(#fff, #000); } }')).toEqual([
      'function-disallowed-list',
    ]);
  });
});
