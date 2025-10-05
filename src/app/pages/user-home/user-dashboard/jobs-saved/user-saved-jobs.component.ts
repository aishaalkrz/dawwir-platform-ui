import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';
import { JobSummaryDto } from 'src/app/models/jobs.model';
import { JobApiService } from 'src/app/services/job-api.service';
import { EDU_LABELS, LEVEL_LABELS, STATUS_LABELS, TYPE_LABELS } from 'src/app/models/shared.model';

@Component({
  selector: 'app-user-saved-jobs',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './user-saved-jobs.component.html',
  styleUrls: ['./user-saved-jobs.component.scss'],
})
export class UserSavedJobsComponent {
  private api = inject(JobApiService);
  private notify = inject(NotificationService);

  loading = signal(false);
  error   = signal<string | null>(null);
  items   = signal<Array<JobSummaryDto & { isSaved?: boolean }>>([]);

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

  toggleSave(j: JobSummaryDto & { isSaved?: boolean }, ev?: Event) {
    ev?.stopPropagation();
    const isSaved = !!j.isSaved;
    const req = isSaved ? this.api.unsaveJob(j.jobId) : this.api.saveJob(j.jobId);
    req.subscribe({
      next: () => {
        if (isSaved) {
          this.items.set(this.items().filter(x => x.jobId !== j.jobId));
          this.notify.info('تمت الإزالة من المحفوظة');
        } else {
          j.isSaved = true;
          this.notify.success('تمت الإضافة إلى المحفوظة');
        }
      },
      error: () => this.notify.error('تعذر تنفيذ العملية')
    });
  }

  // ====== مابينغ مع تطبيع المفتاح ======
  private normalize(s?: string) {
    return (s ?? '').trim().toLowerCase().replace(/[\s\-_]/g, '');
  }

  private makeNormMap(src: Record<string, string>, synonyms: Record<string, string> = {}) {
    // نبني قاموس: key(en normalized) -> label(ar)
    const out: Record<string, string> = {};
    for (const [valueEn, labelAr] of Object.entries(src)) {
      out[this.normalize(valueEn)] = labelAr;
    }
    // أضف المرادفات (القيمة هي "valueEn" من المصدر)
    for (const [syn, target] of Object.entries(synonyms)) {
      const canon = this.normalize(target);
      if (out[canon]) out[this.normalize(syn)] = out[canon];
    }
    return out;
  }

  // جاهزة للاستخدام
  private STATUS_N = this.makeNormMap(STATUS_LABELS, {
    canceled: 'Cancelled', // تهجئة أمريكية
  });
  private TYPE_N = this.makeNormMap(TYPE_LABELS, {
    fulltime: 'Full-Time',
    parttime: 'Part-Time',
    intern: 'Internship',
    internship: 'Internship',
    // في خياراتك ما عندك "Contract" — لو جاك "contract/temporary/project" نعرضه كلّه كـ Freelance:
    contract: 'Freelance',
    temporary: 'Freelance',
    project: 'Freelance',
  });
  private LEVEL_N = this.makeNormMap(LEVEL_LABELS, {
    junior: 'Entry', entrylevel: 'Entry',
    middle: 'Mid', intermediate: 'Mid',
    sr: 'Senior', expert: 'Senior', lead: 'Senior',
    na: 'Any', none: 'Any',
  });

  statusLabel(v?: string) {
    const k = this.normalize(v);
    return this.STATUS_N[k] ?? v ?? '—';
  }
  typeLabel(v?: string) {
    const k = this.normalize(v);
    return this.TYPE_N[k] ?? v ?? '—';
  }
  levelLabel(v?: string) {
    const k = this.normalize(v);
    return this.LEVEL_N[k] ?? v ?? '—';
  }

  // للـ badge (data-status) نحتاج كود قياسي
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

  // تنسيق الراتب كما هو عندك
  formatSalary(min?: number | null, max?: number | null) {
    if (min == null && max == null) return 'غير محدد';
    const fmt = (n: number) => n.toLocaleString();
    if (min != null && max != null) return `${fmt(min)} - ${fmt(max)}`;
    return fmt((min ?? max) as number);
  }

  trackById = (_: number, j: JobSummaryDto) => j.jobId;
}
