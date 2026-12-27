import type { CSSProperties } from 'react';

// The tokens of Ant Design 6.7.5 that the README recipe reads, as theme.getDesignToken() returns them for
// defaultAlgorithm and darkAlgorithm: https://ant.design/docs/react/customize-theme
// MIT License, Copyright (c) 2015-present Ant UED: https://github.com/ant-design/ant-design/blob/master/LICENSE
const light = {
  colorBgLayout: '#f5f5f5',
  colorBgElevated: '#ffffff',
  colorText: 'rgba(0,0,0,0.88)',
  colorTextBase: '#000',
  colorTextSecondary: 'rgba(0,0,0,0.65)',
  controlItemBgHover: 'rgba(0,0,0,0.04)',
  colorBorder: '#d9d9d9',
  colorPrimary: '#1677ff',
  colorTextLightSolid: '#fff',
  borderRadius: 6,
  controlHeight: 32,
};

const dark: typeof light = {
  ...light,
  colorBgLayout: '#000000',
  colorBgElevated: '#1f1f1f',
  colorText: 'rgba(255,255,255,0.85)',
  colorTextBase: '#fff',
  colorTextSecondary: 'rgba(255,255,255,0.65)',
  controlItemBgHover: 'rgba(255,255,255,0.08)',
  colorBorder: '#424242',
  colorPrimary: '#1668dc',
};

export const antdTokens = { light, dark };

/** The style of the recipe; bridges.test.ts checks that both set the same values. */
export const datakitVars = (token: typeof light, dark: boolean) =>
  ({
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
  }) as CSSProperties;
