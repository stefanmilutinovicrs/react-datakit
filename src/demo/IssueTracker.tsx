import { useId, useState } from 'react';
import { Combobox } from 'react-datakit/combobox';
import { FilterBar, filtersToSearchParams } from 'react-datakit/filterbar';
import { MultiSelect } from 'react-datakit/multiselect';
import { Sparkline } from 'react-datakit/sparkline';
import 'react-datakit/styles.css';
import './demo.css';
import {
  defaultFilters,
  fields,
  issues,
  labels,
  matches,
  people,
  priorities,
  statuses,
  type Issue,
  type Label,
  type Person,
} from './issues';
import { useUrlFilters } from './useUrlFilters';

type Theme = 'light' | 'dark' | 'auto';
type Accent = 'indigo' | 'teal' | 'violet' | 'blue';

const themes: Theme[] = ['light', 'dark', 'auto'];
const accents: Accent[] = ['indigo', 'teal', 'violet', 'blue'];

const statusName = Object.fromEntries(statuses.map((s) => [s.id, s.name]));
const priorityName = Object.fromEntries(priorities.map((p) => [p.id, p.name]));
const personName = Object.fromEntries(people.map((p) => [p.id, p.name]));
const created = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const sum = (values: readonly number[]) => values.reduce((total, n) => total + n, 0);
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function Choice<T extends string>(props: {
  legend: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="demo-choice">
      <legend>{props.legend}</legend>
      {props.options.map((option) => (
        <label key={option}>
          <input
            type="radio"
            name={name}
            checked={props.value === option}
            onChange={() => {
              props.onChange(option);
            }}
          />
          {capitalize(option)}
        </label>
      ))}
    </fieldset>
  );
}

function EditPanel({ issue, onChange }: { issue: Issue; onChange: (issue: Issue) => void }) {
  const headingId = useId();
  return (
    <section className="demo-panel" aria-labelledby={headingId}>
      <div>
        <h2 id={headingId}>Edit DK-{issue.id}</h2>
        <p>{issue.title}</p>
      </div>
      <Combobox
        items={people}
        value={people.find((p) => p.id === issue.assignee) ?? null}
        onChange={(person) => {
          onChange({ ...issue, assignee: person?.id ?? null });
        }}
        itemToString={(p) => p?.name ?? ''}
        itemToKey={(p) => p.id}
      >
        <Combobox.Label>Assignee</Combobox.Label>
        <Combobox.Control>
          <Combobox.Input placeholder="Unassigned" />
        </Combobox.Control>
        <Combobox.Popup>
          <Combobox.List>
            {(person: Person) => <Combobox.Option item={person}>{person.name}</Combobox.Option>}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox>
      <MultiSelect
        items={labels}
        value={labels.filter((l) => issue.labels.includes(l.id))}
        onChange={(next) => {
          onChange({ ...issue, labels: next.map((l) => l.id) });
        }}
        itemToString={(l) => l?.id ?? ''}
        itemToKey={(l) => l.id}
        groupBy={(l) => l.group}
      >
        <MultiSelect.Label>Labels</MultiSelect.Label>
        <MultiSelect.Control>
          <MultiSelect.Chips>
            {(label: Label) => (
              <MultiSelect.Chip>
                {label.id}
                <MultiSelect.ChipRemove />
              </MultiSelect.Chip>
            )}
          </MultiSelect.Chips>
          <MultiSelect.Input placeholder="Add labels…" />
        </MultiSelect.Control>
        <MultiSelect.Popup>
          <MultiSelect.List>
            {(label: Label) => <MultiSelect.Option item={label}>{label.id}</MultiSelect.Option>}
          </MultiSelect.List>
        </MultiSelect.Popup>
      </MultiSelect>
    </section>
  );
}

const firstMatch = issues.find((issue) => defaultFilters.every((filter) => matches(issue, filter)));

/** An issue tracker built from every component of the package. */
export function IssueTracker() {
  const [theme, setTheme] = useState<Theme>('auto');
  const [accent, setAccent] = useState<Accent>('indigo');
  const [all, setAll] = useState(issues);
  const [selectedId, setSelectedId] = useState(firstMatch?.id);
  const [filters, setFilters] = useUrlFilters();
  const captionId = useId();

  const rows = all.filter((issue) => filters.every((filter) => matches(issue, filter)));
  const selected = all.find((issue) => issue.id === selectedId);
  const query = filtersToSearchParams(filters, fields).toString();

  return (
    <div className="demo" data-dk-theme={theme === 'auto' ? undefined : theme} data-dk-accent={accent}>
      <header className="demo-header">
        <Choice legend="Theme" options={themes} value={theme} onChange={setTheme} />
        <Choice legend="Accent" options={accents} value={accent} onChange={setAccent} />
      </header>

      <FilterBar fields={fields} value={filters} onChange={setFilters} locale="en-US" />
      <div className="demo-summary">
        <p role="status">
          Showing {rows.length} of {all.length} issues
        </p>
        <p className="demo-query">
          Link to this view: <code>{query ? `?${query}` : 'no filters'}</code>
        </p>
      </div>

      <div className="demo-main">
        <div className="demo-table" role="region" aria-labelledby={captionId} tabIndex={0}>
          <table>
            <caption id={captionId}>Issues</caption>
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Title</th>
                <th scope="col">Status</th>
                <th scope="col">Priority</th>
                <th scope="col">Assignee</th>
                <th scope="col">Labels</th>
                <th scope="col" className="demo-number">
                  Points
                </th>
                <th scope="col">Created</th>
                <th scope="col">Activity (14 days)</th>
                <th scope="col">Comments (14 days)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((issue) => (
                <tr key={issue.id} aria-current={issue.id === selectedId ? 'true' : undefined}>
                  <td className="demo-muted">DK-{issue.id}</td>
                  <td className="demo-title-cell">
                    <button
                      type="button"
                      className="demo-title"
                      onClick={() => {
                        setSelectedId(issue.id);
                      }}
                    >
                      {issue.title}
                    </button>
                  </td>
                  <td>{statusName[issue.status]}</td>
                  <td>{priorityName[issue.priority]}</td>
                  <td className={issue.assignee ? undefined : 'demo-muted'}>
                    {issue.assignee ? personName[issue.assignee] : 'Unassigned'}
                  </td>
                  <td className="demo-labels">
                    {issue.labels.map((label) => (
                      <span key={label} className="demo-label">
                        {label}
                      </span>
                    ))}
                  </td>
                  <td className="demo-number">{issue.estimate}</td>
                  <td>{created.format(new Date(issue.created))}</td>
                  <td>
                    <span className="demo-trend">
                      <span className="demo-number">{sum(issue.activity)}</span>
                      <Sparkline data={issue.activity} decorative>
                        <Sparkline.Area />
                        <Sparkline.Line />
                        <Sparkline.Marker at="max" />
                      </Sparkline>
                    </span>
                  </td>
                  <td>
                    <span className="demo-trend">
                      <span className="demo-number">{sum(issue.comments)}</span>
                      <Sparkline data={issue.comments} decorative xScale="band">
                        <Sparkline.Bars />
                      </Sparkline>
                    </span>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={10}>
                    No issues match these filters.{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setFilters([]);
                      }}
                    >
                      Clear filters
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {selected ? (
          <EditPanel
            key={selected.id}
            issue={selected}
            onChange={(next) => {
              setAll((current) => current.map((issue) => (issue.id === next.id ? next : issue)));
            }}
          />
        ) : (
          <p className="demo-panel demo-muted">Choose an issue's title to edit its assignee and labels.</p>
        )}
      </div>
    </div>
  );
}
