import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NotificationService } from 'libs/shared/ui/notification';
import { OrderSummaryDto } from 'src/app/models/order.model';
import { OrdersService } from 'src/app/services/orders.service';
import { fileUrl } from 'src/environments/environment';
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
    const cid = Number(this.route.parent?.snapshot.paramMap.get('id') ?? 0);
    this.companyId.set(cid || 0);
    if (cid) this.loadOrders(cid);
  }

  loadOrders(cid: number) {
    this.loading.set(true);
    this.errorMsg.set(null);
    // this.ordersApi.getOrdersByCompanyId(cid).subscribe({
    //   next: list => { this.orders.set(list ?? []); this.loading.set(false); },
    //   error: () => { this.loading.set(false); this.errorMsg.set('تعذر تحميل الطلبات'); }
    // });
  }

  toArStatus(s: string): string {
    return STATUS_LABELS[s as OrderStatus] ?? s;
  }

  // تحديث الحالة (تفاؤلي مع رجوع عند الخطأ)
  onUpdateStatus(o: OrderSummaryDto, next: OrderStatus) {
    if (o.orderStatus === next) return;
    const old = o.orderStatus as OrderStatus;
    o.orderStatus = next;

    // this.ordersApi.updateOrderStatus(o.orderId, next).subscribe({
    //   next: () => this.notify.success('تم تحديث الحالة.'),
    //   error: (err) => {
    //     o.orderStatus = old;
    //     const msg = err?.error?.message ?? 'تعذر تحديث الحالة';
    //     this.notify.error(msg);
    //   }
    // });
  }

  // فتح السيرة الذاتية
  resumeHref(o: OrderSummaryDto): string | null {
    const raw = (o.resumePath || '').trim();
    if (!raw) return null;
    const abs = /^(https?:)?\/\//i.test(raw) || raw.startsWith('data:') || raw.startsWith('/');
    return abs ? raw : fileUrl(raw);
  }

  // ترتيب بسيط حسب التاريخ نزولاً
  sortByDateDesc() {
    this.orders.set([...this.orders()].sort((a,b) => (new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())));
  }
}
