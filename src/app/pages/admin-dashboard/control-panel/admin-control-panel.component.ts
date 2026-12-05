import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { SkeletonComponent } from 'libs/shared/ui/feedback/skeleton.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import type { OnInit } from '@angular/core';
/* src/app/pages/admin-dashboard/control-panel/admin-control-panel.component.ts */
import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { AdminService } from 'src/app/services/admin.service';
import {
  PagedResult,
  AdminDashboardSummaryDto,
  AdminUserListItemDto,
  AdminUserListRequest,
  AdminTopCompanyDto,
} from 'src/app/models/admin.models';
import { AdminMicroChartsComponent } from './admin-micro-charts.component';
import { TopCompaniesWidgetComponent } from './top-companies-widget.component';

type SortDir = 'asc' | 'desc';


@Component({
  selector: 'app-admin-control-panel',
  standalone: true,
  imports: [FeedbackComponent, SkeletonComponent, IconComponent, CommonModule, FormsModule, AdminMicroChartsComponent, TopCompaniesWidgetComponent],
  templateUrl: './admin-control-panel.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./admin-control-panel.component.scss'],
})
export class AdminControlPanelComponent implements OnInit {
  private api = inject(AdminService);

  // ===== Cards (Summary) =====
  summary = signal<AdminDashboardSummaryDto | null>(null);
  loadingCards = signal<boolean>(true);
  loadCardsError = signal<string | null>(null);

  topCompanies = signal<AdminTopCompanyDto[] | null>(null);




  totalUsers = computed(() => this.summary()?.totalUsers ?? 0);
  totalCompanies = computed(() => this.summary()?.totalCompanies ?? 0);
  totalJobs = computed(() => this.summary()?.totalJobs ?? 0);
  totalOrders = computed(() => this.summary()?.totalOrders ?? 0);

  // ===== Users Table =====
  loading = signal<boolean>(false);
  errorMsg = signal<string | null>(null);

  table = signal<PagedResult<AdminUserListItemDto> | null>(null);
  items = computed(() => this.table()?.items ?? []);
  totalCount = computed(() => this.table()?.totalCount ?? 0);

  // filters
  search = signal<string>('');
  isActive = signal<boolean | null>(null);

  // paging + sorting
  pageIndex = signal<number>(1);
  pageSize = signal<number>(8);
  sortBy = signal<string>('CreatedAt'); // مطابق للباك
  sortDir = signal<SortDir>('desc');

  pages = computed(() => {
    const count = Math.max(1, Math.ceil((this.totalCount() || 0) / (this.pageSize() || 1)));
    return Array.from({ length: count }, (_, i) => i + 1);
  });

  ngOnInit(): void {
    this.loadCards();
    this.loadUsers();
  }


  // ===== API calls =====
  loadCards() {
    this.loadingCards.set(true);
    this.loadCardsError.set(null);
   this.api.getDashboardSummary().subscribe({
  next: (dto) => {
    this.summary.set({ ...dto });            // مهم: أنشئ مرجعًا جديدًا
    this.loadingCards.set(false);
  },


  error: () => { this.loadingCards.set(false); this.loadCardsError.set('تعذر تحميل الإحصاءات.'); }
});

     this.api.getTopCompanies(5).subscribe({
    next: (list) => this.topCompanies.set(list),
    error: () => this.topCompanies.set([])
  });
  }

  loadUsers() {
    this.loading.set(true);
    this.errorMsg.set(null);

    const req: AdminUserListRequest = {
      filter: {
        search: this.search() || undefined,
        isActive: this.isActive(),
        createdAt: undefined,
      },
      pagination: { pageNumber: this.pageIndex(), pageSize: this.pageSize() },
      sort: { sortBy: this.sortBy(), sortDir: this.sortDir() },
    };

    this.api.getUsersList(req).subscribe({
      next: (res) => { this.table.set(res); this.loading.set(false); },
      error: () => { this.loading.set(false); this.errorMsg.set('تعذر تحميل المستخدمين.'); },
    });
  }

  // ===== Actions =====
  clearSearch() { this.search.set(''); this.pageIndex.set(1); this.loadUsers(); }
  onSearchSubmit(e: Event) { e.preventDefault(); this.pageIndex.set(1); this.loadUsers(); }
  toggleActiveFilter(v: boolean | null) { this.isActive.set(v); this.pageIndex.set(1); this.loadUsers(); }

  changeSort(by: string) {
    if (this.sortBy() === by) this.sortDir.set(this.sortDir() === 'asc' ? 'desc' : 'asc');
    else { this.sortBy.set(by); this.sortDir.set('desc'); }
    this.loadUsers();
  }

  goToPage(n: number) { if (n < 1) return; this.pageIndex.set(n); this.loadUsers(); }
  prevPage() { this.goToPage(this.pageIndex() - 1); }
  nextPage() { this.goToPage(this.pageIndex() + 1); }

  trackByUserId = (_: number, it: AdminUserListItemDto) => it.userId;

  // تفعيل/تعطيل
  toggleUser(u: AdminUserListItemDto) {
    if (u.isActive) {
      const reason = prompt('سبب التعطيل (اختياري):') ?? null;
      this.api.deactivateUser({ userId: u.userId, reason }).subscribe({
        next: () => { u.isActive = false; },
        error: () => alert('تعذر تعطيل المستخدم'),
      });
    } else {
      this.api.activateUser({ userId: u.userId }).subscribe({
        next: () => { u.isActive = true; },
        error: () => alert('تعذر تفعيل المستخدم'),
      });
    }
  }
}
