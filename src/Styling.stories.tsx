import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import { ShadowRoot } from './test/ShadowRoot';
import { AssigneeField, IssueFilters, LabelsField, PeriodField, VisitsSparkline } from './test/showcase';

// Document styles don't cross a shadow root, so the theme that preview.tsx loads for every
// story stays out of this one, also on a docs page next to themed stories.
const withShadowRoot: Decorator = (Story) => (
  <ShadowRoot data-testid="no-styles">
    <Story />
  </ShadowRoot>
);

function AllComponents() {
  return (
    <>
      <div>
        <AssigneeField />
      </div>
      <div>
        <LabelsField />
      </div>
      <div>
        <PeriodField />
      </div>
      <IssueFilters />
      <div>
        <VisitsSparkline />
      </div>
    </>
  );
}

const meta = {
  title: 'Styling',
  decorators: [withShadowRoot],
  parameters: {
    docs: {
      description: {
        component:
          'What you start from when you style everything yourself, for example with Tailwind: every component without `react-datakit/styles.css`. Behavior, keyboard support and ARIA are all there; layout is yours. Popups render in place with no positioning, the calendar grid and its rows are plain blocks, MultiSelect chips stack instead of cutting off at "+N more", and the sparkline is a 96×24 SVG whose marks have no fill or stroke set, so the area is black and the line and markers do not show. Target the parts with `[data-dk-part]` and their state with data attributes.',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const NoStyles: Story = {
  name: 'No styles',
  render: () => <AllComponents />,
};
