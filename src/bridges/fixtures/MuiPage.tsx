import type { ComponentProps } from 'react';

interface MuiPageProps extends ComponentProps<'div'> {
  scheme: 'light' | 'dark';
}

/** An element with MUI's `class` color scheme selector, painted as `CssBaseline` paints the page. */
export function MuiPage({ scheme, style, ...props }: MuiPageProps) {
  return (
    <div
      {...props}
      className={scheme}
      style={{
        background: 'var(--mui-palette-background-default)',
        color: 'var(--mui-palette-text-primary)',
        ...style,
      }}
    />
  );
}
