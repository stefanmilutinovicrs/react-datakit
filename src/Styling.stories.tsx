import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import { useCallback, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Combobox } from './combobox';
import { DateRangePicker } from './daterangepicker';
import { FilterBar, dateField, enumField, multiEnumField, numberField, textField } from './filterbar';
import { MultiSelect } from './multiselect';
import { Sparkline } from './sparkline';

interface Item {
  id: string;
  name: string;
}

const people: Item[] = ['Ana Petrović', 'Bojan Ilić', 'Cvijeta Marić', 'Dragan Jovanović'].map((name) => ({
  id: name.split(' ')[0]?.toLowerCase() ?? name,
  name,
}));
const labels: Item[] = ['bug', 'feature', 'frontend', 'design', 'docs'].map((name) => ({ id: name, name }));
const statuses: Item[] = ['Backlog', 'Open', 'In review', 'Done'].map((name) => ({ id: name.toLowerCase(), name }));
const itemProps = { itemToString: (item: Item | null) => item?.name ?? '', itemToKey: (item: Item) => item.id };

const fields = [
  textField({ key: 'title', label: 'Title' }),
  enumField({ key: 'status', label: 'Status', items: statuses, ...itemProps }),
  enumField({ key: 'owner', label: 'Owner', items: people, ...itemProps }),
  multiEnumField({ key: 'labels', label: 'Labels', items: labels, ...itemProps }),
  numberField({ key: 'estimate', label: 'Estimate', integer: true, min: 0 }),
  dateField({ key: 'created', label: 'Created' }),
];

const visits = [31, 34, 29, 38, 45, 52, 48, 57, 63, 55, 49, 44, 41, 47, 50, 46, 43, 48, 52, 49];
const march = { start: new Date('2026-03-10T00:00:00Z'), end: new Date('2026-03-14T23:59:59.999Z') };

// Document styles don't cross a shadow root, so the theme that preview.tsx loads for every
// story stays out of this one, also on a docs page next to themed stories.
function ShadowRoot({ children }: { children: ReactNode }) {
  const [root, setRoot] = useState<ShadowRoot | null>(null);
  const host = useCallback((element: HTMLDivElement | null) => {
    if (element) setRoot(element.shadowRoot ?? element.attachShadow({ mode: 'open' }));
  }, []);
  return (
    <div ref={host} data-testid="no-styles">
      {root && createPortal(children, root)}
    </div>
  );
}

const withShadowRoot: Decorator = (Story) => (
  <ShadowRoot>
    <Story />
  </ShadowRoot>
);

function AllComponents() {
  return (
    <>
      <div>
        <Combobox items={people} defaultValue={people[0]} {...itemProps}>
          <Combobox.Label>Assignee</Combobox.Label>
          <Combobox.Control>
            <Combobox.Input placeholder="Search people…" />
          </Combobox.Control>
          <Combobox.Popup>
            <Combobox.List>{(item: Item) => <Combobox.Option item={item}>{item.name}</Combobox.Option>}</Combobox.List>
            <Combobox.Count>{(count) => (count === 1 ? '1 result' : `${count} results`)}</Combobox.Count>
            <Combobox.Empty>No people found</Combobox.Empty>
          </Combobox.Popup>
        </Combobox>
      </div>
      <div>
        <MultiSelect items={labels} defaultValue={labels.slice(0, 3)} {...itemProps}>
          <MultiSelect.Label>Labels</MultiSelect.Label>
          <MultiSelect.Control>
            <MultiSelect.Chips>
              {(item: Item) => (
                <MultiSelect.Chip>
                  {item.name}
                  <MultiSelect.ChipRemove />
                </MultiSelect.Chip>
              )}
            </MultiSelect.Chips>
            <MultiSelect.ChipsOverflow>{(count) => `+${count} more`}</MultiSelect.ChipsOverflow>
            <MultiSelect.Input placeholder="Add labels…" />
          </MultiSelect.Control>
          <MultiSelect.Popup>
            <MultiSelect.List>
              {(item: Item) => <MultiSelect.Option item={item}>{item.name}</MultiSelect.Option>}
            </MultiSelect.List>
            <MultiSelect.Empty>No labels found</MultiSelect.Empty>
          </MultiSelect.Popup>
        </MultiSelect>
      </div>
      <div>
        <DateRangePicker locale="en-US" timeZone="UTC" defaultValue={march}>
          <DateRangePicker.Label>Period</DateRangePicker.Label>
          <DateRangePicker.Trigger placeholder="Pick a period" />
          <DateRangePicker.Popover>
            <DateRangePicker.Presets aria-label="Presets" />
            <DateRangePicker.PrevMonth />
            <DateRangePicker.NextMonth />
            <DateRangePicker.Months />
          </DateRangePicker.Popover>
        </DateRangePicker>
      </div>
      <FilterBar
        fields={fields}
        defaultValue={[
          { field: 'status', op: 'is', value: 'open' },
          { field: 'title', op: 'contains', value: 'crash' },
        ]}
      />
      <div>
        <Sparkline data={visits} label="Visits" locale="en-US">
          <Sparkline.Area />
          <Sparkline.Line />
          <Sparkline.ReferenceLine value={50} />
          <Sparkline.Marker at="last" />
        </Sparkline>
      </div>
    </>
  );
}

const meta = {
  title: 'Styling',
  decorators: [withShadowRoot],
  parameters: {
    docs: {
      description: {
        component:
          'What you start from when you style everything yourself, for example with Tailwind: every component without `react-datakit/styles.css`. Behavior, keyboard support and ARIA are all there; layout is yours. Popups render in place with no positioning, the calendar grid and its rows are plain blocks, MultiSelect chips stack instead of cutting off at "+N more", and the sparkline is a 96×24 SVG whose marks have no fill or stroke set, so the area is black and the line and markers do not show. Target the parts with `[data-dk-part]` and their state with data attributes.',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const NoStyles: Story = {
  name: 'No styles',
  render: () => <AllComponents />,
};
