/* eslint-disable @typescript-eslint/no-inferrable-types */
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { JobApiService } from '../../../../services/job-api.service';
import {
  JobSummaryDto, JobQuery,
  STATUS_OPTIONS, TYPE_OPTIONS, LEVEL_OPTIONS, SORT_OPTIONS,
  STATUS_LABELS, TYPE_LABELS, LEVEL_LABELS
} from './job-list.model';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';
import { PagedResult } from 'src/app/pages/user-home/user.model';

@Component({
  selector: 'app-company-jobs-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './company-jobs-list.component.html',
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
  pageSize = 10;
  loading = signal<boolean>(false);
  error = signal<string | null>(null);

  // فلاتر
  q: JobQuery = {
    page: 1, pageSize: this.pageSize,
    search: '', status: '', type: '', level: '', city: '',
    isRemote: null, sort: 'newest',
    includeOrdersCount: true,
  };

  // خيارات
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

    this.q.page = page;
    this.q.pageSize = this.pageSize;

    this.jobApi.getCompanyJobs(this.companyId, this.q).subscribe({
      next: (res: PagedResult<JobSummaryDto>) => {
        this.jobs.set(res.items);
        this.total.set(res.totalCount);
        this.page.set(res.pageIndex);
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
  setStatusFilter(v: string) { this.q.status = v; this.load(1); this.closeDropdowns(); }
  setTypeFilter(v: string)   { this.q.type   = v; this.load(1); this.closeDropdowns(); }
  setLevelFilter(v: string)  { this.q.level  = v; this.load(1); this.closeDropdowns(); }
  setSort(v: NonNullable<JobQuery['sort']>) { this.q.sort = v; this.load(1); this.closeDropdowns(); }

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
        this.closeDropdowns();
      },
      error: () => this.notify.error('تعذر تحديث حالة الوظيفة.'),
    });
  }

  // حذف (تأكيد SweetAlert + توست)
  async confirmDelete(job: JobSummaryDto) {
    const ok = await this.notify.confirm(`هل تريد حذف وظيفة "${job.title}"؟`, 'تأكيد الحذف');
    if (!ok) return;

    this.jobApi.deleteJob(job.jobId).subscribe({
      next: () => {
        this.notify.success('تم حذف الوظيفة.');
        // لو آخر عنصر بالصفحة الحالية، ارجع صفحة للخلف
        if (this.jobs().length === 1 && this.page() > 1) this.page.set(this.page() - 1);
        this.load(this.page());
      },
      error: () => this.notify.error('تعذر حذف الوظيفة.'),
    });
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
  private closeDropdowns() {
    const host = document.querySelector('.jobs') ?? document;
    host.querySelectorAll('details.dd[open]').forEach((el) => el.removeAttribute('open'));
  }
  // أغلق كارد الفلاتر (أقرب <details>)
closeFilters(ev?: Event) {
  const el = (ev?.target as HTMLElement | undefined)?.closest('details');
  if (el) (el as HTMLDetailsElement).open = false;
}

// (اختياري) لو أردت زر الفلاتر يقرأ الحالة الحالية نصيًا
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

  const fmt = (n: number) => {
    try { return n.toLocaleString('en-US'); } catch { return String(n); }
  };
  const sym = '$'; // دولار دائمًا

  if (min != null && max != null) {
    return `${fmt(min)}–${fmt(max)} ${sym}`;
  }

  const one = fmt((min ?? max) as number);
  return `${one} ${sym}`;
}

}
