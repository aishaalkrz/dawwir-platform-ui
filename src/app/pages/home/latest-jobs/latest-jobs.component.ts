import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
/* eslint-disable @angular-eslint/prefer-inject */
/* eslint-disable @typescript-eslint/no-inferrable-types */
import { CommonModule } from '@angular/common';
import { Component, HostListener, Input, OnChanges, OnInit, SimpleChanges, ChangeDetectionStrategy } from '@angular/core';
import { RouterModule } from '@angular/router';
import { JobsService } from 'src/app/services/latest-jobs.service';
import { JobSearchDto, JobSummaryDto } from 'src/app/models/jobs.model';
import { LEVEL_LABELS, STATUS_LABELS, TYPE_LABELS } from 'src/app/models/shared.model';

@Component({
  selector: 'app-latest-jobs',
  standalone: true,
  imports: [FeedbackComponent, IconComponent, CommonModule, RouterModule],
  templateUrl: './latest-jobs.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./latest-jobs.component.scss'],
})
export class LatestJobsComponent implements OnInit, OnChanges {
  @Input() criteria?: JobSearchDto;

  jobs: JobSummaryDto[] = [];
  private readonly INITIAL_COUNT = 8;

visibleJobsCount = this.INITIAL_COUNT;        // ← نعرض 8 مبدئيًا
  isSmallScreen: boolean = false;

  loading = false;
  error?: string;

  constructor(private jobsService: JobsService) {}

  ngOnInit(): void {
    this.fetchLatest();
    this.checkScreenSize();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['criteria']) {
      if (!this.criteria || this.isEmptyCriteria(this.criteria)) {
        this.fetchLatest();
      } else {
        this.fetchSearch(this.criteria);
      }
    }
  }

  private isEmptyCriteria(c?: JobSearchDto): boolean {
    if (!c) return true;
    return !c.keyword && !c.city && !c.jobType && c.minSalary == null && c.isRemote == null;
  }

  private fetchLatest(): void {
    this.loading = true; this.error = undefined;
    this.jobsService.getLatest(20).subscribe({
      next: (data) => {
        this.jobs = (data ?? []).map(j => {
          const fixed = this.ensureMin(j.salaryMin, j.salaryMax);
          return {
            ...j,
            jobStatus: this.translateStatus(j.jobStatus),
            jobType: this.translateJobType(j.jobType),
            experienceLevel: this.translateExperience(j.experienceLevel),
            salaryMin: fixed.min,
            salaryMax: fixed.max,
          };
        });
        // اعرض 8 أو أقل إذا النتائج أقل من 8
        this.visibleJobsCount = Math.min(8, this.jobs.length);
        this.loading = false;
      },
      error: () => {
        console.error('Request failed');
        this.error = 'حدث خطأ أثناء جلب أحدث الوظائف.';
        this.loading = false;
      }
    });
  }

  private fetchSearch(c: JobSearchDto): void {
    this.loading = true; this.error = undefined;
    this.jobsService.searchJobs(c).subscribe({
      next: (data) => {
        this.jobs = (data ?? []).map(j => {
          const fixed = this.ensureMin(j.salaryMin, j.salaryMax);
          return {
            ...j,
            jobStatus: this.translateStatus(j.jobStatus),
            jobType: this.translateJobType(j.jobType),
            experienceLevel: this.translateExperience(j.experienceLevel),
            salaryMin: fixed.min,
            salaryMax: fixed.max,
          };
        });
        // أيضًا في البحث: ابدأ بـ 8
        this.visibleJobsCount = Math.min(8, this.jobs.length);
        this.loading = false;
      },
      error: () => {
        console.error('Request failed');
        this.error = 'حدث خطأ أثناء البحث عن الوظائف.';
        this.loading = false;
      }
    });
  }

  // ====== Helpers for Arabic labels & formatting ======
  private normMap(src: Record<string, string>) {
    const m: Record<string, string> = {};
    Object.entries(src).forEach(([k, v]) => (m[k.toLowerCase()] = v));
    return m;
  }
  private readonly typeMap  = this.normMap(TYPE_LABELS);
  private readonly levelMap = this.normMap(LEVEL_LABELS);
  private readonly statusMap = this.normMap(STATUS_LABELS);

  formatSalary(min?: number | null, max?: number | null) {
    if (min == null && max == null) return 'غير محدد';
    if (min != null && max != null) return `${min.toLocaleString()} - ${max.toLocaleString()}`;
    return (min ?? max ?? 0).toLocaleString();
  }

  statusKey(v?: string | null): 'open'|'paused'|'closed'|'filled'|'cancelled' {
    const s = (v ?? '').toLowerCase().trim();
    if (s === 'open') return 'open';
    if (s === 'paused') return 'paused';
    if (s === 'closed') return 'closed';
    if (s === 'filled') return 'filled';
    if (s === 'cancelled' || s === 'canceled') return 'cancelled';
    if (s.includes('متاح')) return 'open';
    if (s.includes('موقوف') || s.includes('متوق')) return 'paused';
    if (s.includes('مغلق')) return 'closed';
    if (s.includes('مكتمل')) return 'filled';
    if (s.includes('ملغ')) return 'cancelled';
    return 'closed';
  }

  toArStatus(v?: string | null) {
    const k = (v ?? '').toLowerCase();
    return this.statusMap[k] ?? v ?? '—';
  }

  toArType(v?: string | null) {
    const k = (v ?? '').toLowerCase();
    return this.typeMap[k] ?? v ?? '—';
  }

  toArLevel(v?: string | null) {
    const k = (v ?? '').toLowerCase();
    return this.levelMap[k] ?? v ?? '—';
  }

  trackByJobId = (_: number, j: JobSummaryDto) => j?.jobId;

  private translateStatus(status: string): string {
    switch ((status || '').toLowerCase()) {
      case 'open': return 'متاح';
      case 'closed': return 'غير متاحة';
      case 'paused': return 'موقوفة مؤقتاً';
      case 'filled': return 'تم التوظيف';
      case 'cancelled': return 'أُلغيت';
      case 'draft': return 'مسودة';
      default: return status || 'متاح';
    }
  }
  private translateJobType(t: string): string {
    switch ((t || '').toLowerCase()) {
      case 'full-time': return 'دوام كامل';
      case 'part-time': return 'دوام جزئي';
      case 'internship': return 'تدريب';
      case 'freelance': return 'عمل حر';
      default: return t || '';
    }
  }
  private translateExperience(x: string): string {
    switch ((x || '').toLowerCase()) {
      case 'entry': return 'Junior';
      case 'mid': return 'Mid';
      case 'senior': return 'Senior';
      case 'any': return 'Any';
      default: return x || 'Any';
    }
  }
  private ensureMin(min?: number, max?: number): { min?: number; max?: number } {
    if (min == null || max == null) return { min, max };
    return min <= max ? { min, max } : { min: max, max: min };
  }

  @HostListener('window:resize') onResize(): void {
    this.checkScreenSize();
  }

  // لا نعيد ضبط visibleJobsCount هنا — فقط نحدّث الفلاج
  checkScreenSize() {
    this.isSmallScreen = window.innerWidth <= 768;
  }

  get visibleJobs(): JobSummaryDto[] {
    return this.jobs.slice(0, this.visibleJobsCount);
  }

  // يزيد 8 عناصر في كل نقرة
  showMore(): void {
    this.visibleJobsCount = Math.min(this.visibleJobsCount + 8, this.jobs.length);
  }
  get isExpanded(): boolean {
  return this.jobs.length > 0 && this.visibleJobsCount >= this.jobs.length;
}

get hasMore(): boolean {
  return this.jobs.length > this.INITIAL_COUNT;
}

toggleMore(): void {
  this.visibleJobsCount = this.isExpanded
    ? Math.min(this.INITIAL_COUNT, this.jobs.length) // إخفاء (رجوع للـ 8)
    : this.jobs.length;                              // عرض الكل
}
}
