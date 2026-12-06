import { PaginationComponent } from 'libs/shared/ui/pagination/pagination.component';
import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
/* eslint-disable @typescript-eslint/no-non-null-assertion */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @angular-eslint/use-lifecycle-interface */

import { CommonModule } from '@angular/common';
import { Component, computed, effect, Injector, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { JobApiService } from 'src/app/services/job-api.service';
import { LEVEL_LABELS, PagedResult, STATUS_LABELS, TYPE_LABELS } from '../../../../models/shared.model';
import { NotificationService } from 'libs/shared/ui/notification';
import { forkJoin } from 'rxjs';
import { JobQuery, JobSummaryDto} from 'src/app/models/jobs.model';

@Component({
  selector: 'app-user-jobs',
  standalone: true,
  imports: [PaginationComponent, FeedbackComponent, IconComponent, CommonModule, FormsModule, RouterLink],
  templateUrl: './user-jobs.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./user-jobs.component.scss'],
})
export class UserJobsComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(JobApiService);
  private notify = inject(NotificationService);

  savedIds = signal<Set<number>>(new Set<number>());

  readonly CATEGORIES = [
    { key: 'design',   label: 'تصميم' },
    { key: 'dev',      label: 'برمجة' },
    { key: 'analysis', label: 'تحليل' },
    { key: 'photo',    label: 'تصوير' },
  ] as const;

  // ===== الحالة العامة =====
  search = signal<string>('');
  selectedCategory = signal<string | null>(null);
  page = signal<number>(1);
  pageSize = signal<number>(12);

  // يدعم newest | oldest | salaryDesc | salaryAsc
  sort = signal<JobQuery['sort']>('newest');

  loading = signal<boolean>(false);
  error = signal<string | null>(null);

  result = signal<PagedResult<JobSummaryDto>>({
    items: [],
    totalCount: 0,
    pageIndex: 1,
    pageSize: 12,
  });

  totalPages = computed(() =>
    Math.max(1, Math.ceil((this.result().totalCount || 0) / (this.pageSize() || 1)))
  );

  private qpSub: any;

  // ===== تطبيع نص عام =====
  private normalize(s?: string): string {
    return (s ?? '').trim().toLowerCase().replace(/[\s\-_]/g, '');
  }

  // خرائط عرض عربية (نحوّلها إلى قاموس مفاتيح مُطبّعة)
  private readonly statusMap = this.makeNormMap(STATUS_LABELS);
  private readonly typeMap   = this.makeNormMap(TYPE_LABELS);
  private readonly levelMap  = this.makeNormMap(LEVEL_LABELS);

  private makeNormMap(src: Record<string, string>) {
    const out: Record<string, string> = {};
    Object.entries(src).forEach(([en, ar]) => (out[this.normalize(en)] = ar));
    return out;
  }

  // ===== دورة الحياة =====
  private readonly injector = inject(Injector);

  ngOnInit(): void {
    this.qpSub = this.route.queryParamMap.subscribe((qp) => {
      this.page.set(Number(qp.get('page')) || 1);
      this.search.set(qp.get('q') || '');
      this.selectedCategory.set((qp.get('cat') as any) || null);

      const s = (qp.get('sort') as JobQuery['sort']) || 'newest';
      this.sort.set(s);

      this.fetch(); // يجلب الوظائف + IDs المحفوظة معًا
    });

    // مزامنة الـ query string دائمًا
    effect(() => {
      const q: any = {
        page: this.page(),
        q: this.search() || undefined,
        cat: this.selectedCategory() || undefined,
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
    this.qpSub?.unsubscribe?.();
  }

  // ===== handlers =====
  onSearchChange(v: string) {
    this.search.set(v);
  }
  onSearch(ev?: Event) {
    ev?.preventDefault();
    this.page.set(1);
    this.fetch();
  }
  clearSearch() {
    this.search.set('');
    this.page.set(1);
    this.fetch();
  }
  selectCategory(cat: string | null) {
    this.selectedCategory.set(cat);
    this.page.set(1);
    this.fetch();
  }

  // ===== جلب الوظائف + IDs المحفوظة سويًا =====
  fetch(): void {
    this.loading.set(true);
    this.error.set(null);

    const q: JobQuery = {
      search: this.search() || undefined,
      sort: this.sort(),
      // مبدئيًا نرسل ما نحتاجه فقط. بإمكانك تمرير page/pageSize للسيرفر إن صار Paged.
    };

    forkJoin({
      jobs: this.api.searchJobs(q),
      saved: this.api.getSavedIds(),  // /users/me/saved-ids
    }).subscribe({
      next: ({ jobs, saved }) => {
        const savedSet = new Set<number>(saved ?? []);
        this.savedIds.set(savedSet);

        // فلاتر محلية إضافية إن لزم
        const byKeyword  = jobs.filter((j) => this.filterByTitle(j));
        const byCategory = byKeyword.filter((j) => this.filterByCategory(j));

        // ترتيب محلي (fallback) إن لم يطبّق السيرفر
        const sorted = this.clientSort(byCategory, this.sort());

        // علّم المحفوظة
        for (const it of sorted) it.isSaved = savedSet.has(it.jobId);

        // ترقيم صفحات محلي
        const start = (this.page() - 1) * this.pageSize();
        const paged = sorted.slice(start, start + this.pageSize());

        this.result.set({
          items: paged,
          totalCount: sorted.length,
          pageIndex: this.page(),
          pageSize: this.pageSize(),
        });
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.message || 'فشل في جلب الوظائف');
        this.loading.set(false);
      },
    });
  }

  // ترتيب محلي يدعم قيم sort الجديدة
  private clientSort(list: JobSummaryDto[], sort: JobQuery['sort']) {
    const arr = list.slice();
    switch (sort) {
      case 'oldest':
        return arr.reverse(); // بافتراض النتائج من السيرفر already newest
      case 'salaryDesc':
        return arr.sort((a, b) => (b.salaryMax ?? b.salaryMin ?? 0) - (a.salaryMax ?? a.salaryMin ?? 0));
      case 'salaryAsc':
        return arr.sort((a, b) => (a.salaryMin ?? a.salaryMax ?? 0) - (b.salaryMin ?? b.salaryMax ?? 0));
      case 'newest':
      default:
        return arr; // الأحدث أولاً كما تصل
    }
  }

  toggleSave(j: JobSummaryDto, ev: MouseEvent) {
    ev.stopPropagation();

    const isSaved = !!j.isSaved;
    const done = () => {
      const set = new Set(this.savedIds());
      if (isSaved) {
        set.delete(j.jobId);
        this.notify.info('تمت إزالة الوظيفة من المحفوظة','',{positionClass : 'toast-top-center'});
      } else {
        set.add(j.jobId);
        this.notify.success('تم حفظ الوظيفة' ,'', {positionClass : 'toast-top-center'});
      }
      this.savedIds.set(set);
      j.isSaved = !isSaved;
    };

    (isSaved ? this.api.unsaveJob(j.jobId) : this.api.saveJob(j.jobId)).subscribe({
      next: done,
      error: () => this.notify.error('تعذر تنفيذ العملية','',{positionClass : 'toast-top-center'}),
    });
  }

  // ===== فلاتر محلية =====
  private filterByTitle(j: JobSummaryDto): boolean {
    const q = this.normalize(this.search());
    if (!q) return true;
    return this.normalize(j.title).includes(q);
  }

  private filterByCategory(j: JobSummaryDto): boolean {
    const key = this.selectedCategory();
    if (!key) return true;
    switch (key) {
      case 'design':   return /تصميم|مصمم/i.test(j.title);
      case 'dev':      return /برمجة|مطور|Developer/i.test(j.title);
      case 'analysis': return /تحليل|محلل/i.test(j.title);
      case 'photo':    return /تصوير|مصوّر/i.test(j.title);
      default:         return true;
    }
  }

  // ===== Helpers (تعريب بالاعتماد على الخرائط) =====
  formatSalary(min?: number | null, max?: number | null) {
    if (min == null && max == null) return 'غير محدد';
    if (min != null && max != null) return `${min.toLocaleString()} - ${max.toLocaleString()}`;
    return (min ?? max)!.toLocaleString();
  }

  toArStatus(en?: string) {
    const k = this.normalize(en);
    return this.statusMap[k] ?? en ?? '—';
  }

  toArType(en?: string) {
    const k = this.normalize(en);
    return this.typeMap[k] ?? en ?? '—';
  }

  toArLevel(en?: string) {
    const k = this.normalize(en);
    return this.levelMap[k] ?? en ?? '—';
  }

  deadlineText(j: any): string | null {
    const iso = j?.jobDeadline ?? j?.JobDeadline ?? null;
    if (!iso) return null;
    const end = new Date(iso);
    if (isNaN(end.getTime())) return null;
    const s = end.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: '2-digit' });
    const closed = ['closed', 'cancelled', 'filled'].includes(String(j?.jobStatus || '').toLowerCase());
    return closed ? `انتهى التقديم: ${s}` : `آخر يوم للتقديم: ${s}`;
  }

  statusKey(s?: string): 'open' | 'paused' | 'closed' | 'filled' | 'cancelled' | 'default' {
    switch ((s ?? '').toLowerCase()) {
      case 'open': return 'open';
      case 'paused': return 'paused';
      case 'closed': return 'closed';
      case 'filled': return 'filled';
      case 'cancelled': return 'cancelled';
      default: return 'default';
    }
  }

  trackByJobId = (_: number, j: JobSummaryDto) => j.jobId;

  gotoJob(j: JobSummaryDto) {
    this.router.navigate(['/user/jobs', j.jobId]);
  }
}
