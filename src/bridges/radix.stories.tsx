import type { Meta, StoryObj } from '@storybook/react-vite';
import themeCss from '../styles/theme.css?inline';
import { ShadowRoot } from '../test/ShadowRoot';
import { AllComponents } from '../test/showcase';
import radixCss from './fixtures/radix.css?inline';
import { RadixTheme } from './fixtures/RadixTheme';
import bridgeCss from './radix.css?inline';

// The bridge maps .light and .dark, so in the document it could recolor other stories once loaded.
const css = [radixCss, themeCss, bridgeCss].join('\n');

function Themed({ appearance }: { appearance: 'light' | 'dark' }) {
  return (
    <ShadowRoot>
      <style>{css}</style>
      <RadixTheme
        appearance={appearance}
        style={{
          display: 'grid',
          justifyItems: 'start',
          alignContent: 'start',
          gap: 20,
          minHeight: 640,
          padding: 24,
          colorScheme: 'var(--dk-scheme)',
          background: 'var(--color-background)',
          color: 'var(--gray-12)',
        }}
      >
        <AllComponents />
      </RadixTheme>
    </ShadowRoot>
  );
}

const meta = {
  title: 'Integrations/Radix Themes',
  parameters: {
    docs: {
      description: {
        component:
          '**Available from 0.6.0.** Every component with the default colors of Radix Themes, through `react-datakit/bridges/radix.css`. The bridge maps the variables of the nearest `<Theme>` and follows its appearance, so the Theme and Accent toolbars don’t apply here.',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Light: Story = {
  render: () => <Themed appearance="light" />,
};

export const Dark: Story = {
  render: () => <Themed appearance="dark" />,
};
