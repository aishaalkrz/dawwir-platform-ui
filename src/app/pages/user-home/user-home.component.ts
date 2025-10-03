
import { CommonModule } from '@angular/common';
import { Component,AfterViewInit ,Input, OnChanges, OnInit, SimpleChanges ,HostListener } from '@angular/core';
import { RouterModule } from '@angular/router';
import { JobSummaryDto } from 'libs/models/latest-jobs.model';
import { JobSearchDto } from 'libs/models/search-jobs.model';
import { JobsService } from 'src/app/services/latest-jobs.service';


interface Job {
  jobId: number;
  title: string;
  company: string;
  location: string;
  type: string;
  salary: string;
  jobStatus: string;
  logo:string;
  isRemote: boolean;
  experienceLevel: string;
  postedAt: Date;
}

@Component({
  selector: 'app-user-home',
  imports:[CommonModule,RouterModule],
  templateUrl: './user-home.component.html',
  styleUrls: ['./user-home.component.scss']
})
export class UserHomeComponent implements  OnInit, OnChanges ,AfterViewInit{

  ngAfterViewInit() {
  const menuToggle = document.querySelector<HTMLElement>('.mobile-menu-toggle');
  const navLinks = document.querySelector<HTMLElement>('.nav-links');

  menuToggle?.addEventListener('click', () => {
    navLinks?.classList.toggle('active');
  });
}



  @Input() criteria?: JobSearchDto;   

  jobs: JobSummaryDto[] = [];
  visibleJobsCount: number = 3;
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
    if (this.isEmptyCriteria(this.criteria)) {
      this.fetchLatest();         
    } else {
      this.fetchSearch(this.criteria!);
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
        // في وضع البحث: اعرض كل النتائج على الشاشات الكبيرة، وأول 3 على الصغيرة
        this.visibleJobsCount = this.isSmallScreen ? Math.min(3, this.jobs.length) : this.jobs.length;
        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.error = 'حدث خطأ أثناء البحث عن الوظائف.';
        this.loading = false;
      }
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

  @HostListener('window:resize') onResize(): void { this.checkScreenSize(); }
  checkScreenSize() {
    this.isSmallScreen = window.innerWidth <= 768;
    this.visibleJobsCount = this.isSmallScreen ? Math.min(3, this.jobs.length) : this.jobs.length;
  }
  get visibleJobs(): JobSummaryDto[] { return this.jobs.slice(0, this.visibleJobsCount); }
  showMore(): void { this.visibleJobsCount = this.jobs.length; }
  trackByJobId = (_: number, item: JobSummaryDto) => item.jobId;

 
}





