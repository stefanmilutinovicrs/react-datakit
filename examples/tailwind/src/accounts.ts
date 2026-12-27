import { enumField, multiEnumField, numberField, textField, type Filter } from 'react-datakit/filterbar/schema';

export interface Item {
  id: string;
  name: string;
}

export type Status = 'active' | 'trial' | 'at-risk' | 'churned';

export interface Account {
  id: string;
  name: string;
  status: Status;
  /** A person's id, or null when nobody owns the account. */
  owner: string | null;
  tags: string[];
  contract: { start: Date; end: Date } | null;
  /** Dollars in each of the last 12 months. */
  revenue: number[];
  /** Active users in each of the last 12 weeks. */
  users: number[];
}

export const people: Item[] = [
  { id: 'ana', name: 'Ana Petrović' },
  { id: 'bojan', name: 'Bojan Ilić' },
  { id: 'cvijeta', name: 'Cvijeta Marić' },
  { id: 'dragan', name: 'Dragan Jovanović' },
  { id: 'elena', name: 'Elena Kim' },
  { id: 'farid', name: 'Farid Haddad' },
];

export const tags: Item[] = [
  { id: 'enterprise', name: 'Enterprise' },
  { id: 'startup', name: 'Startup' },
  { id: 'annual', name: 'Annual plan' },
  { id: 'priority', name: 'Priority support' },
  { id: 'sso', name: 'SSO' },
  { id: 'api', name: 'API' },
  { id: 'beta', name: 'Beta program' },
];

const statuses: { id: Status; name: string }[] = [
  { id: 'active', name: 'Active' },
  { id: 'trial', name: 'Trial' },
  { id: 'at-risk', name: 'At risk' },
  { id: 'churned', name: 'Churned' },
];

export const itemProps = {
  itemToKey: (item: Item) => item.id,
  itemToString: (item: Item | null) => item?.name ?? '',
};

const nameById = (items: Item[]) => Object.fromEntries(items.map((item) => [item.id, item.name]));
export const statusName = nameById(statuses);
export const personName = nameById(people);
export const tagName = nameById(tags);

export const fields = [
  textField({ key: 'name', label: 'Account' }),
  enumField({ key: 'status', label: 'Status', items: statuses, ...itemProps }),
  multiEnumField({ key: 'owner', label: 'Owner', items: people, ...itemProps }),
  multiEnumField({ key: 'tags', label: 'Tags', items: tags, ...itemProps }),
  numberField({ key: 'revenue', label: 'Revenue', min: 0 }),
];
export type AccountFilter = Filter<typeof fields>;

const day = (text: string, time = '00:00:00') => new Date(`${text}T${time}Z`);
const contract = (start: string, end: string) => ({ start: day(start), end: day(end, '23:59:59.999') });

function trend(from: number, to: number, swing: number, step: number): number[] {
  return Array.from({ length: 12 }, (_, i) =>
    Math.max(0, Math.round(from + ((to - from) * i) / 11 + swing * Math.sin(i * step))),
  );
}

export const initialAccounts: Account[] = [
  {
    id: 'northwind',
    name: 'Northwind Robotics',
    status: 'active',
    owner: 'ana',
    tags: ['enterprise', 'annual', 'priority', 'sso'],
    contract: contract('2026-11-09', '2026-12-18'),
    revenue: trend(6200, 9400, 420, 1.3),
    users: trend(210, 348, 24, 1.9),
  },
  {
    id: 'lumen',
    name: 'Lumen Health',
    status: 'active',
    owner: 'elena',
    tags: ['enterprise', 'sso'],
    contract: contract('2026-02-02', '2027-01-29'),
    revenue: trend(5100, 7800, 260, 2.1),
    users: trend(160, 232, 18, 1.4),
  },
  {
    id: 'harbor',
    name: 'Harbor & Pine',
    status: 'at-risk',
    owner: 'bojan',
    tags: ['annual'],
    contract: contract('2026-01-12', '2026-12-31'),
    revenue: trend(4800, 3100, 240, 1.7),
    users: trend(140, 62, 12, 2.2),
  },
  {
    id: 'kestrel',
    name: 'Kestrel Labs',
    status: 'trial',
    owner: null,
    tags: ['startup', 'beta'],
    contract: null,
    revenue: trend(0, 640, 40, 1.1),
    users: trend(4, 38, 4, 1.6),
  },
  {
    id: 'orchard',
    name: 'Orchard Analytics',
    status: 'active',
    owner: 'farid',
    tags: ['api', 'annual'],
    contract: contract('2026-06-01', '2027-05-31'),
    revenue: trend(2900, 4200, 310, 2.4),
    users: trend(88, 131, 14, 1.2),
  },
  {
    id: 'mirador',
    name: 'Mirador Travel',
    status: 'at-risk',
    owner: 'cvijeta',
    tags: ['priority'],
    contract: contract('2026-04-06', '2026-12-31'),
    revenue: trend(3900, 2700, 280, 1.5),
    users: trend(118, 71, 15, 2.6),
  },
  {
    id: 'tessera',
    name: 'Tessera Studio',
    status: 'active',
    owner: 'elena',
    tags: ['startup', 'api'],
    contract: contract('2026-09-14', '2027-03-12'),
    revenue: trend(900, 1900, 120, 1.8),
    users: trend(22, 57, 6, 1.3),
  },
  {
    id: 'vantage',
    name: 'Vantage Freight',
    status: 'churned',
    owner: 'dragan',
    tags: ['annual'],
    contract: contract('2025-10-06', '2026-10-02'),
    revenue: trend(2600, 200, 180, 2.3),
    users: trend(74, 3, 7, 1.7),
  },
  {
    id: 'sable',
    name: 'Sable Finance',
    status: 'active',
    owner: 'ana',
    tags: ['enterprise', 'sso', 'priority'],
    contract: contract('2026-03-02', '2027-02-26'),
    revenue: trend(7100, 8600, 390, 1.6),
    users: trend(190, 254, 20, 2),
  },
];

function nameMatches(name: string, filter: Extract<AccountFilter, { field: 'name' }>): boolean {
  const text = name.toLowerCase();
  const value = filter.value.toLowerCase();
  switch (filter.op) {
    case 'contains':
      return text.includes(value);
    case 'notContains':
      return !text.includes(value);
    case 'is':
      return text === value;
    case 'isNot':
      return text !== value;
  }
}

function listMatches(keys: readonly string[], filter: Extract<AccountFilter, { field: 'owner' | 'tags' }>): boolean {
  if (filter.op === 'isAllOf') return filter.value.every((key) => keys.includes(key));
  return filter.value.some((key) => keys.includes(key)) === (filter.op === 'isAnyOf');
}

function numberMatches(n: number, filter: Extract<AccountFilter, { field: 'revenue' }>): boolean {
  switch (filter.op) {
    case 'eq':
      return n === filter.value;
    case 'neq':
      return n !== filter.value;
    case 'gt':
      return n > filter.value;
    case 'gte':
      return n >= filter.value;
    case 'lt':
      return n < filter.value;
    case 'lte':
      return n <= filter.value;
    case 'between':
      return n >= filter.value[0] && n <= filter.value[1];
  }
}

export function matches(account: Account, filter: AccountFilter): boolean {
  switch (filter.field) {
    case 'name':
      return nameMatches(account.name, filter);
    case 'status':
      return (account.status === filter.value) === (filter.op === 'is');
    case 'owner':
      return listMatches(account.owner === null ? [] : [account.owner], filter);
    case 'tags':
      return listMatches(account.tags, filter);
    case 'revenue':
      return numberMatches(account.revenue.at(-1) ?? 0, filter);
  }
}
