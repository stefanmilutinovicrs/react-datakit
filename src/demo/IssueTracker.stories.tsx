import type { Meta, StoryObj } from '@storybook/react-vite';
import { IssueTracker } from '../../examples/issue-tracker/src/IssueTracker';

const meta = {
  title: 'Demo',
  component: IssueTracker,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof IssueTracker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: 'Issue tracker',
};
