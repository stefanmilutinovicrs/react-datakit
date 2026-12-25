import type { Meta, StoryObj } from '@storybook/react-vite';
import themeCss from '../styles/theme.css?inline';
import { ShadowRoot } from '../test/ShadowRoot';
import { AllComponents } from '../test/showcase';
import muiCss from './fixtures/mui.css?inline';
import { MuiPage } from './fixtures/MuiPage';
import bridgeCss from './mui.css?inline';

// The bridge maps :root, .light and .dark, so in the document it would recolor every other story.
const css = [muiCss, themeCss, bridgeCss].join('\n');

function Themed({ scheme }: { scheme: 'light' | 'dark' }) {
  return (
    <ShadowRoot>
      <style>{css}</style>
      <MuiPage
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
      </MuiPage>
    </ShadowRoot>
  );
}

const meta = {
  title: 'Integrations/MUI',
  parameters: {
    docs: {
      description: {
        component:
          '**Available from 0.6.0.** Every component with MUI’s default colors, through `react-datakit/bridges/mui.css`. The bridge maps the CSS variables of your MUI theme and follows its color scheme, so the Theme and Accent toolbars don’t apply here.',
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
