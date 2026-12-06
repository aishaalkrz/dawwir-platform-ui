import { PaginationComponent } from 'libs/shared/ui/pagination/pagination.component';
import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
// company-jobs.component.ts
import { Component, OnDestroy, OnInit, computed, effect, Injector, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { JobApiService } from 'src/app/services/job-api.service';

import { Subscription } from 'rxjs';
import { JobQuery, JobSummaryDto } from 'src/app/models/jobs.model';
import { LEVEL_LABELS, PagedResult, STATUS_LABELS, TYPE_LABELS } from 'src/app/models/shared.model';

@Component({
  selector: 'app-company-jobs',
  standalone: true,
  imports: [PaginationComponent, FeedbackComponent, IconComponent, CommonModule, FormsModule, RouterModule],
  templateUrl: './company-jobs.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./company-jobs.component.scss'],
})
export class CompanyJobsComponent implements OnInit, OnDestroy {
  // ====== DI ======
  private readonly injector = inject(Injector);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api    = inject(JobApiService);

  // ====== Route context ======
  companyId = 0;

  // ====== Filters / Paging (فقط ما يُستخدم في القالب) ======
  search   = signal<string>('');
  sort     = signal<JobQuery['sort']>('newest'); // افتراضي للأحدث
  page     = signal<number>(1);
  pageSize = signal<number>(12);

  // ====== Data ======
  loading = signal<boolean>(false);
  error   = signal<string | null>(null);
  result  = signal<PagedResult<JobSummaryDto>>({
    items: [],
    totalCount: 0,
    pageIndex: 1,
    pageSize: 12,
  });

  totalPages = computed(() =>
    Math.max(1, Math.ceil((this.result().totalCount || 0) / (this.pageSize() || 1)))
  );

  private qpSub!: Subscription;

  ngOnInit(): void {
    // companyId من المسار الأب/الحالي (حسب بنية راؤتك)
    this.companyId =
      Number(this.route.parent?.snapshot.paramMap.get('id') ??
             this.route.snapshot.paramMap.get('id')) || 0;

    // Hydrate من الـ Query Params المستخدمة فقط
    this.qpSub = this.route.queryParamMap.subscribe((qp) => {
      this.page.set(Number(qp.get('page')) || 1);
      this.search.set(qp.get('q') || '');
      const srt = (qp.get('sort') as JobQuery['sort']) || 'newest';
      this.sort.set(srt);
      this.fetch();
    });

    // مزامنة (page, q, sort) إلى URL
    effect(() => {
      const q = {
        page: this.page(),
        q: this.search() || undefined,
        sort: this.sort() || undefined,
      };
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: q,
        queryParamsHandling: 'merge',
      });
    }, { injector: this.injector });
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
      sort: this.sort(),
      // باقي الحقول (status/type/level/city/isRemote) غير مستخدمة الآن فنتركها
    };

    this.loading.set(true);
    this.error.set(null);

    this.api.getCompanyJobs(this.companyId, q).subscribe({
      next: (res) => { this.result.set(res); this.loading.set(false); },
      error: (err) => { this.error.set(err?.error?.message || 'فشل في جلب الوظائف'); this.loading.set(false); },
    });
  }

  // ====== تنقل ======
  // يذهب إلى route: jobs/:jobId كنَفْس تعريفك
  gotoJob(job: JobSummaryDto) {
    this.router.navigate(['company', this.companyId, 'dashboard', 'jobs', job.jobId]);
  }

  // ====== Helpers للعرض ======
  formatSalary(min?: number | null, max?: number | null) {
    if (min == null && max == null) return 'غير محدد';
    if (min != null && max != null) return `${min.toLocaleString()} - ${max.toLocaleString()}`;
    return min != null ? min.toLocaleString() : max != null ? max.toLocaleString() : 'غير محدد';
  }

  toArStatus(en?: string) { return en ? (STATUS_LABELS[en] ?? en) : ''; }
  toArType(en?: string)   { return en ? (TYPE_LABELS[en]   ?? en) : ''; }
  toArLevel(en?: string)  { return en ? (LEVEL_LABELS[en]  ?? en) : ''; }

  /** “آخر يوم للتقديم …” إن وُجد، أو عبارة منتهية */
  deadlineText(j: JobSummaryDto & { jobDeadline?: string | null; JobDeadline?: string | null }): string | null {
    const iso = j?.jobDeadline ?? j?.JobDeadline ?? null;
    if (!iso) return null;
    const end = new Date(iso);
    if (isNaN(end.getTime())) return null;
    const s = end.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: '2-digit' });
    const closed = ['closed', 'cancelled', 'filled'].includes(String(j?.jobStatus || '').toLowerCase());
    return closed ? `انتهى التقديم: ${s}` : `آخر يوم للتقديم: ${s}`;
  }

  /** خريطة الحالات الخمس للـ data-status */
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

  // trackBy
  trackByJobId = (_: number, j: JobSummaryDto) => j.jobId;
}
