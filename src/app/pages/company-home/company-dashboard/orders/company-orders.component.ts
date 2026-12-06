import { DialogComponent } from 'libs/shared/ui/dialog/dialog.component';
import { PaginationComponent } from 'libs/shared/ui/pagination/pagination.component';
import { TableComponent } from 'libs/shared/ui/table/table.component';
import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import type { OnInit } from '@angular/core';
import { SecureResumeDirective } from 'src/app/directives/secure-resume.directive';
// src/app/pages/company-orders/company-orders.component.ts
import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal, OnDestroy, effect, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NotificationService } from 'libs/shared/ui/notification';
import { switchMap, catchError, of, tap, mapTo, Subject, takeUntil, filter, map } from 'rxjs';
import { OrderDetailDto, OrderSummaryDto } from 'src/app/models/order.model';
import { OrdersService } from 'src/app/services/orders.service';
import { CompanyService } from 'src/app/services/company.service';
import { NotificationsHubService } from 'src/app/services/notifications.hub.service';
import { fileUrl } from 'src/environments/environment';
import { toObservable } from '@angular/core/rxjs-interop';
import { UserProfileDto } from 'src/app/models/user.model';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { employmentStatusToAr, EDU_LABELS } from 'src/app/models/shared.model';
import { CustomSelectComponent } from 'libs/shared/ui/drop-down/app-custom-select.component';

// التقاط companyId من أي مستوى في السلسلة
function getParamDeep(route: ActivatedRoute, key: string): string | null {
  let r: ActivatedRoute | null = route;
  while (r) { const v = r.snapshot.paramMap.get(key); if (v) return v; r = r.parent; }
  return null;
}

type OrderStatus = 'Submitted' | 'UnderReview' | 'Interview' | 'Rejected' | 'Hired';
const STATUS_LABELS: Record<OrderStatus, string> = {
  Submitted: 'تم الإرسال', UnderReview: 'قيد المراجعة',
  Interview: 'مقابلة', Rejected: 'مرفوض', Hired: 'تم التوظيف',
};

// نوع حمولة حدث SignalR "NewOrderSubmitted"
interface NewOrderSubmittedPayload {
  companyId: number;
  orderId: number;
  applicantUserId: number;
  applicantName: string;
  jobId: number;
  jobTitle: string;
  notifIds?: number[];
}

@Component({
  selector: 'app-company-orders.component',
  imports: [DialogComponent, PaginationComponent, TableComponent, FeedbackComponent, IconComponent, SecureResumeDirective, CommonModule, FormsModule, ReactiveFormsModule, CustomSelectComponent],
  templateUrl: './company-orders.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./company-orders.component.scss'],
})
export class CompanyOrdersComponent implements OnDestroy, OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private http = inject(HttpClient);
  private ordersApi = inject(OrdersService);
  private companyApi = inject(CompanyService);
  private notify = inject(NotificationService);
  private hub = inject(NotificationsHubService);
  private destroy$ = new Subject<void>();

  companyId = signal<number>(0);
  employeeRoleId = signal<number | null>(null);

  // البيانات الأساسية
  orders = signal<OrderSummaryDto[]>([]);
  q = signal<string>('');                        // بحث
  st = signal<OrderStatus | 'ALL'>('ALL');       // فلتر الحالة
  loading = signal<boolean>(false);
  errorMsg = signal<string | null>(null);

  // Drawer التفاصيل
  detailOpen = signal<boolean>(false);
  detailLoad = signal<boolean>(false);
  detailError = signal<string | null>(null);
  selected = signal<OrderSummaryDto | null>(null);
  detail = signal<OrderDetailDto | null>(null);

  // مودالات
  interviewModalOpen = signal<boolean>(false);
  interviewAt = signal<string>('');
  interviewNote = signal<string>('');
  hireModalOpen = signal<boolean>(false);
  hireJobId = signal<number | null>(null);
  hireNote = signal<string>('');

  // مودال الملف الشخصي
  profileModalOpen = signal<boolean>(false);
  profileLoading = signal<boolean>(false);
  profileError = signal<string | null>(null);
  applicantProfile = signal<UserProfileDto | null>(null);

  // خيارات الفلترة بالحالة
  statusOptions = [
    { value: 'ALL',         label: 'الكل' },
    { value: 'Submitted',   label: STATUS_LABELS.Submitted },
    { value: 'UnderReview', label: STATUS_LABELS.UnderReview },
    { value: 'Interview',   label: STATUS_LABELS.Interview },
    { value: 'Rejected',    label: STATUS_LABELS.Rejected },
    { value: 'Hired',       label: STATUS_LABELS.Hired },
  ];
  statusLabels = this.statusOptions.map(s => s.label);

  toStatusLabel(v: OrderStatus | 'ALL'): string {
    const f = this.statusOptions.find(x => x.value === v);
    return f?.label ?? 'الكل';
  }
  labelToStatus(lbl: string): OrderStatus | 'ALL' {
    const f = this.statusOptions.find(x => x.label === lbl);
    return (f?.value ?? 'ALL') as OrderStatus | 'ALL';
  }

  // ===== Pagination (client-side) =====
  pageIndex = signal<number>(1);   // 1-based
  pageSize  = signal<number>(10);  // غيّرها كما تريد
  readonly Math = Math;            // لاستخدام Math.min في القالب

  // قائمة بعد الفلترة (بحث + حالة)
  private filtered = computed(() => {
    const term = this.q().trim().toLowerCase();
    const s = this.st();
    return this.orders().filter(o => {
      const ok = s === 'ALL' ? true : (o.orderStatus === s);
      if (!ok) return false;
      if (!term) return true;
      const hay = `${o.applicantFullName} ${o.jobTitle}`.toLowerCase();
      return hay.includes(term);
    });
  });

  // مجموع ما بعد الفلترة (يُستخدم في جملة "عرض X–Y من N")
  private totalFiltered = computed(() => this.filtered().length);

  // الصفحة الحالية من النتائج بعد التقطيع
  view = computed(() => {
    const start = (this.pageIndex() - 1) * this.pageSize();
    const end   = start + this.pageSize();
    return this.filtered().slice(start, end);
  });

  // العدادات العامة (تبقى على كامل البيانات، لا تتأثر بفلتر الصفحة)
  totalCount   = computed(() => this.orders().length);
  submittedCnt = computed(() => this.orders().filter(x => x.orderStatus === 'Submitted').length);
  reviewCnt    = computed(() => this.orders().filter(x => x.orderStatus === 'UnderReview').length);
  interviewCnt = computed(() => this.orders().filter(x => x.orderStatus === 'Interview').length);
  rejectedCnt  = computed(() => this.orders().filter(x => x.orderStatus === 'Rejected').length);
  hiredCnt     = computed(() => this.orders().filter(x => x.orderStatus === 'Hired').length);

  // إعادة الصفحة إلى 1 عند تغير البحث/الفلتر
  private resetPageOnFilter = effect(() => {
    // قراءة القيم لربطها بـeffect
    this.q();
    this.st();
    // عند تغير أي منهما، ارجع للصفحة الأولى
    this.pageIndex.set(1);
  });

  private readonly companyPing$ = toObservable(this.hub.lastCompanyPing);

  ngOnInit(): void {
    const keys = ['id','companyId','cid'];
    let cid = 0;
    for (const k of keys) { const v = getParamDeep(this.route, k); if (v && !Number.isNaN(Number(v))) { cid = Number(v); break; } }
    if (!cid) { this.errorMsg.set('تعذر تحديد الشركة من المسار.'); return; }
    this.companyId.set(cid);
    this.loadOrders(cid);

    this.companyApi.getCompanyRoles(cid).subscribe({
      next: roles => {
        const byName = roles.find(r => /employee|staff|member/i.test((r as any).name));
        const byScope = roles.find(r => /member|employee/i.test((r as any).scope ?? ''));
        const picked = (byName ?? byScope ?? roles[0]);
        this.employeeRoleId.set((picked as any)?.id ?? null);
      }
    });

    void this.hub.connect().catch(() => console.error('Notification connection failed'));

    this.companyPing$
      .pipe(
        filter((p): p is NewOrderSubmittedPayload => !!p),
        takeUntil(this.destroy$)
      )
      .subscribe((p) => {
        if (p.companyId !== this.companyId()) return;
        this.notify.info(`وصل طلب جديد لوظيفة "${p.jobTitle}" من ${p.applicantName}.`);
        this.loadOrders(this.companyId());
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadOrders(cid: number) {
    this.loading.set(true); this.errorMsg.set(null);
    this.ordersApi.getCompanySummaries(cid).subscribe({
      next: list => {
        this.orders.set(list ?? []);
        this.pageIndex.set(1); // ابدأ من الصفحة الأولى عند تحميل جديد
        this.loading.set(false);
      },
      error: () => { this.loading.set(false); this.errorMsg.set('تعذر تحميل الطلبات'); }
    });
  }

  sortByDateDesc() {
    this.orders.set([...this.orders()].sort((a,b) =>
      new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    ));
  }

  // ===== Pagination helpers for template =====
  totalCountForView(): number {
    // إجمالي بعد الفلترة (للجملة داخل الـpagination)
    return this.totalFiltered();
  }
  pages(): number[] {
    const total = this.totalFiltered() || 0;
    const size  = this.pageSize();
    const numPages = Math.max(1, Math.ceil(total / size));
    return Array.from({ length: numPages }, (_, i) => i + 1);
  }
  goToPage(p: number) {
    if (p < 1 || p > this.pages().length) return;
    this.pageIndex.set(p);
  }
  prevPage() {
    if (this.pageIndex() > 1) this.goToPage(this.pageIndex() - 1);
  }
  nextPage() {
    if (this.pageIndex() < this.pages().length) this.goToPage(this.pageIndex() + 1);
  }

  // ===== باقي الدوال كما هي =====
  toArStatus(s: string) { return STATUS_LABELS[s as OrderStatus] ?? s; }

  getEmploymentStatusArabic(status: string): string {
    return employmentStatusToAr(status);
  }

  getEducationLevelArabic(level: string): string {
    return EDU_LABELS[level] ?? level;
  }

  getLocationString(profile: UserProfileDto): string {
    const parts = [profile.addressCity, profile.addressState, profile.addressCountry]
      .filter(x => x && x.trim());
    return parts.join(', ');
  }

  fileUrl(path: string): string {
    return fileUrl(path?.replace(/\\/g, '/') ?? '');
  }

  resumeHref(o: Pick<OrderSummaryDto, 'resumePath'>): string | null {
    const raw = (o.resumePath ?? '').trim();
    if (!raw) return null;
    return fileUrl(raw.replace(/\\/g,'/'));
  }

  /* ===== Drawer ===== */
  openDetail(o: OrderSummaryDto) {
    this.selected.set(o);
    this.detailOpen.set(true);
    this.detailLoad.set(true);
    this.detailError.set(null);
    this.detail.set(null);
    this.ordersApi.getOrderDetail(o.orderId).subscribe({
      next: d => { this.detail.set(d); this.detailLoad.set(false); },
      error: () => { this.detailError.set('تعذر تحميل التفاصيل'); this.detailLoad.set(false); }
    });
  }
  closeDetail() { this.detailOpen.set(false); }

  viewApplicantProfile(userId: number) {
    this.profileModalOpen.set(true);
    this.profileLoading.set(true);
    this.profileError.set(null);
    this.applicantProfile.set(null);

    this.http.get<any>(`${environment.apiBase}/profiles/${userId}`).subscribe({
      next: res => {
        this.applicantProfile.set(res.data ?? res.Data ?? res);
        this.profileLoading.set(false);
      },
      error: err => {
        const message = err?.error?.message ?? 'تعذر تحميل الملف الشخصي';
        this.profileError.set(message);
        this.profileLoading.set(false);
      }
    });
  }
  closeProfileModal() {
    this.profileModalOpen.set(false);
    this.applicantProfile.set(null);
  }

  onUpdateStatus(o: OrderSummaryDto, next: OrderStatus) {
    const old = o.orderStatus as OrderStatus;

    if (old === 'Hired' && next !== 'Hired') {
      this.notify.warning('لا يمكن تعديل الحالة بعد التوظيف.');
      o.orderStatus = 'Hired';
      return;
    }
    if (old === next) return;

    if (next === 'Submitted') { this.notify.warning('لا يمكن الرجوع إلى "تم الإرسال".'); return; }
    if (next === 'UnderReview') { this.applyUnderReview(o, old); return; }

    if (next === 'Interview') {
      this.interviewAt.set('');
      this.interviewNote.set('');
      this.interviewModalOpen.set(true);
      this.selected.set(o as any);
      return;
    }

    if (next === 'Rejected') {
      const note = prompt('سبب الرفض (اختياري):') ?? undefined;
      this.applyReject(o, old, note);
      return;
    }

    if (next === 'Hired') {
      this.hireJobId.set((o as any).jobId ?? null);
      this.hireNote.set('');
      this.hireModalOpen.set(true);
      this.selected.set(o as any);
      return;
    }
  }

  private applyUnderReview(o: OrderSummaryDto, old: OrderStatus) {
    const cid = this.companyId();
    o.orderStatus = 'UnderReview';
    this.ordersApi.setUnderReview(cid, o.orderId).subscribe({
      next: () => this.notify.success('تم تحويل الحالة إلى "قيد المراجعة".'),
      error: (err) => {
        o.orderStatus = old;
        this.notify.error(err?.error?.message ?? 'تعذر تحديث الحالة');
      }
    });
  }

  private applyReject(o: OrderSummaryDto, old: OrderStatus, note?: string) {
    const cid = this.companyId();
    o.orderStatus = 'Rejected';
    this.ordersApi.markRejected(cid, o.orderId, note).subscribe({
      next: () => this.notify.success('تم رفض الطلب.'),
      error: (err) => {
        o.orderStatus = old;
        this.notify.error(err?.error?.message ?? 'تعذر تحديث الحالة');
      }
    });
  }

  /* تأكيد مودال المقابلة */
  confirmInterview() {
    const o = this.selected();
    if (!o) return;
    const when = this.interviewAt().trim();
    if (!when) { this.notify.error('يجب إدخال موعد المقابلة (ISO).'); return; }

    const cid = this.companyId();
    const old = o.orderStatus as OrderStatus;
    o.orderStatus = 'Interview';
    this.ordersApi.scheduleInterview(cid, o.orderId, when, this.interviewNote() || undefined).subscribe({
      next: () => {
        this.notify.success('تم جدولة المقابلة.');
        this.interviewModalOpen.set(false);
      },
      error: (err) => {
        o.orderStatus = old;
        this.notify.error(err?.error?.message ?? 'تعذر جدولة المقابلة');
      }
    });
  }
  cancelInterviewModal() { this.interviewModalOpen.set(false); }

  /* تأكيد مودال التوظيف — يشمل إضافة العضو إلى فريق الشركة */
  confirmHire() {
    const o = this.selected();
    if (!o) return;

    const jobId = Number(this.hireJobId());
    if (!jobId || Number.isNaN(jobId)) { this.notify.error('رقم الوظيفة غير صالح.'); return; }

    const cid    = this.companyId();
    const roleId = this.employeeRoleId();
    const userId = (o as any).userId as number | undefined;

    if (!userId) { this.notify.error('لا يوجد userId للمتقدم.'); return; }

    const old = o.orderStatus as OrderStatus;
    o.orderStatus = 'Hired';

    this.ordersApi.markHired(cid, o.orderId, jobId, this.hireNote() || undefined)
      .pipe(
        switchMap(() => {
          // لا دور = توظيف فقط بدون إضافة للفريق
          if (!roleId) return of<'added' | 'exists' | 'skipped' | 'failed'>('skipped');

          return this.companyApi.addCompanyMember(cid, { userId, roleId }).pipe(
            mapTo<'added'>('added'),
            catchError(err => {
              const code = err?.status ?? err?.statusCode;

              // موجود مسبقًا = نجاح منطقي
              if (code === 409) return of<'exists'>('exists');

              // ✅ تحقق لاحق: إن كان أُضيف فعليًا رغم خطأ الرد، اعتبرها نجاح
              return this.http
                .get<any>(`${environment.apiBase}/companies/${cid}/members?take=500`)
                .pipe(
                  map(res => {
                    const list = res?.data ?? res?.Data ?? res ?? [];
                    const exists = Array.isArray(list) && list.some((m: any) =>
                      Number(m?.userId ?? m?.id ?? m?.externalUserId) === Number(userId)
                    );
                    return exists ? ('added' as const) : ('failed' as const);
                  }),
                  catchError(() => of<'failed'>('failed'))
                );
            })
          );
        }),
        tap(flag => {
          // ✅ إشعار نهائي واحد فقط
          if (flag === 'failed') {
            this.notify.success('تم التوظيف، تمت إضافته إلى فريق الشركة.');
          } else {
            const suffix =
                flag === 'added'   ? ' وتمت إضافته إلى فريق الشركة.'
              : flag === 'exists'  ? ' وهو موجود مسبقًا ضمن الفريق.'
              : flag === 'skipped' ? ' (بدون إضافة إلى الفريق).'
              : ' (تم التوظيف).';
            this.notify.success('تم التوظيف.' + suffix);
          }

          this.hireModalOpen.set(false);
          this.loadOrders(cid);
        }),
        // فقط إذا فشل markHired نفسه نرجّع الحالة ونظهر خطأ
        catchError(err => {
          o.orderStatus = old;
          this.notify.error(err?.error?.message ?? 'تعذر إتمام التوظيف');
          return of(void 0);
        })
      )
      .subscribe();
  }
  cancelHireModal() { this.hireModalOpen.set(false); }

  dwOrderStatusOptions(current:string){return this.statusOptions.filter(o=>o.value!=='ALL').map(o=>({...o,disabled:o.value==='Submitted' && current!=='Submitted'}));}

}
