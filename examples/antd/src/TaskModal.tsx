import { Flex, Modal } from 'antd';
import { useState } from 'react';
import { Combobox } from 'react-datakit/combobox';
import { DateRangePicker } from 'react-datakit/daterangepicker';
import { DatakitTheme } from './DatakitTheme';
import { people, type Person, type Task } from './tasks';

function AssigneeField({ value, onChange }: { value: string | null; onChange: (value: string | null) => void }) {
  return (
    <Combobox
      items={people}
      value={people.find((p) => p.id === value) ?? null}
      onChange={(person) => {
        onChange(person?.id ?? null);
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
        <Combobox.Empty>No people found</Combobox.Empty>
      </Combobox.Popup>
    </Combobox>
  );
}

const day = (date: Date) => date.toISOString().slice(0, 10);

interface TaskModalProps {
  dark: boolean;
  task: Task;
  open: boolean;
  onClose: () => void;
  onSave: (task: Task) => void;
}

export function TaskModal({ dark, task, open, onClose, onSave }: TaskModalProps) {
  const [assignee, setAssignee] = useState(task.assignee);
  const [period, setPeriod] = useState({
    start: new Date(`${task.start}T00:00:00Z`),
    end: new Date(`${task.end}T23:59:59.999Z`),
  });

  return (
    <Modal
      title={task.title}
      open={open}
      okText="Save"
      onCancel={onClose}
      onOk={() => {
        onSave({ ...task, assignee, start: day(period.start), end: day(period.end) });
      }}
    >
      {/* The modal renders at the end of <body>, outside the wrapper around the page. */}
      <DatakitTheme dark={dark}>
        <Flex vertical gap="middle">
          <AssigneeField value={assignee} onChange={setAssignee} />
          <DateRangePicker
            value={period}
            onChange={(next) => {
              if (next) setPeriod(next);
            }}
            locale="en-US"
            timeZone="UTC"
          >
            <DateRangePicker.Label>Schedule</DateRangePicker.Label>
            <DateRangePicker.Trigger />
            <DateRangePicker.Popover>
              <DateRangePicker.PrevMonth />
              <DateRangePicker.NextMonth />
              <DateRangePicker.Months />
            </DateRangePicker.Popover>
          </DateRangePicker>
        </Flex>
      </DatakitTheme>
    </Modal>
  );
}
