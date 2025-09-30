import { Component, OnDestroy, OnInit, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { JobApiService } from 'src/app/services/job-api.service';
import {
  JobQuery,
  JobSummaryDto,
  PagedResult,
  STATUS_OPTIONS,
  TYPE_OPTIONS,
  LEVEL_OPTIONS,
  STATUS_LABELS,
  TYPE_LABELS,
  LEVEL_LABELS,
} from 'src/app/pages/company-home/company-dashboard/jobs-list/job-list.model';

import { Subscription } from 'rxjs';

@Component({
  selector: 'app-company-jobs',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './company-jobs.component.html',
  styleUrls: ['./company-jobs.component.scss'],
})
export class CompanyJobsComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api    = inject(JobApiService);

  // مصفوفات خيارات للفلاتر
  public STATUS_OPTIONS = STATUS_OPTIONS;
  public TYPE_OPTIONS   = TYPE_OPTIONS;
  public LEVEL_OPTIONS  = LEVEL_OPTIONS;

  // ====== Route / Auth context ======
  companyId = 0;
  isOwner = false;

  // ====== Filters / Paging ======
  search    = signal<string>('');
  status    = signal<string>('');
  type      = signal<string>('');
  level     = signal<string>('');
  city      = signal<string>('');
  isRemote  = signal<boolean | null>(null);
  sort      = signal<JobQuery['sort']>('newest');

  page      = signal<number>(1);
  pageSize  = signal<number>(12);

  // ====== Data ======
  loading = signal<boolean>(false);
  error   = signal<string | null>(null);
  result  = signal<PagedResult<JobSummaryDto>>({
    items: [],
    total: 0,
    page: 1,
    pageSize: 12,
  });

  totalPages = computed(() =>
    Math.max(1, Math.ceil((this.result().total || 0) / (this.pageSize() || 1)))
  );

  private qpSub!: Subscription;

  ngOnInit(): void {
    this.companyId =
      Number(this.route.parent?.snapshot.paramMap.get('id') ??
             this.route.snapshot.paramMap.get('id')) || 0;

    this.isOwner = !!this.route.snapshot.data['isOwner'];

    this.qpSub = this.route.queryParamMap.subscribe((qp) => {
      this.page.set(Number(qp.get('page')) || 1);
      this.search.set(qp.get('q') || '');
      this.status.set(qp.get('status') || '');
      this.type.set(qp.get('type') || '');
      this.level.set(qp.get('level') || '');
      this.city.set(qp.get('city') || '');
      const remote = qp.get('remote');
      this.isRemote.set(remote === null ? null : remote === 'true');
      this.sort.set((qp.get('sort') as JobQuery['sort']) || 'newest');
      this.fetch();
    });

    effect(() => {
      const q: any = {
        page: this.page(),
        q: this.search() || undefined,
        status: this.status() || undefined,
        type: this.type() || undefined,
        level: this.level() || undefined,
        city: this.city() || undefined,
        remote: this.isRemote() === null ? undefined : String(this.isRemote()),
        sort: this.sort() || undefined,
      };
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: q,
        queryParamsHandling: 'merge',
      });
    });
  }

  ngOnDestroy(): void {
    this.qpSub?.unsubscribe();
  }

  // ====== Fetch ======
  fetch(): void {
    const q: JobQuery = {
      page: this.page(),
      pageSize: this.pageSize(),
      search: this.search() || undefined,
      status: this.status() || undefined,
      type: this.type() || undefined,
      level: this.level() || undefined,
      city: this.city() || undefined,
      isRemote: this.isRemote(),
      sort: this.sort(),
      includeOrdersCount: this.isOwner,
    };

    this.loading.set(true);
    this.error.set(null);

    this.api.getCompanyJobs(this.companyId, q).subscribe({
      next: (res) => { this.result.set(res); this.loading.set(false); },
      error: (err) => { this.error.set(err?.error?.message || 'فشل في جلب الوظائف'); this.loading.set(false); },
    });
  }

  // ====== Helpers عامة ======
  formatSalary(min?: number | null, max?: number | null) {
    if (min == null && max == null) return 'غير محدد';
    if (min != null && max != null) return `${min.toLocaleString()} - ${max.toLocaleString()}`;
    return (min ?? max)!.toLocaleString();
  }
  relative(dateIso: string) {
    const d = new Date(dateIso);
    const diff = Date.now() - d.getTime();
    const days = Math.floor(diff / 86400000);
    if (days <= 0)  return 'اليوم';
    if (days === 1) return 'أمس';
    if (days < 30)  return `${days} يوم`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months} شهر`;
    return `${Math.floor(months / 12)} سنة`;
  }

  // ====== تنقلات ======
  gotoJob(job: JobSummaryDto) { this.router.navigate(['/jobs', job.jobId]); }
  edit(job: JobSummaryDto)    { this.router.navigate(['../jobs', job.jobId, 'edit'], { relativeTo: this.route }); }
  applicants(job: JobSummaryDto) { this.router.navigate(['../jobs', job.jobId, 'applicants'], { relativeTo: this.route }); }
  toggleStatus(job: JobSummaryDto) {
    const next = job.jobStatus === 'Open' ? 'Paused' : 'Open';
    this.api.updateJobStatus(job.jobId, { jobStatus: next }).subscribe({ next: () => this.fetch() });
  }
  delete(job: JobSummaryDto) {
    if (!confirm(`حذف الوظيفة "${job.title}"؟`)) return;
    this.api.deleteJob(job.jobId).subscribe({ next: () => this.fetch() });
  }

  // ====== Helpers للعرض (عربي + أيقونات + آخر موعد) ======
  toArStatus(en?: string) { return en ? (STATUS_LABELS[en] ?? en) : ''; }
  toArType(en?: string)   { return en ? (TYPE_LABELS[en]   ?? en) : ''; }
  toArLevel(en?: string)  { return en ? (LEVEL_LABELS[en]  ?? en) : ''; }

  /** نص سطر المكان (مدينة فقط في الملخص، أو مدينة + محافظة إن كانت موجودة في الـ API) */
  cityLine(j: JobSummaryDto): string {
    const city = j.locationCity || 'غير محدد';
    // إن كان عندك locationState ضمن الملخص أضفه هنا:
    const state = (j as any).locationState as string | undefined;
    return state ? `${city}، ${state}` : city;
  }

  /** أيقونة نمط العمل */
  workModeIcon(j: JobSummaryDto): string {
    return j.isRemote ? '/icons/remote.svg' : '/icons/onsite.svg'; // استبدل المسارات بأيقوناتك
  }
  workModeText(j: JobSummaryDto): string { return j.isRemote ? 'عن بُعد' : 'حضوري'; }

  /** “آخر يوم للتقديم: 12‏/08‏/2025” إن توفرت jobDeadline/JobDeadline */
  deadlineText(j: any): string | null {
    const iso = j?.jobDeadline ?? j?.JobDeadline ?? null;
    if (!iso) return null;
    const end = new Date(iso);
    if (isNaN(end.getTime())) return null;
    const s = end.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: '2-digit' });
    // إن كانت الوظيفة مغلقة/ملغاة نوضح أنها انتهت
    const closed = ['closed', 'cancelled', 'filled'].includes(String(j?.jobStatus || '').toLowerCase());
    return closed ? `انتهى التقديم: ${s}` : `آخر يوم للتقديم: ${s}`;
  }

  statusKey(s?: string): 'open'|'paused'|'closed'|'filled'|'cancelled'|'default' {
    switch ((s ?? '').toLowerCase()) {
      case 'open': return 'open';
      case 'paused': return 'paused';
      case 'closed': return 'closed';
      case 'filled': return 'filled';
      case 'cancelled': return 'cancelled';
      default: return 'default';
    }
  }

  statusLabel(): string { return this.toArStatus(this.status()) || 'الحالة: الكل'; }
  typeLabel():   string { return this.toArType(this.type())     || 'النوع: الكل'; }
  levelLabel():  string { return this.toArLevel(this.level())   || 'المستوى: أي مستوى'; }
  remoteLabel(): string { return this.isRemote() === null ? 'نمط العمل: الكل' : (this.isRemote() ? 'عن بُعد' : 'حضوري'); }
  sortLabel(): string {
    switch (this.sort()) {
      case 'newest': return 'الفرز: الأحدث';
      case 'oldest': return 'الفرز: الأقدم';
      case 'salaryDesc': return 'الراتب الأعلى';
      case 'salaryAsc':  return 'الراتب الأدنى';
      default: return 'الفرز';
    }
  }

  closeDropdowns() { document.querySelectorAll('details.dd[open]').forEach((el) => el.removeAttribute('open')); }
  setStatus(v: string) { this.status.set(v || ''); this.page.set(1); this.fetch(); this.closeDropdowns(); }
  setType(v: string)   { this.type.set(v || '');   this.page.set(1); this.fetch(); this.closeDropdowns(); }
  setLevel(v: string)  { this.level.set(v || '');  this.page.set(1); this.fetch(); this.closeDropdowns(); }
  setRemote(v: ''|'true'|'false') {
    this.isRemote.set(v === '' ? null : v === 'true'); this.page.set(1); this.fetch(); this.closeDropdowns();
  }
  setSort(v: NonNullable<JobQuery['sort']>) { this.sort.set(v); this.page.set(1); this.fetch(); this.closeDropdowns(); }
  applyCity(val: string) { this.city.set((val||'').trim()); this.page.set(1); this.fetch(); this.closeDropdowns(); }
  resetAll() {
    this.search.set(''); this.status.set(''); this.type.set(''); this.level.set('');
    this.city.set(''); this.isRemote.set(null); this.sort.set('newest'); this.page.set(1); this.fetch(); this.closeDropdowns();
  }
}
