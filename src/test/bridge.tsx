import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { MultiSelect } from '../multiselect';

const sheets: HTMLStyleElement[] = [];

/** Adds style sheets to the document until `removeCss`. */
export function addCss(...files: string[]) {
  for (const css of files) {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
    sheets.push(style);
  }
}

export function removeCss() {
  for (const style of sheets.splice(0)) style.remove();
}

/** A color as computed on `parent`, so two variables compare equal however they are written. */
export function resolve(parent: Element | ShadowRoot, value: string): string {
  const probe = document.createElement('div');
  probe.style.backgroundColor = value;
  parent.append(probe);
  const color = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return color;
}

/** Expects each `--dk-color-*` output on `element` to be the color that `mapping` gives for it. */
export function expectMapped(element: Element | ShadowRoot, mapping: Record<string, string>) {
  for (const [output, value] of Object.entries(mapping)) {
    const expected = resolve(element, value);
    expect(expected, value).not.toBe('rgba(0, 0, 0, 0)');
    expect(resolve(element, `var(--dk-color-${output})`), output).toBe(expected);
  }
}

const tag = { id: 'bug' };

export function Field({ id }: { id: string }) {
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

export const styleOf = (id: string) => getComputedStyle(page.getByTestId(id).element());
export const schemeOf = (element: Element) => getComputedStyle(element).getPropertyValue('--dk-scheme').trim();
