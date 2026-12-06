import { PaginationComponent } from 'libs/shared/ui/pagination/pagination.component';
import { TableComponent } from 'libs/shared/ui/table/table.component';
import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { CustomSelectComponent } from 'libs/shared/ui/drop-down/app-custom-select.component';
/* eslint-disable @typescript-eslint/no-explicit-any */

import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { JobApiService } from '../../../../services/job-api.service';
import { JobSummaryDto, JobQuery } from '../../../../models/jobs.model';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';

import {
  PagedResult,
  STATUS_OPTIONS, TYPE_OPTIONS, LEVEL_OPTIONS, SORT_OPTIONS,
  STATUS_LABELS, TYPE_LABELS, LEVEL_LABELS
} from '../../../../models/shared.model';

@Component({
  selector: 'app-company-jobs-list',
  standalone: true,
  imports: [PaginationComponent, TableComponent, FeedbackComponent, IconComponent, CustomSelectComponent,CommonModule, FormsModule, RouterLink],
  templateUrl: './company-jobs-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./company-jobs-list.component.scss']
})
export class CompanyJobsListComponent implements OnInit {
  // DI
  private jobApi = inject(JobApiService);
  private route  = inject(ActivatedRoute);
  private notify = inject(NotificationService);

  // بيانات أساسية
  companyId = 0;
  jobs = signal<JobSummaryDto[]>([]);
  total = signal<number>(0);
  page = signal<number>(1);
  pageSize = 9;
  loading = signal<boolean>(false);
  error = signal<string | null>(null);

  // فلاتر
  q: JobQuery = {
    page: 1, pageSize: this.pageSize,
    search: '', status: '', type: '', level: '', city: '',
    isRemote: null, sort: 'newest',
    includeOrdersCount: true,
  };

  // خيارات (من shared)
  STATUS_OPTIONS = STATUS_OPTIONS;
  TYPE_OPTIONS   = TYPE_OPTIONS;
  LEVEL_OPTIONS  = LEVEL_OPTIONS;
  SORT_OPTIONS   = SORT_OPTIONS;

  // خرائط عرض عربي
  toArStatus = (en?: string) => (en ? STATUS_LABELS[en] ?? en : '');
  toArType   = (en?: string) => (en ? TYPE_LABELS[en]   ?? en : '');
  toArLevel  = (en?: string) => (en ? LEVEL_LABELS[en]  ?? en : '');

  ngOnInit(): void {
    const idParam = this.route.parent?.snapshot.paramMap.get('id')
                 ?? this.route.snapshot.paramMap.get('id');
    this.companyId = Number(idParam ?? 0);
    this.load(1);
  }

  // تحميل الصفحة
load(page: number) {
  this.loading.set(true);
  this.error.set(null);

  // ✅ الواجهة هي المصدر (1-based)
  const current = Math.max(1, page);
  this.page.set(current);
  this.q.page = current;
  this.q.pageSize = this.pageSize;

  // إن كان الـ API يتوقع 0-based:
  // const payload: any = { ...this.q, page: current - 1 };
  // وإلا اكتفِ بـ:
  const payload: any = { ...this.q };

  this.jobApi.getCompanyJobs(this.companyId, payload).subscribe({
    next: (res: PagedResult<JobSummaryDto> | any) => {
      this.jobs.set(res?.items ?? []);
      // ✅ التقط الإجمالي مهما كان اسمه
      const total =
        (res?.totalCount ?? res?.total ?? res?.totalItems ?? 0) as number;
      this.total.set(total);

      // ⛔ لا تعيد كتابة this.page من السيرفر (غالبًا 0-based فيخرب المنطق)
      // لو اضطررت لقراءة قيمة السيرفر وكانت 0-based:
      // if (res?.pageIndex != null) this.page.set((res.pageIndex as number) + 1);
    },
    error: (err) => {
      const msg = err?.error?.message || 'تعذر تحميل الوظائف';
      this.error.set(msg);
      this.notify.error(msg, 'خطأ');
    },
    complete: () => this.loading.set(false),
  });
}


  // بحث سريع بالعنوان/الشركة
  onSearch(val: string) {
    this.q.search = (val || '').trim();
    this.load(1);
  }

  // فلاتر DropDown
  setStatusFilter(v: string) { this.q.status = v; this.load(1);  }
  setTypeFilter(v: string)   { this.q.type   = v; this.load(1);  }
  setLevelFilter(v: string)  { this.q.level  = v; this.load(1);  }

  // زر "تطبيق" للمدينة/البحث
  applyFilters() { this.load(1); }
  resetFilters() {
    this.q = {
      page: 1, pageSize: this.pageSize, includeOrdersCount: true,
      search: '', status: '', type: '', level: '', city: '', isRemote: null, sort: 'newest'
    };
    this.load(1);
  }

  // ترقيم
  pageCount(): number {
    const total = this.total() || 0;
    return Math.max(1, Math.ceil(total / this.pageSize));
  }
  prev() { if (this.page() > 1) this.load(this.page() - 1); }
  next() { if (this.page() < this.pageCount()) this.load(this.page() + 1); }

  // تغيير حالة (مع توست)
  setJobStatus(job: JobSummaryDto, status: string) {
    this.jobApi.updateJobStatus(job.jobId, { jobStatus: status }).subscribe({
      next: () => {
        this.notify.success('تم تحديث حالة الوظيفة.');
        this.load(this.page());

      },
      error: () => this.notify.error('تعذر تحديث حالة الوظيفة.'),
    });
  }

  // حذف (تأكيد + توست)
  async confirmDelete(job: JobSummaryDto) {
    const ok = await this.notify.confirm(`هل تريد حذف وظيفة "${job.title}"؟`, 'تأكيد الحذف', {variant:'danger', confirmLabel:'حذف الوظيفة', entity:{name:job.title, icon:'briefcase'}, warning:'سيتم حذف الوظيفة المحددة.'});
    if (!ok) return;

    this.jobApi.deleteJob(job.jobId).subscribe({
      next: () => {
        this.notify.success('تم حذف الوظيفة.');
        if (this.jobs().length === 1 && this.page() > 1) this.page.set(this.page() - 1);
        this.load(this.page());
      },
      error: () => this.notify.error('تعذر حذف الوظيفة.'),
    });
  }

  setSort(v: string) {
  this.q.sort = (v as NonNullable<JobQuery['sort']>);
  this.load(1);

}


  // شارة الحالة
  statusVariant(s: string): 'open'|'paused'|'closed'|'filled'|'cancelled'|'default' {
    const k = (s || '').toLowerCase();
    if (k === 'open') return 'open';
    if (k === 'paused') return 'paused';
    if (k === 'closed') return 'closed';
    if (k === 'filled') return 'filled';
    if (k === 'cancelled') return 'cancelled';
    return 'default';
  }

  // إغلاق أي <details> مفتوح بعد الاختيار


  closeFilters(ev?: Event) {
    const el = (ev?.target as HTMLElement | undefined)?.closest('details');
    if (el) (el as HTMLDetailsElement).open = false;
  }

  getSortLabel(): string {
    const found = this.SORT_OPTIONS.find(x => x.value === this.q.sort);
    return found?.label ?? 'الأحدث';
  }

  statusKey(s?: string): 'open'|'paused'|'closed'|'filled'|'cancelled'|'default' {
    switch ((s ?? '').toLowerCase()) {
      case 'open':      return 'open';
      case 'paused':    return 'paused';
      case 'closed':    return 'closed';
      case 'filled':    return 'filled';
      case 'cancelled': return 'cancelled';
      default:          return 'default';
    }
  }

  salaryText(j: any): string | null {
    if (!j) return null;
    const min = j.salaryMin ?? j.salaryFrom ?? null;
    const max = j.salaryMax ?? j.salaryTo   ?? null;
    if (min == null && max == null) return null;

    const fmt = (n: number) => { try { return n.toLocaleString('en-US'); } catch { return String(n); } };
    const sym = '$';
    if (min != null && max != null) return `${fmt(min)}–${fmt(max)} ${sym}`;
    const one = fmt((min ?? max) as number);
    return `${one} ${sym}`;
  }

  // اجعل Math متاحًا في القالب لاستخدام Math.min
readonly Math = Math;

// إرجاع فهرس الصفحة الحالي (1-based) كدالة للاستخدام بالقالب
pageIndex(): number {
  return this.page();
}

// إرجاع حجم الصفحة كدالة للاستخدام بالقالب
PageSize(): number {
  return this.pageSize;
}

// إجمالي العناصر كدالة للاستخدام بالقالب
totalCount(): number {
  return this.total() || 0;
}

// بناء مصفوفة الصفحات [1..N]
pages(): number[] {
  const count = this.pageCount();
  return Array.from({ length: count }, (_, i) => i + 1);
}

// أزرار الترقيم بنفس أسماء أمثلتك
prevPage() {
  if (this.pageIndex() > 1) this.load(this.pageIndex() - 1);
}

nextPage() {
  if (this.pageIndex() < this.pages().length) this.load(this.pageIndex() + 1);
}

goToPage(p: number) {
  if (p >= 1 && p <= this.pages().length) this.load(p);
}


  get dwStatusOptions(){return [{label:'الكل',value:''},...this.STATUS_OPTIONS];}

}
