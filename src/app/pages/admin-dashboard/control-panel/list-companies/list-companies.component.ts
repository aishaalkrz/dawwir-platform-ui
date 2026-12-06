import { DialogComponent } from 'libs/shared/ui/dialog/dialog.component';
import { PaginationComponent } from 'libs/shared/ui/pagination/pagination.component';
import { TableComponent } from 'libs/shared/ui/table/table.component';
import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import type { OnInit } from '@angular/core';
/* eslint-disable @typescript-eslint/no-empty-function */
import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal, TrackByFunction, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminCompanyListItemDto, AdminCompanyListRequest, PagedResult } from 'src/app/models/admin.models';
import { AdminService } from 'src/app/services/admin.service';
import { fileUrl } from 'src/environments/environment';

type SortDir = 'asc' | 'desc';

@Component({
  selector: 'app-list-companies',
  standalone: true,
  imports: [DialogComponent, PaginationComponent, TableComponent, FeedbackComponent, IconComponent, CommonModule, FormsModule],
  templateUrl: './list-companies.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './list-companies.component.scss',
})
export class ListCompaniesComponent implements OnInit {
  private api = inject(AdminService);
  private router = inject(Router);

  fileUrl = (path?: string | null) => fileUrl(path, 'icons/building.svg');
  // جدول
  table = signal<PagedResult<AdminCompanyListItemDto> | null>(null);
  items = computed(() => this.table()?.items ?? []);
  totalCount = computed(() => this.table()?.totalCount ?? 0);

  // حالة تحميل/أخطاء
  loading = signal<boolean>(false);
  errorMsg = signal<string | null>(null);

  // فلاتر
  q = signal<string>('');
  companyStatus = signal<string | null>(null);

  // ترقيم/فرز
  pageIndex = signal<number>(1);
  pageSize = signal<number>(10);
  sortBy = signal<string>('CompanyName');
  sortDir = signal<SortDir>('asc');

  pages = computed(() => {
    const total = this.totalCount();
    const per = this.pageSize();
    const count = Math.max(1, Math.ceil((total || 0) / (per || 1)));
    return Array.from({ length: count }, (_, i) => i + 1);
  });

  displayRange = computed(() => {
    const start = ((this.pageIndex() - 1) * this.pageSize()) + 1;
    const end = Math.min(this.pageIndex() * this.pageSize(), this.totalCount());
    return { start, end };
  });

  // ===== Confirmation Modal =====
  confirmModal = signal<{
    show: boolean;
    type: 'activate' | 'suspend' | null;
    title: string;
    message: string;
    confirmText: string;
    company: AdminCompanyListItemDto | null;
    action: (() => void) | null;
  }>({
    show: false,
    type: null,
    title: '',
    message: '',
    confirmText: '',
    company: null,
    action: null,
  });

  reasonText = signal<string>('');

  ngOnInit() {
    this.load();
  }

  // ===== API =====
  load() {
    this.loading.set(true);
    this.errorMsg.set(null);

    const req: AdminCompanyListRequest = {
      filter: {
        search: this.q() || undefined,
        companyStatus: this.companyStatus() || undefined,
      },
      pagination: { pageNumber: this.pageIndex(), pageSize: this.pageSize() },
      sort: { sortBy: this.sortBy(), sortDir: this.sortDir() },
    };

    this.api.getCompaniesList(req).subscribe({
      next: (res) => {
        this.table.set(res);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.errorMsg.set('تعذّر تحميل الشركات.');
      },
    });
  }

  // ===== تعاملات واجهة =====
  submitSearch(e: Event) {
    e.preventDefault();
    this.pageIndex.set(1);
    this.load();
  }

  clearSearch() {
    this.q.set('');
    this.companyStatus.set(null);
    this.pageIndex.set(1);
    this.load();
  }

  changeSort(by: string) {
    if (this.sortBy() === by)
      this.sortDir.set(this.sortDir() === 'asc' ? 'desc' : 'asc');
    else {
      this.sortBy.set(by);
      this.sortDir.set('desc');
    }
    this.load();
  }

  goToPage(n: number) {
    if (n < 1) return;
    this.pageIndex.set(n);
    this.load();
  }

  prevPage() {
    this.goToPage(this.pageIndex() - 1);
  }

  nextPage() {
    this.goToPage(this.pageIndex() + 1);
  }

  // ===== Modal Actions =====
  suspendCompany(c: AdminCompanyListItemDto) {
    this.reasonText.set('');
    this.confirmModal.set({
      show: true,
      type: 'suspend',
      title: 'تعليق الشركة',
      message: 'هل أنت متأكد من تعليق هذه الشركة؟ سيتم إيقاف جميع أنشطتها.',
      confirmText: 'تعليق الشركة',
      company: c,
      action: () => this.performSuspend(c),
    });
  }

  activateCompany(c: AdminCompanyListItemDto) {
    this.confirmModal.set({
      show: true,
      type: 'activate',
      title: 'تفعيل الشركة',
      message: 'هل أنت متأكد من تفعيل هذه الشركة؟ ستتمكن من استئناف أنشطتها.',
      confirmText: 'تفعيل الشركة',
      company: c,
      action: () => this.performActivate(c),
    });
  }

  viewDetails(c: AdminCompanyListItemDto) {
    this.router.navigate(['/admin/companies', c.companyId]);
  }

  closeConfirmModal() {
    this.confirmModal.set({
      show: false,
      type: null,
      title: '',
      message: '',
      confirmText: '',
      company: null,
      action: null,
    });
    this.reasonText.set('');
  }

  confirmAction() {
    const action = this.confirmModal().action;
    if (action) {
      action();
    }
    this.closeConfirmModal();
  }

  // ===== Perform Actions =====
  private performSuspend(c: AdminCompanyListItemDto) {
    const reason = this.reasonText() || undefined;
    const old = c.companyStatus;
    c.companyStatus = 'Suspended';

    this.api.setCompanyStatus({ companyId: c.companyId, companyStatus: 'Suspended', reason }).subscribe({
      next: () => {},
      error: () => {
        c.companyStatus = old;
        alert('فشل تعليق الشركة');
      },
    });
  }

  private performActivate(c: AdminCompanyListItemDto) {
    const old = c.companyStatus;
    c.companyStatus = 'Approved';

    this.api.setCompanyStatus({ companyId: c.companyId, companyStatus: 'Approved' }).subscribe({
      next: () => {},
      error: () => {
        c.companyStatus = old;
        alert('فشل تفعيل الشركة');
      },
    });
  }

  // ===== Helpers =====
  getLocation(c: AdminCompanyListItemDto): string {
    const parts = [c.city, c.state, c.country].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : '—';
  }

  statusLabel(status: string): string {
    const map: Record<string, string> = {
      Approved: 'نشطة',
      Suspended: 'معلقة',
      Pending: 'قيد المراجعة',
    };
    return map[status] || status;
  }

  statusClass(status: string): string {
    const map: Record<string, string> = {
      Approved: 'badge--active',
      Suspended: 'badge--suspended',
      Pending: 'badge--pending',
    };
    return map[status] || '';
  }

  onImgError(event: Event) {
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
    const parent = img.parentElement;
    if (parent) {
      const companyName = parent.closest('tr')?.querySelector('.companyCell__name')?.textContent || '?';
      const fallback = document.createElement('span');
      fallback.textContent = companyName.charAt(0);
      parent.replaceChildren(fallback);
    }
  }

  trackByCompanyId: TrackByFunction<AdminCompanyListItemDto> = (
    _: number,
    item: AdminCompanyListItemDto
  ) => item.companyId;
}
