import type { ComponentProps } from 'react';

const matchingGrays = {
  gray: ['gray'],
  mauve: ['tomato', 'red', 'ruby', 'crimson', 'pink', 'plum', 'purple', 'violet'],
  slate: ['iris', 'indigo', 'blue', 'sky', 'cyan'],
  sage: ['teal', 'jade', 'mint', 'green'],
  olive: ['grass', 'lime'],
  sand: ['yellow', 'amber', 'orange', 'brown', 'gold', 'bronze'],
};

export const radixGrays = Object.keys(matchingGrays);
export const radixAccents = Object.values(matchingGrays).flat();

interface RadixThemeProps extends ComponentProps<'div'> {
  /** Without one it follows a dark class further out, as `<Theme appearance="inherit">` does. */
  appearance?: 'light' | 'dark';
  accentColor?: string;
  /** Defaults to the gray that Radix Themes pairs with the accent. */
  grayColor?: string;
  radius?: string;
  scaling?: string;
}

/** The element that `<Theme>` of Radix Themes 3.3.0 renders. */
export function RadixTheme({
  appearance,
  accentColor = 'indigo',
  grayColor = Object.entries(matchingGrays).find(([, accents]) => accents.includes(accentColor))?.[0],
  radius = 'medium',
  scaling = '100%',
  ...props
}: RadixThemeProps) {
  return (
    <div
      {...props}
      className={['radix-themes', appearance].filter(Boolean).join(' ')}
      data-accent-color={accentColor}
      data-gray-color={grayColor}
      data-radius={radius}
      data-scaling={scaling}
    />
  );
}
