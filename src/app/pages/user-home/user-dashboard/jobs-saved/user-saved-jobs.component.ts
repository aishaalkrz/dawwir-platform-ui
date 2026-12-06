import { DialogComponent } from 'libs/shared/ui/dialog/dialog.component';
import { TableComponent } from 'libs/shared/ui/table/table.component';
import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import type { OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';
import { JobSummaryDto, JobDetailDto } from 'src/app/models/jobs.model';
import { JobApiService } from 'src/app/services/job-api.service';
import { EDU_LABELS, LEVEL_LABELS, STATUS_LABELS, TYPE_LABELS } from 'src/app/models/shared.model';

@Component({
  selector: 'app-user-saved-jobs',
  standalone: true,
  imports: [DialogComponent, TableComponent, FeedbackComponent, IconComponent, CommonModule, RouterLink],
  templateUrl: './user-saved-jobs.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./user-saved-jobs.component.scss'],
})
export class UserSavedJobsComponent implements OnInit {
  private api = inject(JobApiService);
  private notify = inject(NotificationService);

  loading = signal(false);
  error   = signal<string | null>(null);
  items   = signal<Array<JobSummaryDto & { isSaved?: boolean }>>([]);

  // Drawer
  drawerOpen    = signal(false);
  loadingDetail = signal(false);
  jobDetail     = signal<JobDetailDto | null>(null);

  // labels for drawer
  TYPE   = TYPE_LABELS;
  LEVEL  = LEVEL_LABELS;
  STATUS = STATUS_LABELS;
  EDU    = EDU_LABELS;

  ngOnInit() { this.fetch(); }

  fetch() {
    this.loading.set(true);
    this.error.set(null);
    this.api.getSavedJobs().subscribe({
      next: (arr: JobSummaryDto[]) => {
        const mapped = (arr || []).map(j => ({ ...j, isSaved: true }));
        this.items.set(mapped);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(e?.error?.message || 'تعذر تحميل الوظائف المحفوظة');
        this.loading.set(false);
      }
    });
  }

async toggleSave(j: JobSummaryDto & { isSaved?: boolean }, ev?: Event) {
    ev?.stopPropagation();

    const isSaved = !!j.isSaved;

    // عند إزالة الحفظ: اسأل المستخدم أولًا
    if (isSaved) {
      const ok = await this.notify.confirm('هل تريد إزالة الحفظ لهذه الوظيفة؟', 'تأكيد', {variant:'warning', confirmLabel:'إزالة الحفظ'});
      if (!ok) return; // المستخدم ألغى
    }

    const req = isSaved ? this.api.unsaveJob(j.jobId) : this.api.saveJob(j.jobId);

    req.subscribe({
      next: () => {
        if (isSaved) {
          this.items.set(this.items().filter(x => x.jobId !== j.jobId));
          this.notify.info('تمت الإزالة من المحفوظة', '', { positionClass: 'toast-top-center' });
        } else {
          j.isSaved = true;
          this.items.set([...this.items()]);
          this.notify.success('تمت الإضافة إلى المحفوظة', '', { positionClass: 'toast-top-center' });
        }
      },
      error: () => {
        this.notify.error('تعذر تنفيذ العملية', '', { positionClass: 'toast-top-center' });
      }
    });
  }

  // ====== mapping helpers ======
  private normalize(s?: string) {
    return (s ?? '').trim().toLowerCase().replace(/[\s\-_]/g, '');
  }
  private makeNormMap(src: Record<string, string>, synonyms: Record<string, string> = {}) {
    const out: Record<string, string> = {};
    for (const [valueEn, labelAr] of Object.entries(src)) out[this.normalize(valueEn)] = labelAr;
    for (const [syn, target] of Object.entries(synonyms)) {
      const canon = this.normalize(target);
      if (out[canon]) out[this.normalize(syn)] = out[canon];
    }
    return out;
  }
  private STATUS_N = this.makeNormMap(STATUS_LABELS, { canceled: 'Cancelled' });
  private TYPE_N   = this.makeNormMap(TYPE_LABELS, {
    fulltime: 'Full-Time', parttime: 'Part-Time',
    intern: 'Internship', internship: 'Internship',
    contract: 'Freelance', temporary: 'Freelance', project: 'Freelance',
  });
  private LEVEL_N  = this.makeNormMap(LEVEL_LABELS, {
    junior: 'Entry', entrylevel: 'Entry',
    middle: 'Mid', intermediate: 'Mid',
    sr: 'Senior', expert: 'Senior', lead: 'Senior',
    na: 'Any', none: 'Any',
  });

  statusLabel(v?: string) { return this.STATUS_N[this.normalize(v)] ?? v ?? '—'; }
  typeLabel(v?: string)   { return this.TYPE_N[this.normalize(v)] ?? v ?? '—'; }
  levelLabel(v?: string)  { return this.LEVEL_N[this.normalize(v)] ?? v ?? '—'; }

  statusKey(s?: string): 'open'|'paused'|'closed'|'filled'|'cancelled'|'default' {
    switch (this.normalize(s)) {
      case 'open': return 'open';
      case 'paused': return 'paused';
      case 'closed': return 'closed';
      case 'filled': return 'filled';
      case 'cancelled':
      case 'canceled': return 'cancelled';
      default: return 'default';
    }
  }

  formatSalary(min?: number | null, max?: number | null) {
    if (min == null && max == null) return 'غير محدد';
    const fmt = (n: number) => n.toLocaleString();
    if (min != null && max != null) return `${fmt(min)} - ${fmt(max)}`;
    return fmt((min ?? max) as number);
  }

  // ===== Drawer actions =====
  openDetail(j: JobSummaryDto) {
    this.drawerOpen.set(true);
    this.loadingDetail.set(true);
    this.jobDetail.set(null);

    this.api.getJobById(j.jobId).subscribe({
      next: (dto) => { this.jobDetail.set(dto); this.loadingDetail.set(false); },
      error: () => {
        this.loadingDetail.set(false);
        this.notify.error('تعذر تحميل تفاصيل الوظيفة', '', { positionClass: 'toast-top-center' });
      }
    });
  }

  closeDetail() {
    if (this.loadingDetail()) return;
    this.drawerOpen.set(false);
    this.jobDetail.set(null);
  }

  backdropClick(ev: MouseEvent) {
    // امنع الإغلاق إذا النقر كان داخل اللوحة
    const target = ev.target as HTMLElement;
    if (target.closest('.drawer__panel')) return;
    this.closeDetail();
  }

  trackById = (_: number, j: JobSummaryDto) => j.jobId;
}
