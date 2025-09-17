/* eslint-disable @angular-eslint/prefer-inject */
/* eslint-disable @typescript-eslint/no-inferrable-types */
import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit } from '@angular/core';
import { JobsService, JobSummaryDto } from 'src/app/services/latest-jobs.service';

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
        // تحويل الحالة للعرض بالعربية + ترتيب الراتب (تحسّبًا لو انقلب min/max)
        this.jobs = data.map(j => ({
          ...j,
          jobStatus: this.translateStatus(j.jobStatus),
          // لاحظ أن postedAt من النوع string (لو بدك Date استخدم new Date(j.postedAt))
          salaryMin: this.ensureMin(j.salaryMin, j.salaryMax).min,
          salaryMax: this.ensureMin(j.salaryMin, j.salaryMax).max
        }));

        this.checkScreenSize();
        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.error = 'حدث خطأ أثناء جلب أحدث الوظائف.';
        this.loading = false;
      }
    });
  }

  private translateStatus(status: string): string {
    // backend يعيد Open/Closed/Draft — نعرض عربي
    switch ((status || '').toLowerCase()) {
      case 'open': return 'متاح';
      case 'closed': return 'غير متاحة';
      case 'draft': return 'مسودة';
      default: return status || 'متاح';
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
    this.visibleJobsCount = this.isSmallScreen ? 3 : this.jobs.length;
  }

  get visibleJobs(): JobSummaryDto[] {
    return this.jobs.slice(0, this.visibleJobsCount);
  }

  showMore(): void {
    this.visibleJobsCount = this.jobs.length;
  }
}
