import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import FormControlLabel from '@mui/material/FormControlLabel';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import { useColorScheme } from '@mui/material/styles';
import Switch from '@mui/material/Switch';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { FilterBar } from 'react-datakit/filterbar';
import { TaskDialog } from './TaskDialog';
import { fields, initialTasks, matches, personName, statusName, type Task, type TaskFilter } from './tasks';

const shortDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const schedule = (task: Task) => shortDay.formatRange(new Date(task.start), new Date(task.end));

function DarkModeSwitch() {
  const { mode, systemMode, setMode } = useColorScheme();
  return (
    <FormControlLabel
      control={
        <Switch
          checked={(mode === 'system' ? systemMode : mode) === 'dark'}
          onChange={(event) => {
            setMode(event.target.checked ? 'dark' : 'light');
          }}
        />
      }
      label="Dark mode"
    />
  );
}

export function App() {
  const [tasks, setTasks] = useState(initialTasks);
  const [filters, setFilters] = useState<readonly TaskFilter[]>([{ field: 'status', op: 'isNot', value: 'done' }]);
  // The task stays while the dialog fades out; `openings` gives each opening fresh fields.
  const [edited, setEdited] = useState<Task | null>(null);
  const [open, setOpen] = useState(false);
  const [openings, setOpenings] = useState(0);

  const rows = tasks.filter((task) => filters.every((filter) => matches(task, filter)));
  const close = () => {
    setOpen(false);
  };

  return (
    <Container component="main" sx={{ py: 4 }}>
      <Stack spacing={2}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h5" component="h1">
            Launch tasks
          </Typography>
          <DarkModeSwitch />
        </Stack>
        <FilterBar fields={fields} value={filters} onChange={setFilters} locale="en-US" />
        <Typography role="status" variant="body2">
          Showing {rows.length} of {tasks.length} tasks
        </Typography>
        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Tasks">
            <TableHead>
              <TableRow>
                <TableCell>Title</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Assignee</TableCell>
                <TableCell>Schedule</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((task) => (
                <TableRow key={task.id} hover>
                  <TableCell>{task.title}</TableCell>
                  <TableCell>{statusName[task.status]}</TableCell>
                  <TableCell>{task.assignee ? personName[task.assignee] : 'Unassigned'}</TableCell>
                  <TableCell>{schedule(task)}</TableCell>
                  <TableCell>
                    <Button
                      size="small"
                      aria-label={`Edit ${task.title}`}
                      onClick={() => {
                        setEdited(task);
                        setOpenings((n) => n + 1);
                        setOpen(true);
                      }}
                    >
                      Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Stack>
      {edited && (
        <TaskDialog
          key={openings}
          task={edited}
          open={open}
          onClose={close}
          onSave={(next) => {
            setTasks((current) => current.map((task) => (task.id === next.id ? next : task)));
            close();
          }}
        />
      )}
    </Container>
  );
}
