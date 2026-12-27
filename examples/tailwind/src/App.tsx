import { useEffect, useState } from 'react';
import {
  fields,
  initialAccounts,
  itemProps,
  matches,
  people,
  personName,
  statusName,
  tagName,
  tags,
  type Account,
  type AccountFilter,
  type Status,
} from './accounts';
import { ComboboxField } from './components/ComboboxField';
import { DateRangeField } from './components/DateRangeField';
import { MultiSelectField } from './components/MultiSelectField';
import { StyledFilterBar } from './components/StyledFilterBar';
import { TrendSparkline } from './components/TrendSparkline';

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const whole = new Intl.NumberFormat('en-US');

const statusDot: Record<Status, string> = {
  active: 'bg-emerald-500',
  trial: 'bg-sky-500',
  'at-risk': 'bg-amber-500',
  churned: 'bg-stone-400',
};

const card = 'rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-stone-900';
const muted = 'text-stone-600 dark:text-stone-400';

const totals = (series: number[][]) =>
  Array.from({ length: 12 }, (_, i) => series.reduce((sum, values) => sum + (values[i] ?? 0), 0));

function Stat({
  title,
  data,
  format,
  bars = false,
}: {
  title: string;
  data: number[];
  format: Intl.NumberFormat;
  bars?: boolean;
}) {
  return (
    <section className={`${card} grid grid-cols-2 items-end gap-4 p-4`}>
      <div>
        <h2 className={`text-sm ${muted}`}>{title}</h2>
        <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{format.format(data.at(-1) ?? 0)}</p>
      </div>
      <TrendSparkline data={data} label={title} size="card" bars={bars} />
    </section>
  );
}

function EditPanel({ account, onChange }: { account: Account; onChange: (account: Account) => void }) {
  return (
    <section aria-labelledby="edit-heading" className={`${card} flex flex-col gap-4 p-4`}>
      <div>
        <h2 id="edit-heading" className="font-semibold">
          {account.name}
        </h2>
        <p className={`text-sm ${muted}`}>Changes show in the table right away.</p>
      </div>
      <ComboboxField
        label="Owner"
        placeholder="Unassigned"
        empty="No people found"
        items={people}
        value={people.find((person) => person.id === account.owner) ?? null}
        onChange={(person) => {
          onChange({ ...account, owner: person?.id ?? null });
        }}
        {...itemProps}
      />
      <DateRangeField
        label="Contract"
        placeholder="No contract"
        locale="en-US"
        timeZone="UTC"
        value={account.contract}
        onChange={(contract) => {
          onChange({ ...account, contract });
        }}
      />
      <MultiSelectField
        label="Tags"
        placeholder="Add tags…"
        empty="No tags found"
        items={tags}
        value={tags.filter((tag) => account.tags.includes(tag.id))}
        onChange={(next) => {
          onChange({ ...account, tags: next.map((tag) => tag.id) });
        }}
        {...itemProps}
      />
    </section>
  );
}

export function App() {
  const [dark, setDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  const [accounts, setAccounts] = useState(initialAccounts);
  const [selectedId, setSelectedId] = useState('northwind');
  const [filters, setFilters] = useState<readonly AccountFilter[]>([
    { field: 'status', op: 'isNot', value: 'churned' },
    { field: 'revenue', op: 'gte', value: 500 },
  ]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const rows = accounts.filter((account) => filters.every((filter) => matches(account, filter)));
  const selected = accounts.find((account) => account.id === selectedId);

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-8">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Accounts</h1>
          <p role="status" className={`mt-1 text-sm ${muted}`}>
            Showing {rows.length} of {accounts.length} accounts
          </p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            role="switch"
            checked={dark}
            onChange={(event) => {
              setDark(event.currentTarget.checked);
            }}
            className="h-5 w-9 cursor-pointer appearance-none rounded-full bg-stone-500 p-0.5 before:block before:size-4 before:rounded-full before:bg-white before:transition-transform checked:bg-teal-700 checked:before:translate-x-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 motion-reduce:before:transition-none dark:focus-visible:outline-teal-400 forced-colors:border forced-colors:before:bg-[CanvasText]"
          />
          Dark mode
        </label>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Stat title="Monthly revenue" data={totals(rows.map((account) => account.revenue))} format={dollars} />
        <Stat title="Weekly users" data={totals(rows.map((account) => account.users))} format={whole} bars />
        <Stat
          title="Revenue at risk"
          data={totals(rows.filter((account) => account.status === 'at-risk').map((account) => account.revenue))}
          format={dollars}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label="Account list" className={card}>
          <div className="border-b border-stone-200 p-3 dark:border-stone-800">
            <StyledFilterBar fields={fields} value={filters} onChange={setFilters} locale="en-US" />
          </div>
          <div className="relative overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Accounts</caption>
              <thead className={`text-xs ${muted}`}>
                <tr>
                  <th className="px-4 py-2.5 font-medium">Account</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Owner</th>
                  <th className="px-4 py-2.5 font-medium">Tags</th>
                  <th className="px-4 py-2.5 text-right font-medium">Revenue</th>
                  <th className="px-4 py-2.5 font-medium">12 months</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((account) => (
                  <tr
                    key={account.id}
                    className="border-t border-stone-100 has-[[aria-pressed=true]]:bg-teal-50/60 dark:border-stone-800 dark:has-[[aria-pressed=true]]:bg-teal-400/10"
                  >
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        aria-pressed={account.id === selectedId}
                        onClick={() => {
                          setSelectedId(account.id);
                        }}
                        className="cursor-pointer rounded font-medium whitespace-nowrap underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-400"
                      >
                        {account.name}
                      </button>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={`mr-2 inline-block size-2 rounded-full forced-colors:border ${statusDot[account.status]}`}
                      />
                      {statusName[account.status]}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {account.owner ? personName[account.owner] : <span className={muted}>Unassigned</span>}
                    </td>
                    <td className="px-4 py-2.5">
                      <ul className="flex gap-1">
                        {account.tags.slice(0, 2).map((tag) => (
                          <li
                            key={tag}
                            className="rounded-md bg-stone-100 px-1.5 py-0.5 text-xs whitespace-nowrap text-stone-700 dark:bg-stone-800 dark:text-stone-300"
                          >
                            {tagName[tag]}
                          </li>
                        ))}
                        {account.tags.length > 2 && (
                          <li className={`px-0.5 py-0.5 text-xs whitespace-nowrap ${muted}`}>
                            +{account.tags.length - 2}
                          </li>
                        )}
                      </ul>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {dollars.format(account.revenue.at(-1) ?? 0)}
                    </td>
                    <td className="px-4 py-2.5">
                      <TrendSparkline data={account.revenue} label={`${account.name} revenue`} size="cell" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && (
              <p className={`px-4 py-10 text-center text-sm ${muted}`}>No accounts match these filters.</p>
            )}
          </div>
        </section>
        {selected && (
          <EditPanel
            key={selected.id}
            account={selected}
            onChange={(next) => {
              setAccounts((current) => current.map((account) => (account.id === next.id ? next : account)));
            }}
          />
        )}
      </div>
    </main>
  );
}
