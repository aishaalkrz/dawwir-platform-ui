import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  ViewEncapsulation,
} from '@angular/core';
import { ICON_SIZES, IconDimension, IconSize } from '../icons/icon.models';
import { ICON_COLORS, IconColor } from '../icons/icon-colors';
/** Standalone use of Almohtaref's button spinner pattern. */
@Component({
  selector: 'app-spinner',
  encapsulation: ViewEncapsulation.None,
  standalone: true,
  template: '',
  styleUrl: './spinner.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    class: 'dw-spinner',
    '[style.--dw-spinner-size]': 'dimension()',
    '[style.color]': "color() === 'current' ? null : resolvedColor()",
  },
})
export class SpinnerComponent {
  readonly size = input<IconDimension>('2xl');
  readonly color = input<IconColor>('primary');
  readonly dimension = computed(() => {
    const size = this.size();
    return typeof size === 'number'
      ? size + 'px'
      : ICON_SIZES[size as IconSize] ?? size;
  });
  readonly resolvedColor = computed(() => ICON_COLORS[this.color()]);
}
