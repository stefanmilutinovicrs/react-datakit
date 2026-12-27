import type { ComponentProps } from 'react';
import { antdTokens, datakitVars } from './antd';

interface AntdPageProps extends ComponentProps<'div'> {
  scheme: 'light' | 'dark';
  /** The `colorPrimary` that the algorithm gives for the scheme; antd's default blue without it. */
  colorPrimary?: string | undefined;
}

/** The wrapper element of the README recipe, painted as antd's `Layout` and `App` paint the page. */
export function AntdPage({ scheme, colorPrimary, style, ...props }: AntdPageProps) {
  const token = { ...antdTokens[scheme], ...(colorPrimary && { colorPrimary }) };
  return (
    <div
      {...props}
      data-dk-theme={scheme}
      style={{
        ...datakitVars(token, scheme === 'dark'),
        background: token.colorBgLayout,
        color: token.colorText,
        ...style,
      }}
    />
  );
}
