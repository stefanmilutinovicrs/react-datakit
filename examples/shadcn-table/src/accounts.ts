import {
  dateField,
  enumField,
  multiEnumField,
  numberField,
  textField,
  type Filter,
} from 'react-datakit/filterbar/schema';

interface Item {
  id: string;
  name: string;
}

export interface Account {
  id: string;
  name: string;
  status: string;
  plan: string;
  owner?: string;
  /** A calendar day, such as 2027-01-31. */
  renews: string;
  /** Dollars in each of the last 12 months. */
  revenue: number[];
}

const statuses: Item[] = [
  { id: 'active', name: 'Active' },
  { id: 'trial', name: 'Trial' },
  { id: 'at-risk', name: 'At risk' },
  { id: 'churned', name: 'Churned' },
];
const plans: Item[] = [
  { id: 'free', name: 'Free' },
  { id: 'team', name: 'Team' },
  { id: 'enterprise', name: 'Enterprise' },
];
const people: Item[] = [
  { id: 'ana', name: 'Ana Petrović' },
  { id: 'bojan', name: 'Bojan Ilić' },
  { id: 'cvijeta', name: 'Cvijeta Marić' },
  { id: 'elena', name: 'Elena Kim' },
  { id: 'farid', name: 'Farid Haddad' },
];

const names = new Map([...statuses, ...plans, ...people].map((item) => [item.id, item.name]));
export const nameOf = (id: string | undefined) => (id === undefined ? '' : names.get(id));

const itemProps = {
  itemToKey: (item: Item) => item.id,
  itemToString: (item: Item | null) => item?.name ?? '',
};

/** Each key is the id of a column in AccountsTable.tsx. */
export const fields = [
  textField({ key: 'name', label: 'Account' }),
  enumField({ key: 'status', label: 'Status', items: statuses, ...itemProps }),
  enumField({ key: 'plan', label: 'Plan', items: plans, ...itemProps }),
  multiEnumField({ key: 'owner', label: 'Owner', items: people, ...itemProps }),
  numberField({ key: 'mrr', label: 'MRR', min: 0 }),
  dateField({ key: 'renews', label: 'Renews', timeZone: 'UTC' }),
];
export type AccountFilter = Filter<typeof fields>;

/** Two filters on MRR, and one on Plan, whose column is hidden. */
export const startingFilters: AccountFilter[] = [
  { field: 'plan', op: 'isNot', value: 'free' },
  { field: 'mrr', op: 'gte', value: 1000 },
  { field: 'mrr', op: 'lt', value: 9000 },
];

function trend(from: number, to: number, swing: number): number[] {
  return Array.from({ length: 12 }, (_, i) =>
    Math.max(0, Math.round(from + ((to - from) * i) / 11 + swing * Math.sin(i * 1.7))),
  );
}

function account(
  name: string,
  status: string,
  plan: string,
  owner: string | undefined,
  renews: string,
  revenue: number[],
): Account {
  return { id: name, name, status, plan, owner, renews, revenue };
}

export const accounts: Account[] = [
  account('Northwind Robotics', 'active', 'enterprise', 'ana', '2027-11-09', trend(6200, 9400, 420)),
  account('Lumen Health', 'active', 'enterprise', 'elena', '2027-01-29', trend(5100, 7800, 260)),
  account('Harbor & Pine', 'at-risk', 'team', 'bojan', '2026-12-31', trend(4800, 3100, 240)),
  account('Kestrel Labs', 'trial', 'free', undefined, '2027-01-15', trend(0, 640, 40)),
  account('Orchard Analytics', 'active', 'team', 'farid', '2027-05-31', trend(2900, 4200, 310)),
  account('Mirador Travel', 'at-risk', 'team', 'cvijeta', '2027-02-14', trend(3900, 2700, 280)),
  account('Tessera Studio', 'active', 'team', 'elena', '2027-03-12', trend(900, 1900, 120)),
  account('Vantage Freight', 'churned', 'enterprise', undefined, '2026-10-02', trend(2600, 200, 180)),
  account('Sable Finance', 'active', 'enterprise', 'ana', '2027-02-26', trend(7100, 8600, 390)),
  account('Juniper Foods', 'active', 'team', 'bojan', '2027-06-18', trend(1200, 2400, 150)),
  account('Atlas Mapping', 'trial', 'team', undefined, '2027-01-08', trend(200, 1300, 90)),
  account('Bluefin Insurance', 'active', 'enterprise', 'farid', '2027-08-30', trend(8200, 11800, 520)),
  account('Cobalt Security', 'active', 'enterprise', 'cvijeta', '2027-04-22', trend(4400, 6700, 340)),
  account('Dovetail Interiors', 'at-risk', 'team', 'elena', '2027-01-20', trend(2300, 1500, 130)),
  account('Everline Media', 'active', 'team', 'ana', '2027-07-07', trend(1700, 3600, 260)),
  account('Foxglove Pharmacy', 'active', 'team', 'farid', '2027-09-16', trend(3100, 3900, 210)),
  account('Granite Works', 'churned', 'free', undefined, '2026-09-11', trend(500, 0, 60)),
  account('Halcyon Hotels', 'active', 'enterprise', 'bojan', '2027-10-05', trend(5600, 7200, 450)),
  account('Ironwood Legal', 'at-risk', 'team', 'cvijeta', '2027-03-03', trend(2800, 1800, 170)),
  account('Larkspur Schools', 'active', 'free', 'elena', '2027-06-30', trend(300, 850, 50)),
];
