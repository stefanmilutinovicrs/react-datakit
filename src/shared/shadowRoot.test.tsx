import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Combobox } from '../combobox';
import { DateRangePicker } from '../daterangepicker';
import { FilterBar, enumField, textField } from '../filterbar';
import { MultiSelect } from '../multiselect';

interface Item {
  id: string;
}

const items: Item[] = ['Ana', 'Bojan', 'Cvijeta'].map((id) => ({ id }));
const itemProps = { itemToString: (item: Item | null) => item?.id ?? '', itemToKey: (item: Item) => item.id };

let host: HTMLElement | undefined;
let outside: HTMLButtonElement | undefined;
afterEach(() => {
  host?.remove();
  outside?.remove();
});

// Each component renders into an open shadow root, with a button outside it for outside clicks.
async function renderInShadow(ui: ReactNode) {
  host = document.createElement('div');
  document.body.append(host);
  const shadow = host.attachShadow({ mode: 'open' });
  const container = document.createElement('div');
  shadow.append(container);
  await render(ui, { container, baseElement: container });
  outside = document.createElement('button');
  outside.textContent = 'Outside';
  document.body.append(outside);
  return { shadow, outside };
}

// toHaveFocus compares with document.activeElement, which is the host inside a shadow root.
async function expectFocus(shadow: ShadowRoot, locator: Locator) {
  await expect.poll(() => shadow.activeElement === locator.element()).toBe(true);
}

const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true });

describe('inside a shadow root', () => {
  describe('Combobox', () => {
    function Select() {
      return (
        <Combobox items={items} {...itemProps}>
          <Combobox.Label>Owner</Combobox.Label>
          <Combobox.Input />
          <Combobox.Popup>
            <Combobox.List>{(item: Item) => <Combobox.Option item={item}>{item.id}</Combobox.Option>}</Combobox.List>
          </Combobox.Popup>
        </Combobox>
      );
    }

    it('opens, selects with a click and closes on a click outside', async () => {
      const { outside } = await renderInShadow(<Select />);
      const input = page.getByRole('combobox', { name: 'Owner' });
      await userEvent.click(input);
      await userEvent.keyboard('{ArrowDown}');
      await expect.element(page.getByRole('listbox')).toBeVisible();
      await userEvent.click(page.getByRole('option', { name: 'Bojan' }));
      await expect.element(input).toHaveValue('Bojan');
      await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();

      await userEvent.keyboard('{ArrowDown}');
      await expect.element(page.getByRole('listbox')).toBeVisible();
      await userEvent.click(outside);
      await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('MultiSelect', () => {
    function Multi({ defaultValue = [] }: { defaultValue?: Item[] }) {
      return (
        <MultiSelect items={items} defaultValue={defaultValue} {...itemProps}>
          <MultiSelect.Label>Reviewers</MultiSelect.Label>
          <MultiSelect.Control>
            <MultiSelect.Chips>
              {(item: Item) => (
                <MultiSelect.Chip>
                  {item.id}
                  <MultiSelect.ChipRemove />
                </MultiSelect.Chip>
              )}
            </MultiSelect.Chips>
            <MultiSelect.Input />
          </MultiSelect.Control>
          <MultiSelect.Popup>
            <MultiSelect.List>
              {(item: Item) => <MultiSelect.Option item={item}>{item.id}</MultiSelect.Option>}
            </MultiSelect.List>
          </MultiSelect.Popup>
        </MultiSelect>
      );
    }

    const input = () => page.getByRole('combobox', { name: 'Reviewers' });
    const chip = (name: string) => page.getByRole('listitem').filter({ hasText: name });
    const control = () => page.getByRole('combobox', { name: 'Reviewers' }).element().parentElement;

    it('selects with clicks, stays expanded on a click inside and closes on a click outside', async () => {
      const { outside } = await renderInShadow(<Multi />);
      await userEvent.click(input());
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.click(page.getByRole('option', { name: 'Ana' }));
      await userEvent.click(page.getByRole('option', { name: 'Bojan' }));
      await expect.element(page.getByRole('listbox')).toBeVisible();
      await expect.element(chip('Bojan')).toBeInTheDocument();
      expect(control()?.hasAttribute('data-expanded')).toBe(true);

      await userEvent.click(chip('Ana'));
      expect(control()?.hasAttribute('data-expanded')).toBe(true);

      await userEvent.click(outside);
      await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
      await expect.poll(() => control()?.hasAttribute('data-expanded')).toBe(false);
    });

    it('moves through the chips with the arrow keys and removes them with Delete and Backspace', async () => {
      const { shadow } = await renderInShadow(<Multi defaultValue={items} />);
      await userEvent.click(input());
      await userEvent.keyboard('{Escape}');
      await userEvent.keyboard('{ArrowLeft}');
      await expectFocus(shadow, chip('Cvijeta'));
      await userEvent.keyboard('{ArrowLeft}');
      await expectFocus(shadow, chip('Bojan'));

      await userEvent.keyboard('{Delete}');
      await expect.element(chip('Bojan')).not.toBeInTheDocument();
      await expectFocus(shadow, chip('Ana'));
      await userEvent.keyboard('{Backspace}');
      await expectFocus(shadow, chip('Cvijeta'));
      await userEvent.keyboard('{Backspace}');
      await expectFocus(shadow, input());
    });
  });

  describe('DateRangePicker', () => {
    const march = { start: new Date('2026-03-10T00:00:00Z'), end: new Date('2026-03-14T23:59:59.999Z') };

    function Picker({ onChange }: { onChange?: () => void }) {
      return (
        <DateRangePicker locale="en-US" timeZone="UTC" defaultValue={march} onChange={onChange}>
          <DateRangePicker.Label>Period</DateRangePicker.Label>
          <DateRangePicker.Trigger />
          <DateRangePicker.Popover>
            <DateRangePicker.Presets aria-label="Presets" />
            <DateRangePicker.PrevMonth />
            <DateRangePicker.NextMonth />
            <DateRangePicker.Months />
          </DateRangePicker.Popover>
        </DateRangePicker>
      );
    }

    const day = (name: string) => page.getByRole('gridcell', { name });
    const open = () => userEvent.click(page.getByRole('button', { name: /^Period/ }));

    it('picks a range with two clicks inside the dialog and closes on a click outside', async () => {
      const onChange = vi.fn();
      const { outside } = await renderInShadow(<Picker onChange={onChange} />);
      await open();
      await userEvent.click(day('Monday, March 2, 2026'));
      await expect.element(page.getByRole('dialog')).toBeVisible();
      await userEvent.click(day('Thursday, March 5, 2026'));
      expect(onChange).toHaveBeenCalledOnce();

      await open();
      await expect.element(page.getByRole('dialog')).toBeVisible();
      await userEvent.click(outside);
      await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    });

    it('keeps Tab inside the dialog', async () => {
      const { shadow } = await renderInShadow(<Picker />);
      await open();
      const dialog = page.getByRole('dialog').element();
      for (let i = 0; i < 12; i++) {
        await userEvent.keyboard('{Tab}');
        expect(dialog.contains(shadow.activeElement)).toBe(true);
      }
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      expect(dialog.contains(shadow.activeElement)).toBe(true);
    });
  });

  describe('FilterBar', () => {
    const fields = [
      textField({ key: 'title', label: 'Title' }),
      enumField({ key: 'owner', label: 'Owner', items, ...itemProps }),
    ];

    function Bar() {
      return (
        <FilterBar
          fields={fields}
          defaultValue={[
            { field: 'owner', op: 'is', value: 'Ana' },
            { field: 'title', op: 'contains', value: 'bug' },
          ]}
        />
      );
    }

    const menuItem = (name: string) => page.getByRole('menuitemradio', { name, exact: true });

    it('moves through the operator menu with the arrow keys; Escape returns focus, a click outside closes', async () => {
      const { shadow, outside } = await renderInShadow(<Bar />);
      await userEvent.click(button('Owner is'));
      await expectFocus(shadow, menuItem('is'));
      await userEvent.keyboard('{ArrowDown}');
      await expectFocus(shadow, menuItem('is not'));
      await userEvent.keyboard('{ArrowUp}');
      await expectFocus(shadow, menuItem('is'));
      await userEvent.keyboard('{Escape}');
      await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
      await expectFocus(shadow, button('Owner is'));

      await userEvent.click(button('Owner is'));
      await expect.element(page.getByRole('menu')).toBeVisible();
      await userEvent.click(outside);
      await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
    });

    it('keeps the editor open on a click inside and Tab inside it; it applies on Enter and a click outside', async () => {
      const { shadow, outside } = await renderInShadow(<Bar />);
      await userEvent.click(button('Title contains bug'));
      const textbox = page.getByRole('textbox', { name: 'Title contains' });
      await expectFocus(shadow, textbox);
      await userEvent.click(textbox);
      await expect.element(page.getByRole('dialog')).toBeVisible();

      await userEvent.keyboard('{Tab}');
      await expectFocus(shadow, button('Apply'));
      await userEvent.keyboard('{Tab}');
      await expectFocus(shadow, textbox);
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      await expectFocus(shadow, button('Apply'));

      await userEvent.keyboard('{Enter}');
      await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
      await expectFocus(shadow, button('Title contains bug'));

      await userEvent.click(button('Title contains bug'));
      await userEvent.keyboard('{Control>}a{/Control}crash');
      await userEvent.click(outside);
      await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
      await expect.element(button('Title contains crash')).toBeInTheDocument();
    });
  });
});
