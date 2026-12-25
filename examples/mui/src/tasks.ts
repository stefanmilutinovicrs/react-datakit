import { dateField, enumField, multiEnumField, textField, type Filter } from 'react-datakit/filterbar/schema';

export interface Person {
  id: string;
  name: string;
}

export type Status = 'todo' | 'in-progress' | 'done';

export interface Task {
  id: number;
  title: string;
  status: Status;
  /** A person's id, or null when nobody is assigned. */
  assignee: string | null;
  /** `YYYY-MM-DD`, like `end`. */
  start: string;
  end: string;
}

export const people: Person[] = [
  { id: 'ana', name: 'Ana Petrović' },
  { id: 'bojan', name: 'Bojan Ilić' },
  { id: 'cvijeta', name: 'Cvijeta Marić' },
  { id: 'elena', name: 'Elena Kim' },
  { id: 'farid', name: 'Farid Haddad' },
];

const statuses: { id: Status; name: string }[] = [
  { id: 'todo', name: 'Todo' },
  { id: 'in-progress', name: 'In progress' },
  { id: 'done', name: 'Done' },
];

export const statusName = Object.fromEntries(statuses.map((s) => [s.id, s.name]));
export const personName = Object.fromEntries(people.map((p) => [p.id, p.name]));

const byName = { itemToString: (item: { name: string } | null) => item?.name ?? '' };

export const fields = [
  textField({ key: 'title', label: 'Title' }),
  enumField({ key: 'status', label: 'Status', items: statuses, itemToKey: (s) => s.id, ...byName }),
  multiEnumField({ key: 'assignee', label: 'Assignee', items: people, itemToKey: (p) => p.id, ...byName }),
  dateField({ key: 'start', label: 'Start', timeZone: 'UTC' }),
];
export type TaskFilter = Filter<typeof fields>;

export const initialTasks: Task[] = [
  { id: 1, title: 'Draft the launch plan', status: 'done', assignee: 'ana', start: '2026-10-05', end: '2026-10-09' },
  {
    id: 2,
    title: 'Design the pricing page',
    status: 'done',
    assignee: 'elena',
    start: '2026-10-12',
    end: '2026-10-16',
  },
  {
    id: 3,
    title: 'Build the sign-up form',
    status: 'in-progress',
    assignee: 'bojan',
    start: '2026-10-19',
    end: '2026-10-30',
  },
  {
    id: 4,
    title: 'Translate the emails',
    status: 'in-progress',
    assignee: 'cvijeta',
    start: '2026-10-26',
    end: '2026-11-03',
  },
  { id: 5, title: 'Set up the status page', status: 'todo', assignee: null, start: '2026-11-02', end: '2026-11-04' },
  { id: 6, title: 'Load test the API', status: 'todo', assignee: 'farid', start: '2026-11-09', end: '2026-11-13' },
  { id: 7, title: 'Write the release notes', status: 'todo', assignee: 'ana', start: '2026-11-16', end: '2026-11-17' },
];

function textMatches(text: string, filter: Extract<TaskFilter, { field: 'title' }>): boolean {
  const title = text.toLowerCase();
  const value = filter.value.toLowerCase();
  switch (filter.op) {
    case 'contains':
      return title.includes(value);
    case 'notContains':
      return !title.includes(value);
    case 'is':
      return title === value;
    case 'isNot':
      return title !== value;
  }
}

export function matches(task: Task, filter: TaskFilter): boolean {
  switch (filter.field) {
    case 'title':
      return textMatches(task.title, filter);
    case 'status':
      return (task.status === filter.value) === (filter.op === 'is');
    case 'assignee': {
      const included = task.assignee !== null && filter.value.includes(task.assignee);
      // A task has one assignee, so it has all of the chosen people only when one is chosen.
      if (filter.op === 'isAllOf') return included && filter.value.length === 1;
      return included === (filter.op === 'isAnyOf');
    }
    case 'start': {
      // Both are YYYY-MM-DD, so they compare as strings.
      const inside = task.start >= filter.value.start && task.start <= filter.value.end;
      return inside === (filter.op === 'between');
    }
  }
}
