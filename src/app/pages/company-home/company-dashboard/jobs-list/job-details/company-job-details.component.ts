/* eslint-disable @typescript-eslint/no-inferrable-types */
import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';
import { JobApiService } from 'src/app/services/job-api.service';
import {
  JobDetailDto,
  LEVEL_LABELS,
  STATUS_LABELS,
  TYPE_LABELS,
  UpdateJobStatusDto,
  EDU_LABELS,                    // <-- أضف هذا
} from '../job-list.model';

function getParamDeep(route: ActivatedRoute, key: string): string | null {
  let r: ActivatedRoute | null = route;
  while (r) { const v = r.snapshot.paramMap.get(key); if (v) return v; r = r.parent; }
  return null;
}

@Component({
  selector: 'app-company-job-details',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './company-job-details.component.html',
  styleUrls: ['./company-job-details.component.scss'],
})
export class CompanyJobDetailsComponent {
  // DI
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api    = inject(JobApiService);
  private notify = inject(NotificationService);

  // ids
  companyId = Number(getParamDeep(this.route, 'id') ?? 0);
  jobId     = Number(this.route.snapshot.paramMap.get('jobId') ?? 0);

  // state
  loading = signal<boolean>(false);
  error   = signal<string | null>(null);
  job     = signal<JobDetailDto | null>(null);

  // عرض عربي
  toArType  = (v?: string) => v ? (TYPE_LABELS[v] ?? v) : '';
  toArStat  = (v?: string) => v ? (STATUS_LABELS[v] ?? v) : '';
  toArLevel = (v?: string) => v ? (LEVEL_LABELS[v] ?? v) : '';
  toArEdu   = (v?: string) => v ? (EDU_LABELS[v] ?? v) : '';   // <-- جديد

  // شارة الحالة
  statusVariant(s?: string) {
    switch ((s ?? '').toLowerCase()) {
      case 'open':     return 'ok';
      case 'paused':   return 'warn';
      case 'filled':
      case 'closed':
      case 'cancelled':return 'danger';
      default:         return 'neutral';
    }
  }

// helper
private normalizeDateString(d: string | null | undefined): Date | null {
  if (!d) return null;
  if (/\dT\d/.test(d)) return new Date(d); // ISO مع وقت
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (m) { const [ , y, mo, da ] = m; return new Date(+y, +mo - 1, +da, 0, 0, 0, 0); }
  return new Date(String(d).replace(' ', 'T'));
}

deadlineDate = computed<Date | null>(() => {
  const j = this.job(); if (!j?.JobDeadline) return null;
  return this.normalizeDateString(j.JobDeadline);
});

remainingText(_: JobDetailDto | null): string | null {
  const end = this.deadlineDate(); if (!end) return null;
  const endOfDay = new Date(end); endOfDay.setHours(23,59,59,999);
  const ms = endOfDay.getTime() - Date.now();
  if (ms <= 0) return 'انتهت مدة النشر';
  const hours = Math.floor(ms / 36e5), days = Math.floor(hours / 24);
  return days > 0 ? (hours % 24 ? `متبقّي: ${days} يوم و ${hours % 24} ساعة` : `متبقّي: ${days} يوم`)
                  : `متبقّي: ${hours} ساعة`;
}

remainingVariant(_: JobDetailDto | null): 'ok'|'warn'|'danger'|'neutral' {
  const end = this.deadlineDate(); if (!end) return 'neutral';
  const endOfDay = new Date(end); endOfDay.setHours(23,59,59,999);
  const days = Math.floor((endOfDay.getTime() - Date.now()) / 86400000);
  if (days < 0)  return 'danger';
  if (days <= 2) return 'danger';
  if (days <= 7) return 'warn';
  return 'ok';
}


  // تهيئة
  ngOnInit(): void { this.load(); }

load() {
  this.loading.set(true);
  this.error.set(null);

  this.api.getJobById(this.jobId).subscribe({
    next: (dto: any) => {
      // 🔧 توحيد اسم الحقل وتهيئته (مرة واحدة هنا)
      const jobFixed: any = {
        ...dto,
        JobDeadline: (dto?.JobDeadline ?? dto?.jobDeadline ?? null) || null
      };

      jobFixed.skills ??= [];
      jobFixed.categories ??= [];

      this.job.set(jobFixed);
      this.loading.set(false);
    },
    error: err => {
      const msg = err?.error?.message || 'تعذر تحميل تفاصيل الوظيفة';
      this.error.set(msg);
      this.loading.set(false);
    }
  });
}


  // إدارة الحالة
  setStatus(status: UpdateJobStatusDto['jobStatus']) {
    this.api.updateJobStatus(this.jobId, { jobStatus: status }).subscribe({
      next: () => { this.notify.success('تم تحديث الحالة'); this.load(); },
      error: () => this.notify.error('تعذر تحديث الحالة'),
    });
  }

  // حذف
  async onDelete() {
    const ok = await this.notify.confirm('هل تريد حذف هذه الوظيفة؟', 'تأكيد الحذف');
    if (!ok) return;
    this.api.deleteJob(this.jobId).subscribe({
      next: () => {
        this.notify.success('تم حذف الوظيفة');
        this.router.navigate(['/company', this.companyId, 'dashboard', 'jobs']);
      },
      error: () => this.notify.error('تعذر حذف الوظيفة'),
    });
  }

  // تنقّل
  back() {
    this.router.navigate(['/company', this.companyId, 'dashboard', 'jobs']);
  }

edit() {
  this.router.navigate([
    '/company',
    this.companyId,
    'dashboard',
    'jobs',
    this.jobId,
    'edit'
  ]);
}

}
