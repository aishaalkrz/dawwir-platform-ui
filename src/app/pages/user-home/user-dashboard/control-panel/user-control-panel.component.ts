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

  // إجماليات حسب الحالة
  totalSubmitted = signal<number>(0);
  totalUnderReview = signal<number>(0);
  totalRejected = signal<number>(0);
  totalHired = signal<number>(0);

  // Table
  loading = signal<boolean>(false);
  errorMsg = signal<string | null>(null);
  pageIndex = signal<number>(1);
  pageSize = signal<number>(10);
  search = signal<string>('');                    // (للبحث لاحقًا)
  status = signal<string | undefined>(undefined); // (لفلترة الحالة لاحقًا)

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

  private loadOrders() {
    this.loading.set(true);
    this.errorMsg.set(null);

    this.ordersSvc.getMyOrders().subscribe({
      next: (arr) => {
        const page = this.pageIndex();
        const size = this.pageSize();
        this.paged.set({
          items: arr.slice((page - 1) * size, page * size),
          totalCount: arr.length,
        });

        const norm = (s: string) => (s || '').toLowerCase().replace(/\s|_/g, '');

        // ✅ إجماليات دقيقة حسب الحالة
        this.totalSubmitted.set(
          arr.filter(x => norm(x.orderStatus) === 'submitted').length
        );

        this.totalUnderReview.set(
          arr.filter(x => ['underreview', 'pending', 'inreview'].includes(norm(x.orderStatus))).length
        );

        this.totalRejected.set(
          arr.filter(x => norm(x.orderStatus) === 'rejected').length
        );

        this.totalHired.set(
          arr.filter(x => norm(x.orderStatus) === 'hired').length
        );

        this.loading.set(false);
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
        this.loadOrders(); // يعيد تحميل القائمة
      },
      error: () => this.notify.error('تعذر إلغاء الطلب'),
    });
  }

  // ✅ عرض الحالة بالعربية مع فصل Submitted عن UnderReview
  arStatus(s: string) {
    const k = (s || '').toLowerCase().replace(/\s|_/g, '');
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
    this.loadOrders();
  }
  prevPage() { this.goToPage(this.pageIndex() - 1); }
  nextPage() { this.goToPage(this.pageIndex() + 1); }

  trackById = (_: number, it: OrderSummaryDto) => it.orderId;
}
