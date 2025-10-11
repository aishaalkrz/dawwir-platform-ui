import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from 'libs/data-access/auth/auth.service';
import { OrdersService } from 'src/app/services/orders.service';
import { JobApiService } from 'src/app/services/job-api.service';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';
import { OrderDetailDto, OrderSummaryDto } from 'src/app/models/order.model';
import { JobDetailDto } from 'src/app/models/jobs.model';
import { EDU_LABELS, LEVEL_LABELS, STATUS_LABELS, TYPE_LABELS } from 'src/app/models/shared.model';

@Component({
  selector: 'app-user-control-panel',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './user-control-panel.component.html',
  styleUrls: ['./user-control-panel.component.scss'],
})
export class UserControlPanelComponent {
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);
  private ordersSvc = inject(OrdersService);
  private jobs = inject(JobApiService);
  private notify = inject(NotificationService);

  userId = signal<number>(0);

  statusLbl = STATUS_LABELS;
  typeLbl = TYPE_LABELS;
  levelLbl = LEVEL_LABELS;
  eduLbl = EDU_LABELS;

  jobDetail = signal<JobDetailDto | null>(null);

  // ✅ تخزين جميع الطلبات الأصلية
  allOrders = signal<OrderSummaryDto[]>([]);

  // ✅ إجماليات محسوبة تلقائياً من جميع الطلبات
  totalSubmitted = computed(() => {
    const orders = this.allOrders();
    return orders.filter(x => this.normalizeStatus(x.orderStatus) === 'submitted').length;
  });

  totalUnderReview = computed(() => {
    const orders = this.allOrders();
    const norm = this.normalizeStatus;
    return orders.filter(x => 
      ['underreview', 'pending', 'inreview'].includes(norm(x.orderStatus))
    ).length;
  });

  totalRejected = computed(() => {
    const orders = this.allOrders();
    return orders.filter(x => this.normalizeStatus(x.orderStatus) === 'rejected').length;
  });

  totalHired = computed(() => {
    const orders = this.allOrders();
    return orders.filter(x => this.normalizeStatus(x.orderStatus) === 'hired').length;
  });

  // ✅ إجمالي كل الطلبات
  totalOrders = computed(() => this.allOrders().length);

  // Table
  loading = signal<boolean>(false);
  errorMsg = signal<string | null>(null);
  pageIndex = signal<number>(1);
  pageSize = signal<number>(10);
  search = signal<string>('');
  status = signal<string | undefined>(undefined);

  paged = signal<{ items: OrderSummaryDto[]; totalCount: number } | null>(null);
  items = computed(() => this.paged()?.items ?? []);
  totalCount = computed(() => this.paged()?.totalCount ?? 0);
  pages = computed(() => {
    const total = this.totalCount();
    const size = this.pageSize();
    const count = Math.max(1, Math.ceil(total / size));
    return Array.from({ length: count }, (_, i) => i + 1);
  });

  // Drawer
  drawerOpen = signal<boolean>(false);
  loadingDetail = signal<boolean>(false);
  detail = signal<OrderDetailDto | null>(null);

  ngOnInit() {
    // userId من المسار أو من التوكن
    let r: ActivatedRoute | null = this.route;
    while (r) {
      const v = r.snapshot.paramMap.get('id');
      if (v) { this.userId.set(+v); break; }
      r = r.parent;
    }
    if (!this.userId()) this.userId.set(this.auth.getUserId() ?? 0);

    this.loadOrders();
  }

  // ✅ دالة مساعدة لتوحيد صيغة الحالات
  private normalizeStatus(status: string): string {
    return (status || '').toLowerCase().replace(/\s|_/g, '');
  }

  private loadOrders() {
    this.loading.set(true);
    this.errorMsg.set(null);

    this.ordersSvc.getMyOrders().subscribe({
      next: (arr) => {
        // ✅ حفظ جميع الطلبات
        this.allOrders.set(arr);

        // ✅ تقسيم الصفحات
        const page = this.pageIndex();
        const size = this.pageSize();
        this.paged.set({
          items: arr.slice((page - 1) * size, page * size),
          totalCount: arr.length,
        });

        this.loading.set(false);

        // ✅ طباعة للتأكد من البيانات (يمكن حذفها لاحقاً)
        console.log('📊 إجماليات الطلبات:');
        console.log('إجمالي الطلبات:', this.totalOrders());
        console.log('تم الإرسال:', this.totalSubmitted());
        console.log('قيد المراجعة:', this.totalUnderReview());
        console.log('مرفوض:', this.totalRejected());
        console.log('تم التوظيف:', this.totalHired());
      },
      error: () => {
        this.loading.set(false);
        this.errorMsg.set('تعذر تحميل الطلبات.');
        this.notify.error('تعذر تحميل الطلبات');
      },
    });
  }

  openDetail(o: OrderSummaryDto) {
    this.drawerOpen.set(true);
    this.loadingDetail.set(true);
    this.jobDetail.set(null);

    this.jobs.getJobById(o.jobId).subscribe({
      next: (dto) => { this.jobDetail.set(dto); this.loadingDetail.set(false); },
      error: () => { this.loadingDetail.set(false); this.notify.error('تعذر تحميل تفاصيل الوظيفة'); },
    });
  }

  closeDetail() {
    this.drawerOpen.set(false);
    this.jobDetail.set(null);
  }

  async cancel(o: OrderSummaryDto) {
    const ok = await this.notify.confirm('هل تريد إلغاء هذا الطلب؟ سيتم حذفه نهائيًا.');
    if (!ok) return;

    this.ordersSvc.deleteMyOrder(o.orderId).subscribe({
      next: () => {
        this.notify.success('تم إلغاء الطلب وحذفه.');
        this.loadOrders(); // ✅ سيعيد حساب الإجماليات تلقائياً
      },
      error: () => this.notify.error('تعذر إلغاء الطلب'),
    });
  }

  // ✅ عرض الحالة بالعربية
  arStatus(s: string) {
    const k = this.normalizeStatus(s);
    if (k === 'submitted') return 'تم الإرسال';
    if (['underreview', 'pending', 'inreview'].includes(k)) return 'قيد المراجعة';
    if (k === 'interview') return 'مقابلة';
    if (k === 'rejected') return 'مرفوض';
    if (k === 'withdrawn') return 'مُسحب';
    if (k === 'hired') return 'تم التوظيف';
    return s || '—';
  }

  // Paging
  goToPage(n: number) {
    if (n < 1) return;
    this.pageIndex.set(n);
    
    const arr = this.allOrders();
    const page = n;
    const size = this.pageSize();
    this.paged.set({
      items: arr.slice((page - 1) * size, page * size),
      totalCount: arr.length,
    });
  }
  
  prevPage() { this.goToPage(this.pageIndex() - 1); }
  nextPage() { this.goToPage(this.pageIndex() + 1); }

  trackById = (_: number, it: OrderSummaryDto) => it.orderId;
}