/* eslint-disable @angular-eslint/prefer-inject */
/* eslint-disable @typescript-eslint/no-inferrable-types */
import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit } from '@angular/core';
import { JobSummaryDto } from '../../../../../libs/models/latest-jobs.model';
import { JobsService } from '../../../../../libs/data-access/services/latest-jobs.service';

@Component({
  selector: 'app-latest-jobs',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './latest-jobs.component.html',
  styleUrls: ['./latest-jobs.component.scss'],
})
export class LatestJobsComponent implements OnInit {
  jobs: JobSummaryDto[] = [];
  visibleJobsCount: number = 3; // عدد الكروت الافتراضي
  isSmallScreen: boolean = false;

  loading = false;
  error?: string;

  constructor(private jobsService: JobsService) {}

  ngOnInit(): void {
    this.fetchLatest();
    this.checkScreenSize();
  }

  private fetchLatest(): void {
    this.loading = true;
    this.error = undefined;

    this.jobsService.getLatest(20).subscribe({
      next: (data) => {
        // ترجمة القيم للعرض بالعربية + ترتيب الراتب (لو min/max مقلوبة)
        this.jobs = (data ?? []).map(j => {
          const fixed = this.ensureMin(j.salaryMin, j.salaryMax);
          return {
            ...j,
            jobStatus: this.translateStatus(j.jobStatus),
            jobType: this.translateJobType(j.jobType),
            experienceLevel: this.translateExperience(j.experienceLevel),
            // postedAt مذكورة كسلسلة في الواجهة؛ الأنابيب تقبل string ISO عادي
            salaryMin: fixed.min,
            salaryMax: fixed.max,
          };
        });

        this.checkScreenSize();
        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.error = 'حدث خطأ أثناء جلب أحدث الوظائف.';
        this.loading = false;
      },
    });
  }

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

  checkScreenSize() {
    this.isSmallScreen = window.innerWidth <= 768;
    this.visibleJobsCount = this.isSmallScreen ? Math.min(3, this.jobs.length) : this.jobs.length;
  }

  get visibleJobs(): JobSummaryDto[] {
    return this.jobs.slice(0, this.visibleJobsCount);
  }

  showMore(): void {
    // على الشاشات الصغيرة: أظهر كل شيء
    this.visibleJobsCount = this.jobs.length;
  }

  trackByJobId = (_: number, item: JobSummaryDto) => item.jobId;
}
