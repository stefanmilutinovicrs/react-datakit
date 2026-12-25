import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import InputBase from '@mui/material/InputBase';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import { useId, useState } from 'react';
import { Combobox } from 'react-datakit/combobox';
import { DateRangePicker } from 'react-datakit/daterangepicker';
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
        <Combobox.Input
          placeholder="Unassigned"
          render={({ ref, ...props }) => (
            <InputBase
              fullWidth
              inputRef={ref}
              slotProps={{ input: props }}
              // MUI fades the placeholder, which leaves it with too little contrast.
              sx={{ font: 'inherit', '& input::placeholder': { color: 'text.secondary', opacity: 1 } }}
            />
          )}
        />
      </Combobox.Control>
      <Combobox.Popup>
        <Combobox.List
          // MenuItem throws outside a MenuList. The spread keeps role="listbox" instead of "menu".
          render={({ ref, ...props }) => <MenuList ref={ref} component="div" disablePadding {...props} />}
        >
          {(person: Person) => (
            <Combobox.Option
              item={person}
              // The spread comes last, so role="option" replaces MenuItem's own role="menuitem".
              render={({ ref, ...props }, { highlighted, selected, disabled }) => (
                <MenuItem
                  ref={ref}
                  component="div"
                  tabIndex={-1}
                  selected={selected}
                  disabled={disabled}
                  className={highlighted ? 'Mui-focusVisible' : undefined}
                  {...props}
                />
              )}
            >
              {person.name}
            </Combobox.Option>
          )}
        </Combobox.List>
        <Combobox.Empty>No people found</Combobox.Empty>
      </Combobox.Popup>
    </Combobox>
  );
}

const day = (date: Date) => date.toISOString().slice(0, 10);

interface TaskDialogProps {
  task: Task;
  open: boolean;
  onClose: () => void;
  onSave: (task: Task) => void;
}

export function TaskDialog({ task, open, onClose, onSave }: TaskDialogProps) {
  const titleId = useId();
  const [assignee, setAssignee] = useState(task.assignee);
  const [period, setPeriod] = useState({
    start: new Date(`${task.start}T00:00:00Z`),
    end: new Date(`${task.end}T23:59:59.999Z`),
  });

  return (
    <Dialog
      open={open}
      // Escape that closed the Combobox popup is default-prevented; only the next one closes the dialog.
      onClose={(event: Event | React.SyntheticEvent) => {
        if (!event.defaultPrevented) onClose();
      }}
      aria-labelledby={titleId}
      // The popups may be taller than the dialog, which would cut them off.
      slotProps={{ paper: { sx: { overflow: 'visible' } } }}
    >
      <DialogTitle id={titleId}>{task.title}</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2, overflow: 'visible' }}>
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
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          onClick={() => {
            onSave({ ...task, assignee, start: day(period.start), end: day(period.end) });
          }}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
