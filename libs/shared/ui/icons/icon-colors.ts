export const ICON_COLORS = {
  /**
   * Inherits the color from the parent element.
   *
   * This should remain the default because icons inside
   * buttons, dropdown options, etc. usually follow
   * the component text color automatically.
   */
  current: 'currentColor',

  /**
   * Brand colors.
   */
  primary: 'var(--dw-color-primary)',
  secondary: 'var(--dw-color-secondary)',

  /**
   * Semantic states.
   */
  success: 'var(--dw-color-success)',
  warning: 'var(--dw-color-warning)',
  danger: 'var(--dw-color-danger)',
  info: 'var(--dw-color-info)',

  /**
   * General icon colors.
   */
  muted: 'var(--dw-color-muted)',
  disabled: 'var(--dw-color-border)',
  inverse: 'var(--dw-color-surface)',
} as const;

export type IconColor =
  keyof typeof ICON_COLORS;