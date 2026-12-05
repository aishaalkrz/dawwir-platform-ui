import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  ViewEncapsulation,
} from '@angular/core';
import { IconComponent } from '../icons/icon.component';
import { IconName } from '../icons/icons';
import { SpinnerComponent } from './spinner.component';
import { SkeletonComponent } from './skeleton.component';
export type FeedbackKind =
  | 'loading'
  | 'empty'
  | 'error'
  | 'info'
  | 'success'
  | 'warning';
export type FeedbackLayout = 'none' | 'cards' | 'list' | 'table';
/** PublicState + compact retry-notice presentation ported from Almohtaref. */
@Component({
  selector: 'app-feedback',
  standalone: true,
  imports: [IconComponent, SpinnerComponent, SkeletonComponent],
  templateUrl: './feedback.component.html',
  styleUrl: './feedback.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'dw-feedback',
    '[class.dw-feedback--compact]': 'compact()',
    '[class.dw-feedback--inline]': 'inline()',
    '[attr.data-kind]': 'kind()',
  },
})
export class FeedbackComponent {
  readonly kind = input<FeedbackKind>('empty');
  readonly compact = input(false);
  readonly inline = input(false);
  readonly title = input('');
  readonly message = input('');
  readonly icon = input<IconName | null>(null);
  readonly showRetry = input(false);
  readonly retryLabel = input('إعادة المحاولة');
  readonly retry = output<void>();
  readonly layout = input<FeedbackLayout>('none');
  readonly rows = input(3);
  readonly columns = input(5);
  readonly placeholders = computed(() =>
    Array.from({ length: Math.max(1, Math.min(12, this.rows())) }, (_, i) => i)
  );
  readonly cells = computed(() =>
    Array.from(
      { length: Math.max(1, Math.min(8, this.columns())) },
      (_, i) => i
    )
  );
  readonly symbol = computed<IconName>(
    () =>
      this.icon() ??
      (
        {
          loading: 'refresh',
          empty: 'package',
          error: 'warning',
          info: 'info',
          success: 'check',
          warning: 'warning',
        } as const
      )[this.kind()]
  );
}
