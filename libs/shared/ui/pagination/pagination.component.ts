import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { IconComponent } from '../icons/icon.component';
/** Consolidates Dawwir's one-based pager. No requests or page state are owned here. */
@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './pagination.component.html',
  styleUrl: './pagination.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'dw-pagination' },
})
export class PaginationComponent {
  readonly page = input(1);
  readonly pageCount = input(1);
  readonly total = input<number | null>(null);
  readonly pageSize = input(10);
  readonly showNumbers = input(true);
  readonly label = input('ترقيم الصفحات');
  readonly pageChange = output<number>();
  readonly range = computed(() => {
    const n = Math.max(1, this.pageCount()),
      p = this.page();
    const set = new Set([1, n, p - 1, p, p + 1]);
    if (p <= 3) for (let i = 1; i <= Math.min(5, n); i++) set.add(i);
    if (p >= n - 2) for (let i = Math.max(1, n - 4); i <= n; i++) set.add(i);
    const values = [...set]
      .filter((x) => x >= 1 && x <= n)
      .sort((a, b) => a - b);
    const result: (number | '…')[] = [];
    for (const value of values) {
      const last = result[result.length - 1];
      if (typeof last === 'number' && value - last > 1) result.push('…');
      result.push(value);
    }
    return result;
  });
  readonly start = computed(() =>
    this.total() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1
  );
  readonly end = computed(() =>
    Math.min(this.page() * this.pageSize(), this.total() ?? 0)
  );
  go(page: number) {
    if (
      Number.isInteger(page) &&
      page >= 1 &&
      page <= this.pageCount() &&
      page !== this.page()
    )
      this.pageChange.emit(page);
  }
}
