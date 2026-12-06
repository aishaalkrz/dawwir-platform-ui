import {
  ChangeDetectionStrategy,
  Component,
  input,
  ViewEncapsulation,
} from '@angular/core';
/** Almohtaref native table foundation; column geometry and behavior remain in the consumer. */
@Component({
  selector: 'app-table',
  standalone: true,
  template: `<div
    class="dw-data-table__scroll"
    tabindex="0"
    role="region"
    [attr.aria-label]="label()"
  >
    <ng-content />
  </div>`,
  styleUrl: './table.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'dw-data-table' },
})
export class TableComponent {
  readonly label = input('جدول البيانات');
}
