import { theme } from 'antd';
import type { CSSProperties, ReactNode } from 'react';

export function DatakitTheme({ dark, children }: { dark: boolean; children: ReactNode }) {
  const { token } = theme.useToken();
  const style = {
    '--dk-background': token.colorBgLayout,
    '--dk-surface': token.colorBgElevated,
    '--dk-text': token.colorText,
    '--dk-text-muted': token.colorTextSecondary,
    '--dk-muted': `color-mix(in srgb, ${token.controlItemBgHover} ${dark ? 75 : 100}%, transparent)`,
    '--dk-border': token.colorBorder,
    '--dk-accent': `color-mix(in oklab, ${token.colorPrimary}, ${token.colorTextBase} 6%)`,
    '--dk-on-accent': token.colorTextLightSolid,
    '--dk-radius': `${token.borderRadius}px`,
    '--dk-control-height': `${token.controlHeight}px`,
  } as CSSProperties;

  return (
    <div data-dk-theme={dark ? 'dark' : 'light'} style={style}>
      {children}
    </div>
  );
}
