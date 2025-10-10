import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NotificationService } from 'libs/shared/ui/notification';
import { Observable } from 'rxjs';
import { OrderSummaryDto } from 'src/app/models/order.model';
import { OrdersService } from 'src/app/services/orders.service';
import { fileUrl } from 'src/environments/environment';

// ابحث عميقًا عن بارام في السلسلة للأعلى
function getParamDeep(route: ActivatedRoute, key: string): string | null {
  let r: ActivatedRoute | null = route;
  while (r) {
    const v = r.snapshot.paramMap.get(key);
    if (v) return v;
    r = r.parent!;
  }
  return null;
}

type OrderStatus = 'Submitted' | 'UnderReview' | 'Interview' | 'Rejected' | 'Hired';
const STATUS_LABELS: Record<OrderStatus, string> = {
  Submitted:   'تم الإرسال',
  UnderReview: 'قيد المراجعة',
  Interview:   'مقابلة',
  Rejected:    'مرفوض',
  Hired:       'تم التوظيف',
};
@Component({
  selector: 'app-company-orders.component',
  imports: [CommonModule, FormsModule, RouterLink , ReactiveFormsModule],
  templateUrl: './company-orders.component.html',
  styleUrl: './company-orders.component.scss',
})
export class CompanyOrdersComponent {

detailOpen   = signal(false);
detailLoad   = signal(false);
detailError  = signal<string | null>(null);
selectedId   = signal<number | null>(null);
selected     = signal<OrderSummaryDto | null>(null); // من الصف
detail       = signal<import('src/app/models/order.model').OrderDetailDto | null>(null);


    private route = inject(ActivatedRoute);
  private ordersApi = inject(OrdersService);
  private notify = inject(NotificationService);

  companyId = signal<number>(0);
  loading   = signal<boolean>(false);
  errorMsg  = signal<string | null>(null);

  // بيانات خام من الـ API
  orders = signal<OrderSummaryDto[]>([]);

  // فلاتر بسيطة
  q = signal<string>('');                            // بحث بالاسم/المسمّى
  st = signal<OrderStatus | 'ALL'>('ALL');           // حالة

  // لائحة الحالات للـ UI
  statusOptions: Array<{ value: OrderStatus | 'ALL'; label: string }> = [
    { value: 'ALL',         label: 'الكل' },
    { value: 'Submitted',   label: STATUS_LABELS.Submitted },
    { value: 'UnderReview', label: STATUS_LABELS.UnderReview },
    { value: 'Interview',   label: STATUS_LABELS.Interview },
    { value: 'Rejected',    label: STATUS_LABELS.Rejected },
    { value: 'Hired',       label: STATUS_LABELS.Hired },
  ];

  // ناتج التصفية/البحث
  view = computed(() => {
    const term = this.q().trim().toLowerCase();
    const s = this.st();
    return this.orders().filter(o => {
      const okStatus = s === 'ALL' ? true : (o.orderStatus === s);
      if (!okStatus) return false;
      if (!term) return true;
      const hay = `${o.applicantFullName} ${o.jobTitle}`.toLowerCase();
      return hay.includes(term);
    });
  });

  // كروت العدادات
  totalCount    = computed(() => this.orders().length);
  submittedCnt  = computed(() => this.orders().filter(x => x.orderStatus === 'Submitted').length);
  reviewCnt     = computed(() => this.orders().filter(x => x.orderStatus === 'UnderReview').length);
  interviewCnt  = computed(() => this.orders().filter(x => x.orderStatus === 'Interview').length);
  rejectedCnt   = computed(() => this.orders().filter(x => x.orderStatus === 'Rejected').length);
  hiredCnt      = computed(() => this.orders().filter(x => x.orderStatus === 'Hired').length);
  
ngOnInit(): void {
  // جرّب مفاتيح شائعة: id / companyId / cid
  const keys = ['id', 'companyId', 'cid'];
  let cid = 0;
  for (const k of keys) {
    const v = getParamDeep(this.route, k);
    if (v && !Number.isNaN(Number(v))) { cid = Number(v); break; }
  }

  if (!cid) {
    this.errorMsg.set('تعذر تحديد الشركة من المسار (id/companyId/cid مفقود).');
    console.warn('[CompanyOrders] route tree missing company id:', this.route);
    return;
  }

  this.companyId.set(cid);
  this.loadOrders(cid);
}
  loadOrders(cid: number) {
    this.loading.set(true);
    this.errorMsg.set(null);
    this.ordersApi.getCompanySummaries(cid).subscribe({
      next: list => { this.orders.set(list ?? []); this.loading.set(false); },
      error: () => { this.loading.set(false); this.errorMsg.set('تعذر تحميل الطلبات'); }
    });
  }

  toArStatus(s: string): string {
    return STATUS_LABELS[s as OrderStatus] ?? s;
  }

  onUpdateStatus(o: OrderSummaryDto, next: OrderStatus) {
    if (o.orderStatus === next) return;

    const old = o.orderStatus as OrderStatus;
    o.orderStatus = next;

    let req$: Observable<void> | null = null;

    switch (next) {
      case 'UnderReview': {
        req$ = this.ordersApi.setUnderReview(this.companyId(), o.orderId);
        break;
      }

      case 'Interview': {
        const when = prompt('أدخل موعد المقابلة بصيغة ISO مثل 2025-10-09T14:00')?.trim();
        if (!when) { o.orderStatus = old; return; }
        req$ = this.ordersApi.scheduleInterview(this.companyId(), o.orderId, when);
        break;
      }

      case 'Rejected': {
        const note = prompt('سبب الرفض (اختياري):') ?? undefined;
        req$ = this.ordersApi.markRejected(this.companyId(), o.orderId, note);
        break;
      }

      case 'Hired': {
        const rawJobId = prompt('ID الوظيفة المعيَّن عليها (اتركه فارغًا لاستخدام وظيفة الطلب الحالي):')?.trim();
        const hiredForJobId = rawJobId ? Number(rawJobId) : (o as any).jobId;
        const note = prompt('ملاحظة (اختياري):') ?? undefined;

        if (!hiredForJobId || Number.isNaN(hiredForJobId)) {
          this.notify.error('رقم الوظيفة غير صالح.');
          o.orderStatus = old;
          return;
        }
        req$ = this.ordersApi.markHired(this.companyId(), o.orderId, hiredForJobId, note);
        break;
      }

      case 'Submitted': {
        this.notify.warning('لا يمكن الرجوع إلى "تم الإرسال".');
        o.orderStatus = old;
        return;
      }
    }

    req$?.subscribe({
      next: () => this.notify.success('تم تحديث الحالة.'),
      error: (err) => {
        o.orderStatus = old;
        const msg = err?.error?.message ?? 'تعذر تحديث الحالة';
        this.notify.error(msg);
      }
    });
  }

// فتح السيرة الذاتية باستخدام fileUrl من البيئة
resumeHref(o: OrderSummaryDto): string | null {
  const raw = (o.resumePath ?? '').trim();
  if (!raw) return null;

  // حوّل backslashes إلى slashes لو جاية من ويندوز
  const normalized = raw.replace(/\\/g, '/');

  // fileUrl ستتعامل مع الروابط المطلقة والمحلية وتضيف origin الصحيح
  return fileUrl(normalized);
}
openDetail(o: OrderSummaryDto) {
  this.selectedId.set(o.orderId);
  this.selected.set(o);
  this.detailOpen.set(true);
  this.detailLoad.set(true);
  this.detailError.set(null);
  this.detail.set(null);

  this.ordersApi.getOrderDetail(o.orderId).subscribe({
    next: d => { this.detail.set(d); this.detailLoad.set(false); },
    error: err => {
      this.detailLoad.set(false);
      const msg = err?.error?.message ?? 'تعذر تحميل تفاصيل الطلب';
      this.detailError.set(msg);
    }
  });
}

closeDetail() {
  this.detailOpen.set(false);
  this.selectedId.set(null);
  this.selected.set(null);
  this.detail.set(null);
  this.detailError.set(null);
}

  // ترتيب بسيط حسب التاريخ نزولاً
  sortByDateDesc() {
    this.orders.set([...this.orders()].sort((a,b) => (new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())));
  }
}
