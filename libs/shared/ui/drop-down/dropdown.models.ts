export interface ActionControl<T = unknown> { actionName: string; model?: string; data?: T; }
import { IconColor } from './dropdown-icon.component';
import { IconName } from './dropdown-icon.component';
import { IconDimension } from './dropdown-icon.component';

export type DropdownValue =
  | string
  | number;

export type DropdownType =
  | 'select'
  | 'action';

export type DropdownSelectionMode =
  | 'single'
  | 'multiple';

export type DropdownAppearance =
  | 'input'
  | 'button'
  | 'icon-button'
  | 'icon'
  | 'compact-select';

export type DropdownVariant =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'danger';

export type DropdownDimension =
  | number
  | string;

  export type DropdownDirection =
  | 'ltr'
  | 'rtl';

  export type DropdownSize =
  | 'sm'
  | 'md'
  | 'lg';
/* =========================================================
   Data Mapping
   ========================================================= */

export interface DropdownDataKeys<
  TData extends object,
> {
  /**
   * Property used as the visible option label.
   */
  label: keyof TData;

  /**
   * Property used as the option value.
   */
  value: keyof TData;

  /**
   * Optional property used as the option icon.
   */
  icon?: keyof TData;

  /**
   * Optional property used as the option badge.
   */
  badge?: keyof TData;

  /**
   * Optional property used to determine the disabled state.
   */
  disabled?: keyof TData;

  /**
   * Optional property used as the semantic option variant.
   */
  variant?: keyof TData;
}

/* =========================================================
   Search
   ========================================================= */

export interface DropdownSearchConfig<
  TData extends object,
> {
  /**
   * Enables or disables the search box.
   */
  enabled: boolean;

  /**
   * Raw data properties used during local search.
   *
   * Example:
   * ['nameAr', 'nameEn', 'slug']
   */
  fields?: Array<keyof TData>;

  /**
   * Search input placeholder.
   */
  placeholder?: string;
}

/* =========================================================
   Dimensions
   ========================================================= */

export interface DropdownDimensions {
  /**
   * Trigger width.
   *
   * number -> interpreted as px
   * string -> supports px, rem, %, etc.
   */
  width?: DropdownDimension;

  /**
   * Trigger height.
   */
  height?: DropdownDimension;

  /**
   * Open menu width.
   */
  menuWidth?: DropdownDimension;

  /**
   * Open menu maximum height.
   */
  menuMaxHeight?: DropdownDimension;

  /**
   * Open menu fixed height.
   */
  menuHeight?: DropdownDimension;

  /**
   * Makes the trigger take 100% of its parent width.
   * Overrides width when enabled.
   */
  fullWidth?: boolean;
}

/* =========================================================
   Option
   ========================================================= */

export interface DropdownOption<
  TValue = DropdownValue,
  TActionData = unknown,
> {
  /**
   * Text displayed to the user.
   */
  label: string;

  /**
   * Actual value represented by the option.
   */
  value: TValue;

  /**
   * Optional icon from the shared icon library.
   */
  icon?: IconName;

  /**
   * Optional badge displayed beside the option.
   */
  badge?: string | number;

  /**
   * Prevents interaction with this option.
   */
  disabled?: boolean;

  /**
   * Semantic visual style for this option.
   */
  variant?: DropdownVariant;

  /**
   * Optional behavior executed when the option is activated.
   */
  action?: ActionControl<TActionData>;
}

/* =========================================================
   Main Dropdown Configuration
   ========================================================= */

export interface DropdownConfig<
  TData extends object = Record<string, unknown>,
  TValue = DropdownValue,
  TActionData = unknown,
> {
  /**
   * Defines the dropdown behavior.
   *
   * select -> stores selected value(s)
   * action -> executes actions
   */
  type: DropdownType;
  loading?: boolean;
  invalid?: boolean;

  /**
   * Label displayed above the dropdown.
   */
  label?: string;

  /**
   * Text displayed when no value is selected.
   *
   * For action buttons, it can also be used as
   * the visible trigger text.
   */
  placeholder?: string;

  /**
   * Raw data source.
   *
   * Can be an API response or a static array.
   */
  data?: TData[];

  /**
   * Maps raw data properties to dropdown option properties.
   */
  dataKeys?: DropdownDataKeys<TData>;

  /**
   * Predefined options.
   *
   * Useful when options contain behavior such as ActionControl.
   */
  options?: DropdownOption<
    TValue,
    TActionData
  >[];

  /**
   * Relevant when type is select.
   */
  selectionMode?: DropdownSelectionMode;

  /**
   * Defines how the dropdown trigger is rendered.
   *
   * input
   * -> form/select style
   *
   * button
   * -> text button, optionally with an icon
   *
   * icon-button
   * -> icon-only button with background/border
   *
   * icon
   * -> bare icon without button background
   */
  appearance?: DropdownAppearance;

  /** Show the open/close arrow. Defaults to hidden for icon triggers, shown otherwise. */
  showArrow?: boolean;

  /**
   * Semantic visual style for the trigger.
   */
  variant?: DropdownVariant;

  /**
   * Optional icon displayed inside the trigger.
   *
   * button
   * -> optional
   *
   * icon-button / icon
   * -> expected
   */
  triggerIcon?: IconName;

  /**
   * Trigger icon size in pixels.
   */
  triggerIconSize?: IconDimension;

  /**
   * Trigger icon color from the shared icon palette.
   */
  triggerIconColor?: IconColor;

  /**
   * Accessible label for icon-only triggers.
   *
   * Recommended when appearance is:
   * icon-button or icon.
   */
  triggerAriaLabel?: string;
  triggerAriaLabelKey?: string;

  /**
   * Search configuration.
   */
  search?: DropdownSearchConfig<TData>;

  /**
   * Trigger and menu dimensions.
   */
  dimensions?: DropdownDimensions;

  /**
   * Displays option icons when available.
   */
  showOptionIcons?: boolean;

  /**
   * Displays option badges when available.
   */
  showOptionBadges?: boolean;

  /**
   * Allows clearing the current selection.
   */
  clearable?: boolean;

  /**
   * Disables the entire dropdown.
   */
  disabled?: boolean;

  /**
   * Marks the select control as required.
   */
  required?: boolean;

  /**
   * Controls whether the menu closes
   * after an option is activated.
   */
  closeOnSelect?: boolean;

  /**
   * Message displayed when no options match.
   */
  emptyMessage?: string;

  /**
   * Predefined visual size for the trigger.
   *
   * sm -> compact controls
   * md -> default controls
   * lg -> larger controls
   */
  size?: DropdownSize;

  /**
   * Uses the selected option icon as the
   * trigger icon for single-select dropdowns.
   *
   * Falls back to triggerIcon when no
   * selected option icon is available.
   */
  useSelectedOptionIcon?: boolean;
    /**
   * Controls the layout direction of the entire dropdown.
   *
   * ltr -> left-to-right
   * rtl -> right-to-left
   */
  direction?: DropdownDirection;
}
