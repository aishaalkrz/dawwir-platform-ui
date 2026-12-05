import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import type { OnInit } from '@angular/core';
import { CommonModule, Location as NgLocation } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';
import { AuthService } from 'libs/data-access/auth/auth.service';
import { JobApiService } from 'src/app/services/job-api.service';
import { OrdersService } from 'src/app/services/orders.service';
import { JobDetailDto } from 'src/app/models/jobs.model';
import { EDU_LABELS, LEVEL_LABELS, STATUS_LABELS, TYPE_LABELS } from 'src/app/models/shared.model';
import { UploadService } from 'src/app/services/upload.service';
import { ProfileCompletenessStore } from 'src/app/services/profile-completeness.store';
import { ProfileGateService } from 'src/app/services/profile-gate.service';

@Component({
  selector: 'app-user-job-detail',
  standalone: true,
  imports: [FeedbackComponent, IconComponent, CommonModule, FormsModule],
  templateUrl: './user-job-detail.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./user-job-detail.component.scss'],
})
export class UserJobDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private gate = inject(ProfileGateService);
  private api = inject(JobApiService);
  private orders = inject(OrdersService);
  private notify = inject(NotificationService);
  private auth = inject(AuthService);
  private upload = inject(UploadService);
  private location = inject(NgLocation);

  store = inject(ProfileCompletenessStore);

  statusLbl = STATUS_LABELS;
  typeLbl = TYPE_LABELS;
  levelLbl = LEVEL_LABELS;
  eduLbl = EDU_LABELS;

  jobId = Number(this.route.snapshot.paramMap.get('jobId') ?? 0);

  loading = signal(false);
  error = signal<string | null>(null);
  job = signal<JobDetailDto | null>(null);

  isApplyOpen = signal(false);
  applyBusy = signal(false);
  applyError = signal<string | null>(null);
  applySuccess = signal(false);
  appliedAlready = signal(false);

  coverLetter = '';
  cvFile = signal<File | null>(null);

  private normalizeDateString(d: string | null | undefined): Date | null {
    if (!d) return null;
    if (/\dT\d/.test(d)) return new Date(d);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
    if (m) {
      const [, y, mo, da] = m;
      return new Date(+y, +mo - 1, +da, 0, 0, 0, 0);
    }
    return new Date(String(d).replace(' ', 'T'));
  }

  deadlineDate = computed<Date | null>(() => {
    const j = this.job();
    const raw =
      (j as any)?.jobDeadline ??
      (j as any)?.JobDeadline ??
      (j as any)?.deadline ??
      (j as any)?.applicationDeadline ??
      null;

    return this.normalizeDateString(raw);
  });

  isExpired = computed<boolean>(() => {
    const end = this.deadlineDate();
    if (!end) return false;
    const eod = new Date(end);
    eod.setHours(23, 59, 59, 999);
    return eod.getTime() < Date.now();
  });

  remainingText = computed<string | null>(() => {
    const end = this.deadlineDate();
    if (!end) return null;
    const eod = new Date(end);
    eod.setHours(23, 59, 59, 999);
    const ms = eod.getTime() - Date.now();
    if (ms <= 0) return 'انتهت مدة التقديم';
    const hours = Math.floor(ms / 36e5);
    const days = Math.floor(hours / 24);
    return days > 0
      ? hours % 24
        ? `متبقّي: ${days} يوم و ${hours % 24} ساعة`
        : `متبقّي: ${days} يوم`
      : `متبقّي: ${hours} ساعة`;
  });

  ngOnInit() {
    this.load();
    this.gate.showFloatingUntilComplete(); // تذكير لطيف دائمًا
  }

  private load() {
    this.loading.set(true);
    this.error.set(null);

    this.api.getJobById(this.jobId).subscribe({
      next: (dto: any) => {
        const fixed: any = {
          ...dto,
          postedAt: dto?.postedAt ?? dto?.posted_at ?? dto?.createdAt ?? dto?.created_at ?? null,
          jobDeadline: dto?.jobDeadline ?? dto?.JobDeadline ?? dto?.deadline ?? dto?.applicationDeadline ?? null,
          skills: Array.isArray(dto?.skills) ? dto.skills : [],
          categories: Array.isArray(dto?.categories) ? dto.categories : [],
        };
        fixed.JobDeadline = fixed.jobDeadline;

        this.job.set(fixed);
        this.loading.set(false);
        this.checkAppliedState();
      },
      error: (err) => {
        this.error.set(err?.error?.message || 'تعذر تحميل تفاصيل الوظيفة');
        this.loading.set(false);
      },
    });
  }

  private checkAppliedState() {
    const uid = this.auth.getUserId?.() ?? null;
    if (!uid) {
      this.appliedAlready.set(false);
      return;
    }

    this.orders.getMyOrders().subscribe({
      next: (res: any) => {
        const arr: any[] = Array.isArray(res) ? res : (res?.data ?? []);
        const found = arr.some((o) => o?.jobId === this.jobId);
        this.appliedAlready.set(found);
      },
      error: () => this.appliedAlready.set(false),
    });
  }

  async openApply() {
    const uid = this.auth.getUserId?.() ?? null;
    if (!uid) {
      this.router.navigate(['/auth/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }

    // ❗️جديد: لا نفتح نافذة التقديم إلا إذا الملف مكتمل 100%
    if (!this.store.isCompleteStrict()) {
      await this.gate.ensureCompleteOrPrompt(false); // يفتح مودال blocking بلا "تخطي"
      this.notify.warning('لا يمكنك فتح التقديم قبل إكمال ملفك.');
      return;
    }

    if (this.appliedAlready()) {
      this.notify.info('لقد قدّمت لهذه الوظيفة سابقًا');
      return;
    }

    const jobCompanyId =
      (this.job() as any)?.companyId ??
      (this.job() as any)?.CompanyId ??
      null;

    if (this.auth.isMemberOfCompany(Number(jobCompanyId))) {
      const cname =
        (this.job() as any)?.companyName ??
        (this.job() as any)?.CompanyName ??
        (this.job() as any)?.company_name ??
        null;

      this.notify.warning(
        `لا يمكنك التقديم على وظيفة في شركة أنت موظّف فيها${cname ? ` (${cname})` : ''}.`
      );
      return;
    }

    this.applyError.set(null);
    this.applySuccess.set(false);
    this.isApplyOpen.set(true);
  }

  closeApply() {
    if (this.applyBusy()) return;
    this.isApplyOpen.set(false);
  }

  onCvChange(e: Event) {
    this.applyError.set(null);
    const input = e.target as HTMLInputElement;
    const file = (input.files && input.files[0]) || null;
    if (!file) {
      this.cvFile.set(null);
      return;
    }

    const okExt = ['pdf', 'doc', 'docx', 'rtf'];
    const ext = file.name.toLowerCase().split('.').pop() || '';
    const maxBytes = 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      this.applyError.set('حجم الملف أكبر من 5MB');
      this.cvFile.set(null);
      return;
    }
    if (!okExt.includes(ext)) {
      this.applyError.set('نوع الملف غير مسموح');
      this.cvFile.set(null);
      return;
    }

    this.cvFile.set(file);
  }

  formatSalary(min?: number | null, max?: number | null) {
    if (min == null && max == null) return null;
    const fmt = (n: number) => {
      try {
        return n.toLocaleString('en-US');
      } catch {
        return String(n);
      }
    };
    if (min != null && max != null) return `${fmt(min)}–${fmt(max)} USD`;
    return `${fmt((min ?? max) as number)} USD`;
  }

  validateForm(): string | null {
    if (!this.cvFile()) return 'السيرة الذاتية مطلوبة';
    return null;
  }

  submitApplication() {
    if (this.isExpired()) { this.notify.warning('انتهت مدة التقديم'); return; }
    const status = (this.job()?.jobStatus || '').toLowerCase();
    if (status && status !== 'open') { this.notify.warning('هذه الوظيفة غير متاحة للتقديم'); return; }
    if (this.appliedAlready()) { this.notify.info('لقد قدّمت لهذه الوظيفة سابقًا'); return; }
    if (this.applyBusy()) return;

    // فحص صارم عند الإرسال + فتح blocking إن غير مكتمل
    this.gate.ensureCompleteOrPrompt(false).then(ok => {
      if (!ok) {
        this.notify.warning('لا يمكنك التقديم لأن ملفك غير مكتمل. أكمل بياناتك أولاً.');
        return;
      }

      // تابع الإرسال كالمعتاد
      this.applyError.set(null);
      this.applySuccess.set(false);

      const file = this.cvFile();
      if (!file) {
        this.applyError.set('الرجاء اختيار السيرة الذاتية');
        this.notify.warning('الرجاء اختيار السيرة الذاتية');
        return;
      }

      this.applyBusy.set(true);

      this.upload.uploadResume(file).subscribe({
        next: (res) => {
          const resumePath = res.path;
          this.orders.submitOrder(this.jobId, resumePath, this.coverLetter || null).subscribe({
            next: () => {
              this.applyBusy.set(false);
              this.applySuccess.set(true);
              this.appliedAlready.set(true);
              this.notify.success('تم إرسال طلبك بنجاح ', '', { positionClass: 'toast-top-center' });
              this.cvFile.set(null);
              this.coverLetter = '';
              setTimeout(() => this.closeApply(), 800);
            },
            error: (e) => {
              this.applyBusy.set(false);
              const msg = this.mapOrderError(e);
              this.applyError.set(msg);
              this.notify.error(msg);
            },
          });
        },
        error: (e) => {
          this.applyBusy.set(false);
          const msg = this.mapOrderError(e);
          this.applyError.set(msg);
          this.notify.error(msg);
        },
      });
    });
  }

  mapOrderError(e: HttpErrorResponse) {
    const key = (e?.error?.code || e?.error?.message || '').toString().toUpperCase();
    if (e.status === 409 || key.includes('ALREADY_APPLIED')) return 'لقد قدّمت لهذه الوظيفة سابقًا';
    if (e.status === 403 || key.includes('CANNOT_APPLY_TO_OWN_COMPANY')) return 'لا يمكنك التقديم على وظيفة في شركة أنت موظّف فيها.';
    if (e.status === 404 || key.includes('JOB_NOT_FOUND')) return 'الوظيفة غير موجودة';
    if (e.status === 422 || key.includes('DEADLINE_PASSED')) return 'انتهت مدة التقديم';
    return 'حدث خطأ أثناء إرسال الطلب';
  }

  apply() {
    this.router.navigate(['/user', 'jobs', this.jobId, 'apply']);
  }

  goBack() {
    if (history.length > 1) {
      this.location.back();
    }
  }
}
