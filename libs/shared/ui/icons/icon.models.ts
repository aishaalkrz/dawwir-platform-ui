export const ICON_SIZES = {
  xs: 'var(--dw-icon-size-xs)',
  sm: 'var(--dw-icon-size-sm)',
  md: 'var(--dw-icon-size-md)',
  lg: 'var(--dw-icon-size-lg)',
  xl: 'var(--dw-icon-size-xl)',
  '2xl': 'var(--dw-icon-size-2xl)',
  '3xl': 'var(--dw-icon-size-3xl)',
  '4xl': 'var(--dw-icon-size-4xl)',
  '5xl': 'var(--dw-icon-size-5xl)',
  '6xl': 'var(--dw-icon-size-6xl)',
  '7xl': 'var(--dw-icon-size-7xl)',
} as const;

export type IconSize = keyof typeof ICON_SIZES;
export type IconDimension = IconSize | number | (string & {});
