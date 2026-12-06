import { SkeletonComponent } from 'libs/shared/ui/feedback/skeleton.component';
import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import type { OnInit } from '@angular/core';
import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';
import { JobApiService } from 'src/app/services/job-api.service';
import {JobDetailDto,UpdateJobStatusDto,} from '../../../../../models/jobs.model';
import { EDU_LABELS, LEVEL_LABELS, STATUS_LABELS, TYPE_LABELS } from 'src/app/models/shared.model';

function getParamDeep(route: ActivatedRoute, key: string): string | null {
  let r: ActivatedRoute | null = route;
  while (r) { const v = r.snapshot.paramMap.get(key); if (v) return v; r = r.parent; }
  return null;
}

@Component({
  selector: 'app-company-job-details',
  standalone: true,
  imports: [SkeletonComponent, FeedbackComponent, IconComponent, CommonModule],
  templateUrl: './company-job-details.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./company-job-details.component.scss'],
})
export class CompanyJobDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api    = inject(JobApiService);
  private notify = inject(NotificationService);

  companyId = Number(getParamDeep(this.route, 'id') ?? 0);
  jobId     = Number(this.route.snapshot.paramMap.get('jobId') ?? 0);

  loading = signal<boolean>(false);
  error   = signal<string | null>(null);
  job     = signal<JobDetailDto | null>(null);

  // عربي
  toArType  = (v?: string) => v ? (TYPE_LABELS[v] ?? v) : '';
  toArStat  = (v?: string) => v ? (STATUS_LABELS[v] ?? v) : '';
  toArLevel = (v?: string) => v ? (LEVEL_LABELS[v] ?? v) : '';
  toArEdu   = (v?: string) => v ? (EDU_LABELS[v] ?? v) : '';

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

  // مواعيد
  private normalizeDateString(d: string | null | undefined): Date | null {
    if (!d) return null;
    if (/\dT\d/.test(d)) return new Date(d);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
    if (m) { const [, y, mo, da] = m; return new Date(+y, +mo - 1, +da, 0, 0, 0, 0); }
    return new Date(String(d).replace(' ', 'T'));
  }

  deadlineDate = computed<Date | null>(() => {
    const j = this.job(); if (!j?.JobDeadline) return null;
    return this.normalizeDateString(j.JobDeadline);
  });

  isExpired = computed<boolean>(() => {
    const end = this.deadlineDate();
    if (!end) return false;
    const endOfDay = new Date(end); endOfDay.setHours(23, 59, 59, 999);
    return endOfDay.getTime() < Date.now();
  });

  remainingText(): string | null {
    const end = this.deadlineDate(); if (!end) return null;
    const eod = new Date(end); eod.setHours(23,59,59,999);
    const ms = eod.getTime() - Date.now();
    if (ms <= 0) return 'انتهت مدة النشر';
    const hours = Math.floor(ms / 36e5), days = Math.floor(hours / 24);
    return days > 0 ? (hours % 24 ? `متبقّي: ${days} يوم و ${hours % 24} ساعة` : `متبقّي: ${days} يوم`)
                    : `متبقّي: ${hours} ساعة`;
  }

  remainingVariant(): 'ok'|'warn'|'danger'|'neutral' {
    const end = this.deadlineDate(); if (!end) return 'neutral';
    const eod = new Date(end); eod.setHours(23,59,59,999);
    const days = Math.floor((eod.getTime() - Date.now()) / 86400000);
    if (days < 0)  return 'danger';
    if (days <= 2) return 'danger';
    if (days <= 7) return 'warn';
    return 'ok';
  }

  // init
  ngOnInit(): void { this.load(); }

  load() {
    this.loading.set(true);
    this.error.set(null);

    this.api.getJobById(this.jobId).subscribe({
      next: (dto: any) => {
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

  // إدارة الحالة بتأكيد + منع عند انتهاء الموعد
  statusBusy = signal<boolean>(false);

  async changeStatus(status: UpdateJobStatusDto['jobStatus']) {
    // إذا انتهى الموعد → امنع واسمح بالانتقال للتعديل
    if (this.isExpired()) {
      const goEdit = await this.notify.confirm(
        'لا يمكن تغيير الحالة لأن آخر موعد قد انتهى. هل تريد تعديل التاريخ الآن؟',
        'لا يمكن تغيير الحالة', {variant:'default', confirmLabel:'تعديل التاريخ'}
      );
      if (goEdit) this.edit();
      return;
    }

    const ar = this.toArStat(status);
    const ok = await this.notify.confirm(`هل تريد تغيير حالة الوظيفة إلى «${ar}»؟`, 'تأكيد تغيير الحالة', {variant:'warning', confirmLabel:'تغيير الحالة'});
    if (!ok) return;

    this.statusBusy.set(true);
    this.api.updateJobStatus(this.jobId, { jobStatus: status }).subscribe({
      next: () => {
        this.statusBusy.set(false);
        this.notify.success('تم تحديث الحالة');
        this.load();
      },
      error: () => {
        this.statusBusy.set(false);
        this.notify.error('تعذر تحديث الحالة');
      },
    });
  }

  // حذف
  async onDelete() {
    const ok = await this.notify.confirm('هل تريد حذف هذه الوظيفة؟', 'تأكيد الحذف', {variant:'danger', confirmLabel:'حذف الوظيفة', entity:this.job() ? {name:this.job()!.title, icon:'briefcase'} : undefined, warning:'سيتم حذف الوظيفة المحددة.'});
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
    this.router.navigate(['/company', this.companyId, 'dashboard', 'jobs', this.jobId, 'edit']);
  }

  isClosed(): boolean {
  const s = this.job()?.jobStatus ?? '';
  return s.toLowerCase() === 'closed';
}

statusKey(s?: string): 'open'|'paused'|'closed'|'filled'|'cancelled'|'neutral' {
  switch ((s ?? '').toLowerCase()) {
    case 'open':      return 'open';       // أخضر
    case 'paused':    return 'paused';     // أصفر
    case 'closed':    return 'closed';     // رمادي
    case 'filled':    return 'filled';     // أزرق
    case 'cancelled': return 'cancelled';  // أحمر
    default:          return 'neutral';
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
