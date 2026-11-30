import {
  dateField,
  enumField,
  multiEnumField,
  numberField,
  textField,
  type Filter,
} from 'react-datakit/filterbar/schema';

export interface Person {
  id: string;
  name: string;
}

export interface Label {
  id: string;
  group: 'Type' | 'Area';
}

export type Status = 'backlog' | 'todo' | 'in-progress' | 'in-review' | 'done';
export type Priority = 'urgent' | 'high' | 'medium' | 'low';

export interface Issue {
  id: number;
  title: string;
  status: Status;
  priority: Priority;
  /** A person's id, or null when nobody is assigned. */
  assignee: string | null;
  labels: string[];
  estimate: number;
  /** `YYYY-MM-DD`. */
  created: string;
  /** Events on each of the last 14 days. */
  activity: number[];
  /** Comments on each of the last 14 days. */
  comments: number[];
}

export const people: Person[] = [
  { id: 'ana', name: 'Ana Petrović' },
  { id: 'bojan', name: 'Bojan Ilić' },
  { id: 'cvijeta', name: 'Cvijeta Marić' },
  { id: 'dragan', name: 'Dragan Jovanović' },
  { id: 'elena', name: 'Elena Kim' },
  { id: 'farid', name: 'Farid Haddad' },
];

export const labels: Label[] = [
  { id: 'bug', group: 'Type' },
  { id: 'feature', group: 'Type' },
  { id: 'docs', group: 'Type' },
  { id: 'frontend', group: 'Area' },
  { id: 'api', group: 'Area' },
  { id: 'design', group: 'Area' },
  { id: 'a11y', group: 'Area' },
  { id: 'performance', group: 'Area' },
];

export const statuses: { id: Status; name: string }[] = [
  { id: 'backlog', name: 'Backlog' },
  { id: 'todo', name: 'Todo' },
  { id: 'in-progress', name: 'In progress' },
  { id: 'in-review', name: 'In review' },
  { id: 'done', name: 'Done' },
];

export const priorities: { id: Priority; name: string }[] = [
  { id: 'urgent', name: 'Urgent' },
  { id: 'high', name: 'High' },
  { id: 'medium', name: 'Medium' },
  { id: 'low', name: 'Low' },
];

const unassigned = { id: 'none', name: 'Unassigned' };
const byName = { itemToString: (item: { name: string } | null) => item?.name ?? '' };

export const fields = [
  textField({ key: 'title', label: 'Title' }),
  enumField({ key: 'status', label: 'Status', items: statuses, itemToKey: (s) => s.id, ...byName }),
  enumField({ key: 'priority', label: 'Priority', items: priorities, itemToKey: (p) => p.id, ...byName }),
  multiEnumField({
    key: 'assignee',
    label: 'Assignee',
    items: [...people, unassigned],
    itemToKey: (p) => p.id,
    ...byName,
  }),
  multiEnumField({
    key: 'labels',
    label: 'Labels',
    items: labels,
    itemToKey: (l) => l.id,
    itemToString: (l) => l?.id ?? '',
    groupBy: (l) => l.group,
  }),
  numberField({ key: 'estimate', label: 'Points', integer: true, min: 0 }),
  dateField({ key: 'created', label: 'Created', timeZone: 'UTC' }),
];
export type IssueFilter = Filter<typeof fields>;

export const defaultFilters: IssueFilter[] = [
  { field: 'status', op: 'isNot', value: 'done' },
  { field: 'labels', op: 'isAnyOf', value: ['frontend', 'a11y'] },
  { field: 'estimate', op: 'lte', value: 5 },
];

const titles = [
  'Checkout button stays disabled after a coupon is removed',
  'Add keyboard shortcuts to the command palette',
  'Invoice PDF cuts off long company names',
  'Date range filter ignores the workspace time zone',
  'Rate limit the public search endpoint',
  'Focus is lost after closing the settings dialog',
  'Document the webhook retry policy',
  'Dashboard charts flicker when the window is resized',
  'Bulk archive for closed projects',
  'Screen reader reads the price twice on product cards',
  'Slow first load on the reports page',
  'Export filtered rows as CSV',
  'Avatar upload accepts files over the size limit',
  'Paginate the audit log API',
  'Dark mode contrast of disabled buttons',
  'Onboarding checklist for new workspaces',
  'Search results jump when images load',
  'Write a migration guide for API v3',
  'Notification emails link to the wrong workspace',
  'Virtualize the members list for large teams',
  'Tooltip covers the input it describes',
  'Show who is viewing a ticket',
  'Retry failed payouts automatically',
  'Skip link is hidden behind the sticky header',
  'Cache exchange rates for an hour',
  'Redesign the empty state of the inbox',
  'Timezone abbreviations missing in Safari',
  'Add SSO login with SAML',
  'Table header misaligned when scrolling sideways',
  'Explain roles and permissions in the docs',
  'Reduce bundle size of the editor',
  'Drag and drop between kanban columns',
  'Error toast disappears before it can be read',
  'Return 404 instead of 500 for unknown projects',
  'Color picker has no text alternative',
  'Weekly digest of assigned issues',
  'Memory leak in the live activity feed',
  'Inline editing of issue titles',
  'Mobile menu traps focus after it closes',
  'Add usage examples to the SDK reference',
];

// A fixed seed, so every run, test and screenshot gets the same issues.
function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const next = random(20261129);
const pick = <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)] as T;
const day = 86_400_000;
const firstDay = Date.UTC(2026, 8, 1);

function series(done: boolean, peak: number): number[] {
  let level = next() * peak;
  return Array.from({ length: 14 }, (_, i) => {
    level = Math.max(0, level + (next() - 0.45) * peak * 0.6);
    const fade = done && i > 7 ? 0.3 : 1;
    return Math.round(level * fade);
  });
}

export const issues: Issue[] = titles.map((title, i) => {
  const status = pick<Status>(['backlog', 'todo', 'todo', 'in-progress', 'in-progress', 'in-review', 'done']);
  const areas = labels.filter((l) => l.group === 'Area');
  const area = pick(areas).id;
  const second = next() < 0.4 ? pick(areas).id : area;
  const done = status === 'done';
  return {
    id: 101 + i,
    title,
    status,
    priority: pick<Priority>(['urgent', 'high', 'high', 'medium', 'medium', 'medium', 'low']),
    assignee: next() < 0.12 ? null : pick(people).id,
    labels: [...new Set([pick(['bug', 'bug', 'feature', 'docs']), area, second])],
    estimate: pick([1, 2, 3, 3, 5, 5, 8, 13]),
    created: new Date(firstDay + (i * 2 + Math.floor(next() * 2)) * day).toISOString().slice(0, 10),
    activity: series(done, 12),
    comments: series(done, 4),
  };
});

function textMatches(text: string, filter: Extract<IssueFilter, { field: 'title' }>): boolean {
  const has = text.toLowerCase().includes(filter.value.toLowerCase());
  const same = text.toLowerCase() === filter.value.toLowerCase();
  switch (filter.op) {
    case 'contains':
      return has;
    case 'notContains':
      return !has;
    case 'is':
      return same;
    case 'isNot':
      return !same;
  }
}

function enumMatches(key: string, filter: Extract<IssueFilter, { field: 'status' | 'priority' }>): boolean {
  return filter.op === 'is' ? key === filter.value : key !== filter.value;
}

function listMatches(keys: readonly string[], filter: Extract<IssueFilter, { field: 'assignee' | 'labels' }>): boolean {
  switch (filter.op) {
    case 'isAnyOf':
      return filter.value.some((key) => keys.includes(key));
    case 'isNoneOf':
      return !filter.value.some((key) => keys.includes(key));
    case 'isAllOf':
      return filter.value.every((key) => keys.includes(key));
  }
}

function numberMatches(n: number, filter: Extract<IssueFilter, { field: 'estimate' }>): boolean {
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

export function matches(issue: Issue, filter: IssueFilter): boolean {
  switch (filter.field) {
    case 'title':
      return textMatches(issue.title, filter);
    case 'status':
      return enumMatches(issue.status, filter);
    case 'priority':
      return enumMatches(issue.priority, filter);
    case 'assignee':
      return listMatches([issue.assignee ?? unassigned.id], filter);
    case 'labels':
      return listMatches(issue.labels, filter);
    case 'estimate':
      return numberMatches(issue.estimate, filter);
    case 'created': {
      // Both are YYYY-MM-DD, so they compare as strings.
      const inside = issue.created >= filter.value.start && issue.created <= filter.value.end;
      return filter.op === 'between' ? inside : !inside;
    }
  }
}
