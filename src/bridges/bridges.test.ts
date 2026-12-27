import { describe, expect, it } from 'vitest';
import recipe from '../../examples/antd/src/DatakitTheme.tsx?raw';
import readme from '../../README.md?raw';
import themeCss from '../styles/theme.css?raw';
import antdFixture from './fixtures/antd.ts?raw';

const bridges = Object.entries(
  import.meta.glob<string>('./*.css', { query: '?raw', import: 'default', eager: true }),
).map(([file, css]) => [file.slice(2), css] as const);

/** The declarations of the rule that resolves the inputs into the outputs. */
function outputBlock(css: string): string[] {
  const block = /\{([^{}]*--dk-color-accent:[^{}]*)\}/.exec(css)?.[1];
  if (!block) throw new Error('No rule declares --dk-color-accent.');
  return block
    .split(';')
    .map((declaration) => declaration.trim().replace(/\s+/g, ' '))
    .filter(Boolean);
}

const inputs = new Set([...themeCss.matchAll(/var\(\s*(--dk-[\w-]+)/g)].map((match) => match[1]));

describe.each(bridges)('%s', (_, css) => {
  it('puts its layer after the theme, whichever file loads first', () => {
    expect(css.replace(/^\/\*.*?\*\/\s*/s, '')).toMatch(/^@layer datakit, datakit-bridge;/);
  });

  it('repeats the output block of theme.css unchanged', () => {
    expect(outputBlock(css)).toEqual(outputBlock(themeCss));
  });

  it('sets only inputs that the theme reads', () => {
    const block = new Set(outputBlock(css).map((declaration) => declaration.split(':')[0]));
    const set = [...css.matchAll(/^\s*(--dk-[\w-]+):/gm)].map((match) => match[1]);
    expect(set.filter((name) => !block.has(name) && !inputs.has(name))).toEqual([]);
  });
});

describe('the Ant Design recipe', () => {
  const settings = (code: string) => [...code.matchAll(/^\s*'(--dk-[\w-]+)': (.+),$/gm)].map((m) => [m[1], m[2]]);

  it('is the same in the README and in the example', () => {
    expect(readme).toContain(recipe.trim());
  });

  it('is what the story and the tests use', () => {
    expect(settings(recipe)).toHaveLength(10);
    expect(settings(antdFixture)).toEqual(settings(recipe));
  });

  it('sets only inputs that the theme reads', () => {
    expect(settings(recipe).filter(([name]) => !inputs.has(name))).toEqual([]);
  });
});
