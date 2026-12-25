import type { Meta, StoryObj } from '@storybook/react-vite';
import themeCss from '../styles/theme.css?inline';
import { ShadowRoot } from '../test/ShadowRoot';
import { AssigneeField, IssueFilters, LabelsField, PeriodField, VisitsSparkline } from '../test/showcase';
import shadcnCss from './fixtures/shadcn.css?inline';
import bridgeCss from './shadcn.css?inline';

// The bridge maps :root, so in the document it would recolor every other story once loaded.
const css = [shadcnCss, themeCss, bridgeCss].join('\n');

function AllComponents({ scheme }: { scheme: 'light' | 'dark' }) {
  return (
    <ShadowRoot>
      <style>{css}</style>
      <div
        className={scheme}
        style={{
          display: 'grid',
          justifyItems: 'start',
          alignContent: 'start',
          gap: 20,
          minHeight: 640,
          padding: 24,
          colorScheme: 'var(--dk-scheme)',
          background: 'var(--background)',
          color: 'var(--foreground)',
        }}
      >
        <IssueFilters />
        <AssigneeField />
        <LabelsField />
        <PeriodField />
        <VisitsSparkline />
      </div>
    </ShadowRoot>
  );
}

const meta = {
  title: 'Integrations/shadcn',
  parameters: {
    docs: {
      description: {
        component:
          "**Available from 0.6.0.** Every component with the default colors of shadcn/ui, through `react-datakit/bridges/shadcn.css`. The bridge maps shadcn's variables to the theme's and follows its `.dark` class, so the Theme and Accent toolbars don't apply here.",
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Light: Story = {
  render: () => <AllComponents scheme="light" />,
};

export const Dark: Story = {
  render: () => <AllComponents scheme="dark" />,
};
