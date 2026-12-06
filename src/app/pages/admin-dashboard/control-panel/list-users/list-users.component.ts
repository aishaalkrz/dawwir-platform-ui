import { DialogComponent } from 'libs/shared/ui/dialog/dialog.component';
import { PaginationComponent } from 'libs/shared/ui/pagination/pagination.component';
import { TableComponent } from 'libs/shared/ui/table/table.component';
import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { CustomSelectComponent } from 'libs/shared/ui/drop-down/app-custom-select.component';
import type { OnInit } from '@angular/core';
/* eslint-disable @typescript-eslint/no-empty-function */
import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal, TrackByFunction, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminUserListItemDto, AdminUserListRequest, PagedResult } from 'src/app/models/admin.models';
import { AdminService } from 'src/app/services/admin.service';
import { fileUrl } from 'src/environments/environment';
type SortDir = 'asc' | 'desc';

@Component({
  selector: 'app-list-users.component',
  imports: [DialogComponent, PaginationComponent, TableComponent, FeedbackComponent, IconComponent, CustomSelectComponent,CommonModule, FormsModule],
  templateUrl: './list-users.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './list-users.component.scss',
})
export class ListUsersComponent implements OnInit {
  private api = inject(AdminService);
  Math = Math;
  fileUrl = fileUrl;
  // جدول
  table = signal<PagedResult<AdminUserListItemDto> | null>(null);
  items = computed(() => this.table()?.items ?? []);
  totalCount = computed(() => this.table()?.totalCount ?? 0);

  // حالة تحميل/أخطاء
  loading = signal<boolean>(false);
  errorMsg = signal<string | null>(null);

  // فلاتر
  q = signal<string>('');
  isActive = signal<boolean | null>(null);
  createdRange: { from?: string | null; to?: string | null } = {};

  // ترقيم/فرز
  pageIndex = signal<number>(1);
  pageSize = signal<number>(10);
  sortBy = signal<string>('CreatedAt');
  sortDir = signal<SortDir>('desc');

  pages = computed(() => {
    const total = this.totalCount();
    const per = this.pageSize();
    const count = Math.max(1, Math.ceil((total || 0) / (per || 1)));
    return Array.from({ length: count }, (_, i) => i + 1);
  });

  // ===== Confirmation Modal =====
  confirmModal = signal<{
    show: boolean;
    type: 'activate' | 'deactivate' | 'delete' | null;
    title: string;
    message: string;
    confirmText: string;
    user: AdminUserListItemDto | null;
    action: (() => void) | null;
  }>({
    show: false,
    type: null,
    title: '',
    message: '',
    confirmText: '',
    user: null,
    action: null,
  });

  reasonText = signal<string>('');

  ngOnInit() {
    this.load();
  }

  // ===== API
  load() {
    this.loading.set(true);
    this.errorMsg.set(null);

    const req: AdminUserListRequest = {
      filter: {
        search: this.q() || undefined,
        isActive: this.isActive(),
        createdAt:
          this.createdRange.from || this.createdRange.to
            ? {
                from: this.createdRange.from || undefined,
                to: this.createdRange.to || undefined,
              }
            : undefined,
      },
      pagination: { pageNumber: this.pageIndex(), pageSize: this.pageSize() },
      sort: { sortBy: this.sortBy(), sortDir: this.sortDir() },
    };

    this.api.getUsersList(req).subscribe({
      next: (res) => {
        this.table.set(res);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.errorMsg.set('تعذّر تحميل المستخدمين.');
      },
    });
  }

  // ===== تعاملات واجهة
  submitSearch(e: Event) {
    e.preventDefault();
    this.pageIndex.set(1);
    this.load();
  }

  clearSearch() {
    this.q.set('');
    this.pageIndex.set(1);
    this.load();
  }

  setActiveFilter(v: boolean | null) {
    this.isActive.set(v);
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
  deactivate(u: AdminUserListItemDto) {
    this.reasonText.set('');
    this.confirmModal.set({
      show: true,
      type: 'deactivate',
      title: 'تعطيل حساب المستخدم',
      message: 'هل أنت متأكد من تعطيل هذا الحساب؟ سيتم منع المستخدم من الوصول إلى النظام.',
      confirmText: 'تعطيل الحساب',
      user: u,
      action: () => this.performDeactivate(u),
    });
  }

  activate(u: AdminUserListItemDto) {
    this.confirmModal.set({
      show: true,
      type: 'activate',
      title: 'تفعيل حساب المستخدم',
      message: 'هل أنت متأكد من تفعيل هذا الحساب؟ سيتمكن المستخدم من الوصول إلى النظام.',
      confirmText: 'تفعيل الحساب',
      user: u,
      action: () => this.performActivate(u),
    });
  }

  hardDelete(u: AdminUserListItemDto) {
    this.reasonText.set('');
    this.confirmModal.set({
      show: true,
      type: 'delete',
      title: 'حذف المستخدم نهائياً',
      message: 'هل أنت متأكد من حذف هذا المستخدم؟ هذا الإجراء لا يمكن التراجع عنه!',
      confirmText: 'حذف نهائي',
      user: u,
      action: () => this.performDelete(u),
    });
  }

  closeConfirmModal() {
    this.confirmModal.set({
      show: false,
      type: null,
      title: '',
      message: '',
      confirmText: '',
      user: null,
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
  private performDeactivate(u: AdminUserListItemDto) {
    const reason = this.reasonText() || null;
    const old = u.isActive;
    u.isActive = false;

    this.api.deactivateUser({ userId: u.userId, reason }).subscribe({
      next: () => {},
      error: () => {
        u.isActive = old;
        alert('فشل تعطيل الحساب');
      },
    });
  }

  private performActivate(u: AdminUserListItemDto) {
    const old = u.isActive;
    u.isActive = true;

    this.api.activateUser({ userId: u.userId }).subscribe({
      next: () => {},
      error: () => {
        u.isActive = old;
        alert('فشل تفعيل الحساب');
      },
    });
  }

  private performDelete(u: AdminUserListItemDto) {
    const backup = this.table();
    this.table.set(
      backup
        ? {
            ...backup,
            items: backup.items.filter((it) => it.userId !== u.userId),
            totalCount: Math.max(0, (backup.totalCount || 1) - 1),
          }
        : backup
    );

    this.api
      .hardDeleteUser({ userId: u.userId /* يمكن تمديد الموديل لإرسال reason */ })
      .subscribe({
        next: () => {},
        error: () => {
          this.table.set(backup || null);
          alert('فشل الحذف النهائي');
        },
      });
  }

  // لعرض بادج حالة
  statusLabel(u: AdminUserListItemDto) {
    return u.isActive ? 'مفعّل' : 'معطّل';
  }

  trackByUserId: TrackByFunction<AdminUserListItemDto> = (
    _: number,
    it: AdminUserListItemDto
  ) => it.userId;
}
