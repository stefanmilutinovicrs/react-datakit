import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Combobox } from '../combobox';
import { DateRangePicker } from '../daterangepicker';
import { dateField, enumField, FilterBar, multiEnumField, numberField, textField } from '../filterbar';
import { MultiSelect } from '../multiselect';

interface Item {
  id: string;
}

const items: Item[] = ['Ana', 'Bojan'].map((id) => ({ id }));
const itemProps = { items, itemToString: (item: Item | null) => item?.id ?? '', itemToKey: (item: Item) => item.id };
const padded: CSSProperties = { padding: 20 };

function OwnerSelect({ defaultValue, onKeyDown }: { defaultValue?: Item | undefined; onKeyDown?: () => void }) {
  return (
    <Combobox {...itemProps} defaultValue={defaultValue}>
      <Combobox.Label>Owner</Combobox.Label>
      <Combobox.Input onKeyDown={onKeyDown} />
      <Combobox.Popup>
        <Combobox.List>{(item: Item) => <Combobox.Option item={item}>{item.id}</Combobox.Option>}</Combobox.List>
      </Combobox.Popup>
    </Combobox>
  );
}

function Reviewers() {
  return (
    <MultiSelect {...itemProps}>
      <MultiSelect.Label>Reviewers</MultiSelect.Label>
      <MultiSelect.Input />
      <MultiSelect.Popup>
        <MultiSelect.List>
          {(item: Item) => <MultiSelect.Option item={item}>{item.id}</MultiSelect.Option>}
        </MultiSelect.List>
      </MultiSelect.Popup>
    </MultiSelect>
  );
}

function Period() {
  return (
    <DateRangePicker locale="en-US" timeZone="UTC">
      <DateRangePicker.Label>Period</DateRangePicker.Label>
      <DateRangePicker.Trigger />
      <DateRangePicker.Popover style={padded}>
        <DateRangePicker.Months />
      </DateRangePicker.Popover>
    </DateRangePicker>
  );
}

const fields = [
  textField({ key: 'title', label: 'Title' }),
  numberField({ key: 'estimate', label: 'Estimate' }),
  enumField({ key: 'owner', label: 'Owner', ...itemProps }),
  multiEnumField({ key: 'team', label: 'Team', ...itemProps }),
  dateField({ key: 'created', label: 'Created', timeZone: 'UTC' }),
];

function Bar({ comboboxEditor = false }: { comboboxEditor?: boolean }) {
  return (
    <FilterBar
      fields={fields}
      locale="en-US"
      editors={comboboxEditor ? { text: () => <OwnerSelect /> } : undefined}
      defaultValue={[
        { field: 'title', op: 'contains', value: 'bug' },
        { field: 'estimate', op: 'eq', value: 3 },
        { field: 'owner', op: 'is', value: 'Ana' },
        { field: 'team', op: 'isAnyOf', value: ['Ana'] },
        { field: 'created', op: 'between', value: { start: '2026-03-10', end: '2026-03-14' } },
      ]}
    >
      <FilterBar.Chips />
      <FilterBar.OperatorMenu style={padded} />
      <FilterBar.Editor style={padded} />
      <FilterBar.Add />
    </FilterBar>
  );
}

const combobox = (name: string) => page.getByRole('combobox', { name });
const button = (name: string | RegExp) => page.getByRole('button', { name });
const listbox = () => page.getByRole('listbox');
const popupDialog = (name: RegExp) => page.getByRole('dialog', { name });

interface Popup {
  ui: ReactNode;
  opener: () => Locator;
  popup: () => Locator;
}

const popups: Record<string, Popup> = {
  Combobox: { ui: <OwnerSelect />, opener: () => combobox('Owner'), popup: listbox },
  MultiSelect: { ui: <Reviewers />, opener: () => combobox('Reviewers'), popup: listbox },
  DateRangePicker: { ui: <Period />, opener: () => button(/^Period/), popup: () => popupDialog(/^Period/) },
  'FilterBar field picker': { ui: <Bar />, opener: () => combobox('Add filter'), popup: listbox },
  'FilterBar operator menu': {
    ui: <Bar />,
    opener: () => button(/^Owner is$/),
    popup: () => page.getByRole('menu'),
  },
  'FilterBar text editor': { ui: <Bar />, opener: () => button(/^Title .*bug$/), popup: () => popupDialog(/^Title/) },
  'FilterBar number editor': {
    ui: <Bar />,
    opener: () => button(/^Estimate .*3$/),
    popup: () => popupDialog(/^Estimate/),
  },
  'FilterBar enum editor': { ui: <Bar />, opener: () => button(/^Owner is Ana$/), popup: () => popupDialog(/^Owner/) },
  'FilterBar multiEnum editor': {
    ui: <Bar />,
    opener: () => button(/^Team .*Ana$/),
    popup: () => popupDialog(/^Team/),
  },
  'FilterBar date editor': {
    ui: <Bar />,
    opener: () => button(/^Created .*2026$/),
    popup: () => popupDialog(/^Created/),
  },
};

interface DialogProps {
  onClose: () => void;
  children: ReactNode;
}

// None of these look at defaultPrevented, as MUI doesn't.
function ReactDialog({ onClose, children }: DialogProps) {
  return (
    <div
      role="dialog"
      aria-label="Outer"
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
    >
      {children}
    </div>
  );
}

function DocumentDialog({ onClose, children }: DialogProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);
  return (
    <div role="dialog" aria-label="Outer" tabIndex={-1}>
      {children}
    </div>
  );
}

// Radix listens before any handler inside the page and stops only for a prevented event; `onEscapeKeyDown` is
// the handler the README gives.
function RadixDialog({ onClose, children }: DialogProps) {
  useEffect(() => {
    const onEscapeKeyDown = (event: KeyboardEvent) => {
      const input = event.target as HTMLInputElement;
      const clears = input.matches('[data-dk-part$="-input"]') && input.value !== '';
      if (clears || document.querySelector('[data-dk-part][data-state="open"]')) event.preventDefault();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      onEscapeKeyDown(event);
      if (event.defaultPrevented) return;
      event.preventDefault();
      onClose();
    };
    document.addEventListener('keydown', onKeyDown, { capture: true });
    return () => {
      document.removeEventListener('keydown', onKeyDown, { capture: true });
    };
  }, [onClose]);
  return (
    <div role="dialog" aria-label="Outer" tabIndex={-1}>
      {children}
    </div>
  );
}

function NativeDialog({ onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} aria-label="Outer" onClose={onClose}>
      {children}
    </dialog>
  );
}

const dialogs = {
  'a dialog that listens in React': ReactDialog,
  'a dialog that listens on document': DocumentDialog,
  'a native dialog': NativeDialog,
};

let host: HTMLElement | undefined;
afterEach(() => {
  host?.remove();
});

function renderInShadow(ui: ReactNode) {
  host = document.createElement('div');
  document.body.append(host);
  const container = document.createElement('div');
  host.attachShadow({ mode: 'open' }).append(container);
  return render(ui, { container, baseElement: container });
}

const roots = { 'the document': (ui: ReactNode) => render(ui), 'a shadow root': renderInShadow };

async function closesPopupThenDialog(
  { ui, opener, popup }: Popup,
  Dialog: typeof ReactDialog,
  renderIn = roots['the document'],
) {
  const onClose = vi.fn();
  await renderIn(<Dialog onClose={onClose}>{ui}</Dialog>);
  await userEvent.click(opener());
  if (!popup().query()) await userEvent.keyboard('{ArrowDown}');
  await expect.element(popup()).toBeVisible();

  await userEvent.keyboard('{Escape}');
  await expect.element(popup()).not.toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();

  await userEvent.keyboard('{Escape}');
  await expect.poll(() => onClose.mock.calls.length).toBe(1);
}

// Each has something to clear once its popup is closed.
const clearable: Record<string, { ui: ReactNode; input: () => Locator; typed: string }> = {
  'the value of a Combobox': { ui: <OwnerSelect defaultValue={items[0]} />, input: () => combobox('Owner'), typed: '' },
  'the text of a MultiSelect': { ui: <Reviewers />, input: () => combobox('Reviewers'), typed: 'A' },
  'the text of the FilterBar field picker': { ui: <Bar />, input: () => combobox('Add filter'), typed: 'T' },
};

async function clearsThenCloses(
  { ui, input, typed }: (typeof clearable)[string],
  Dialog: typeof ReactDialog,
  renderIn = roots['the document'],
) {
  const onClose = vi.fn();
  await renderIn(<Dialog onClose={onClose}>{ui}</Dialog>);
  await userEvent.click(input());
  await userEvent.keyboard(typed || '{ArrowDown}');
  await expect.element(listbox()).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await expect.element(listbox()).not.toBeInTheDocument();
  await expect.element(input()).not.toHaveValue('');

  await userEvent.keyboard('{Escape}');
  await expect.element(input()).toHaveValue('');
  expect(onClose).not.toHaveBeenCalled();

  await userEvent.keyboard('{Escape}');
  await expect.poll(() => onClose.mock.calls.length).toBe(1);
}

describe.each(Object.entries(roots))('Escape in %s', (_root, renderIn) => {
  describe.each(Object.entries(dialogs))('inside %s', (_dialog, Dialog) => {
    it.each(Object.entries(popups))('closes only the popup: %s', (_name, popup) =>
      closesPopupThenDialog(popup, Dialog, renderIn),
    );

    it.each(Object.entries(clearable))('clears %s before the dialog gets Escape', (_name, field) =>
      clearsThenCloses(field, Dialog, renderIn),
    );

    it('reaches the dialog right away when the typed text is already erased', async () => {
      const onClose = vi.fn();
      await renderIn(
        <Dialog onClose={onClose}>
          <Reviewers />
        </Dialog>,
      );
      await userEvent.click(combobox('Reviewers'));
      await userEvent.keyboard('A{Backspace}{Escape}');
      await expect.element(listbox()).not.toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();
      await userEvent.keyboard('{Escape}');
      await expect.poll(() => onClose.mock.calls.length).toBe(1);
    });

    it('closes one layer at a time with a Combobox inside a FilterBar editor', async () => {
      const onClose = vi.fn();
      await renderIn(
        <Dialog onClose={onClose}>
          <Bar comboboxEditor />
        </Dialog>,
      );
      await userEvent.click(button(/^Title .*bug$/));
      await userEvent.click(combobox('Owner'));
      await userEvent.keyboard('{ArrowDown}');
      await expect.element(listbox()).toBeVisible();

      await userEvent.keyboard('{Escape}');
      await expect.element(listbox()).not.toBeInTheDocument();
      await expect.element(popupDialog(/^Title/)).toBeVisible();

      await userEvent.keyboard('{Escape}');
      await expect.element(popupDialog(/^Title/)).not.toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();

      await userEvent.keyboard('{Escape}');
      await expect.poll(() => onClose.mock.calls.length).toBe(1);
    });
  });

  // The dialog takes focus on a click on something that isn't focusable, so the popup must keep it.
  it.each(Object.entries(popups).filter(([name]) => /^DateRange|menu$|text editor$/.test(name)))(
    'closes only the popup after a click on its padding: %s',
    async (_name, { ui, opener, popup }) => {
      const onClose = vi.fn();
      await renderIn(<ReactDialog onClose={onClose}>{ui}</ReactDialog>);
      await userEvent.click(opener());
      await userEvent.click(popup(), { position: { x: 5, y: 5 } });
      await userEvent.keyboard('{Escape}');
      await expect.element(popup()).not.toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();
    },
  );
});

// An app rendered into document, as in Next.js, shares that node with the dialog's listener.
it('closes only the popup when the dialog listens on the node React listens on', async () => {
  const container = document.createElement('div');
  document.body.append(container);
  host = container;
  await render(<OwnerSelect />, { container });
  const onKeyDown = vi.fn();
  container.addEventListener('keydown', onKeyDown);
  await userEvent.click(combobox('Owner'));
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(listbox()).toBeVisible();
  onKeyDown.mockClear();
  await userEvent.keyboard('{Escape}');
  await expect.element(listbox()).not.toBeInTheDocument();
  expect(onKeyDown).not.toHaveBeenCalled();
  await userEvent.keyboard('{Escape}');
  expect(onKeyDown).toHaveBeenCalledOnce();
});

describe('Escape in a Radix dialog with the handler from the README', () => {
  it.each(Object.entries(popups))('closes only the popup: %s', (_name, popup) =>
    closesPopupThenDialog(popup, RadixDialog),
  );

  it.each(Object.entries(clearable))('clears %s before the dialog gets Escape', (_name, field) =>
    clearsThenCloses(field, RadixDialog),
  );

  it('closes the popup when the part has its own onKeyDown', () =>
    closesPopupThenDialog(
      { ui: <OwnerSelect onKeyDown={() => {}} />, opener: () => combobox('Owner'), popup: listbox },
      RadixDialog,
    ));
});
