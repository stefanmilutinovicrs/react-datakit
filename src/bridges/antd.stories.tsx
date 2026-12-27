import type { Meta, StoryObj } from '@storybook/react-vite';
import { AllComponents } from '../test/showcase';
import { AntdPage } from './fixtures/AntdPage';

function Themed({ scheme }: { scheme: 'light' | 'dark' }) {
  return (
    <AntdPage
      scheme={scheme}
      style={{
        display: 'grid',
        justifyItems: 'start',
        alignContent: 'start',
        gap: 20,
        minHeight: 640,
        padding: 24,
      }}
    >
      <AllComponents />
    </AntdPage>
  );
}

const meta = {
  title: 'Integrations/Ant Design',
  parameters: {
    docs: {
      description: {
        component:
          'Every component with Ant Design’s default colors, through the `theme.useToken()` recipe in the README. The recipe sets the colors and the scheme on a wrapper element, so the Theme and Accent toolbars don’t apply here.',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Light: Story = {
  render: () => <Themed scheme="light" />,
};

export const Dark: Story = {
  render: () => <Themed scheme="dark" />,
};
