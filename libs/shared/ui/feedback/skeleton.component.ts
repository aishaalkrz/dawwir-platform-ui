import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type SkeletonShape = 'text' | 'rect' | 'circle';

/**
 * Decorative loading placeholder. It is always hidden from assistive technology:
 * the surrounding region announces loading (for example a `role="status"` message).
 *
 * Sizes accept percentages or shared tokens, for example `width="60%"` or `size="var(--dw-icon-size-4xl)"`.
 */
@Component({
  selector: 'app-skeleton',
  standalone: true,
  template: '',
  styleUrl: './skeleton.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    class: 'dw-skeleton',
    '[class.dw-skeleton--text]': "shape() === 'text'",
    '[class.dw-skeleton--rect]': "shape() === 'rect'",
    '[class.dw-skeleton--circle]': "shape() === 'circle'",
    '[style.--skeleton-width]': 'width()',
    '[style.--skeleton-size]': 'size()',
    '[style.--skeleton-ratio]': 'ratio()',
  },
})
export class SkeletonComponent {
  readonly shape = input<SkeletonShape>('text');
  /** Inline size. Text and rectangles default to the full width; circles use `size`. */
  readonly width = input<string | null>(null);
  /** Text line or rectangle height, or circle diameter. */
  readonly size = input<string | null>(null);
  /** Rectangle aspect ratio such as `4 / 3`; used when no `size` is given. */
  readonly ratio = input<string | null>(null);
}
