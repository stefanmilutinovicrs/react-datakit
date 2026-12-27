import { App as AntdApp, Button, ConfigProvider, Flex, Layout, Switch, Table, theme, Typography } from 'antd';
import { useState } from 'react';
import { FilterBar } from 'react-datakit/filterbar';
import { DatakitTheme } from './DatakitTheme';
import { TaskModal } from './TaskModal';
import { fields, initialTasks, matches, personName, statusName, type Task, type TaskFilter } from './tasks';

const shortDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const schedule = (task: Task) => shortDay.formatRange(new Date(task.start), new Date(task.end));

export function App() {
  const [dark, setDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  const [tasks, setTasks] = useState(initialTasks);
  const [filters, setFilters] = useState<readonly TaskFilter[]>([{ field: 'status', op: 'isNot', value: 'done' }]);
  // The task stays while the modal fades out; `openings` gives each opening fresh fields.
  const [edited, setEdited] = useState<Task | null>(null);
  const [open, setOpen] = useState(false);
  const [openings, setOpenings] = useState(0);

  const rows = tasks.filter((task) => filters.every((filter) => matches(task, filter)));
  const close = () => {
    setOpen(false);
  };

  return (
    <ConfigProvider
      theme={{
        algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: { colorPrimary: '#d6336c' },
      }}
    >
      <AntdApp>
        <DatakitTheme dark={dark}>
          <Layout style={{ minHeight: '100vh' }}>
            <Layout.Content style={{ width: '100%', maxWidth: 1100, margin: '0 auto', padding: 32 }}>
              <Flex vertical gap="middle">
                <Flex justify="space-between" align="center">
                  <Typography.Title level={1} style={{ margin: 0, fontSize: 24 }}>
                    Launch tasks
                  </Typography.Title>
                  <Flex component="label" gap="small" align="center">
                    <Switch checked={dark} onChange={setDark} />
                    Dark mode
                  </Flex>
                </Flex>
                <FilterBar fields={fields} value={filters} onChange={setFilters} locale="en-US" />
                <Typography.Text role="status">
                  Showing {rows.length} of {tasks.length} tasks
                </Typography.Text>
                <Table<Task>
                  aria-label="Tasks"
                  rowKey="id"
                  dataSource={rows}
                  pagination={false}
                  columns={[
                    { title: 'Title', dataIndex: 'title' },
                    { title: 'Status', render: (_, task) => statusName[task.status] },
                    {
                      title: 'Assignee',
                      render: (_, task) => (task.assignee ? personName[task.assignee] : 'Unassigned'),
                    },
                    { title: 'Schedule', render: (_, task) => schedule(task) },
                    {
                      title: 'Actions',
                      render: (_, task) => (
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
                      ),
                    },
                  ]}
                />
              </Flex>
            </Layout.Content>
          </Layout>
        </DatakitTheme>
        {edited && (
          <TaskModal
            key={openings}
            dark={dark}
            task={edited}
            open={open}
            onClose={close}
            onSave={(next) => {
              setTasks((current) => current.map((task) => (task.id === next.id ? next : task)));
              close();
            }}
          />
        )}
      </AntdApp>
    </ConfigProvider>
  );
}
