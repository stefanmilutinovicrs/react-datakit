import { Combobox } from '../combobox';
import { DateRangePicker } from '../daterangepicker';
import { FilterBar, dateField, enumField, multiEnumField, numberField, textField } from '../filterbar';
import { MultiSelect } from '../multiselect';
import { Sparkline } from '../sparkline';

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

export function AssigneeField() {
  return (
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
  );
}

export function LabelsField() {
  return (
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
  );
}

export function PeriodField() {
  return (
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
  );
}

export function IssueFilters() {
  return (
    <FilterBar
      fields={fields}
      defaultValue={[
        { field: 'status', op: 'is', value: 'open' },
        { field: 'title', op: 'contains', value: 'crash' },
      ]}
    />
  );
}

export function VisitsSparkline() {
  return (
    <Sparkline data={visits} label="Visits" locale="en-US">
      <Sparkline.Area />
      <Sparkline.Line />
      <Sparkline.ReferenceLine value={50} />
      <Sparkline.Marker at="last" />
    </Sparkline>
  );
}

/** One of each component, FilterBar first. */
export function AllComponents() {
  return (
    <>
      <IssueFilters />
      <AssigneeField />
      <LabelsField />
      <PeriodField />
      <VisitsSparkline />
    </>
  );
}
