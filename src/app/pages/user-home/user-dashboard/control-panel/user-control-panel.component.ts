import { DialogComponent } from 'libs/shared/ui/dialog/dialog.component';
import { PaginationComponent } from 'libs/shared/ui/pagination/pagination.component';
import { TableComponent } from 'libs/shared/ui/table/table.component';
import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { filter } from 'rxjs';
import type { OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Component, computed, inject, DestroyRef, signal, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from 'libs/data-access/auth/auth.service';
import { OrdersService } from 'src/app/services/orders.service';
import { JobApiService } from 'src/app/services/job-api.service';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';
import { OrderDetailDto, OrderSummaryDto } from 'src/app/models/order.model';
import { JobDetailDto } from 'src/app/models/jobs.model';
import { EDU_LABELS, LEVEL_LABELS, STATUS_LABELS, TYPE_LABELS } from 'src/app/models/shared.model';
import { NotificationsHubService } from 'src/app/services/notifications.hub.service'; // ⬅️ جديد
import { NotificationsApiService, NotificationDto } from 'src/app/services/notifications.api.service'; // ⬅️ جديد
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop'; // ⬅️ لمراقبة الإشارات

@Component({
  selector: 'app-user-control-panel',
  standalone: true,
  imports: [DialogComponent, PaginationComponent, TableComponent, FeedbackComponent, IconComponent, CommonModule],
  templateUrl: './user-control-panel.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./user-control-panel.component.scss'],
})
export class UserControlPanelComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);
  private ordersSvc = inject(OrdersService);
  private jobs = inject(JobApiService);
  private notify = inject(NotificationService);
  private hub = inject(NotificationsHubService);            // ⬅️ جديد
  private notifsApi = inject(NotificationsApiService);      // ⬅️ جديد

  userId = signal<number>(0);

  statusLbl = STATUS_LABELS;
  typeLbl = TYPE_LABELS;
  levelLbl = LEVEL_LABELS;
  eduLbl = EDU_LABELS;

  jobDetail = signal<JobDetailDto | null>(null);
  allOrders = signal<OrderSummaryDto[]>([]);

  // ⬅️ عدّاد إشعارات غير مقروءة للمستخدم (للعرض في الهيدر/التبويب)
  unread = signal<number>(0);
  // (اختياري) آخر إشعارات لعرض سريعة
  latestNotifs = signal<NotificationDto[]>([]);

  totalSubmitted = computed(() =>
    this.allOrders().filter(x => this.normalizeStatus(x.orderStatus) === 'submitted').length
  );
  totalUnderReview = computed(() => {
    const norm = this.normalizeStatus;
    return this.allOrders().filter(x =>
      ['underreview', 'pending', 'inreview'].includes(norm(x.orderStatus))
    ).length;
  });
  totalRejected = computed(() =>
    this.allOrders().filter(x => this.normalizeStatus(x.orderStatus) === 'rejected').length
  );
  totalHired = computed(() =>
    this.allOrders().filter(x => this.normalizeStatus(x.orderStatus) === 'hired').length
  );
  totalOrders = computed(() => this.allOrders().length);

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

  drawerOpen = signal<boolean>(false);
  loadingDetail = signal<boolean>(false);
  detail = signal<OrderDetailDto | null>(null);

  private readonly destroyRef = inject(DestroyRef);
  private readonly userPing$ = toObservable(this.hub.lastUserPing);

  ngOnInit() {
    // استنتج userId
    let r: ActivatedRoute | null = this.route;
    while (r) {
      const v = r.snapshot.paramMap.get('id');
      if (v) { this.userId.set(+v); break; }
      r = r.parent;
    }
    if (!this.userId()) this.userId.set(this.auth.getUserId() ?? 0);

    this.loadOrders();
    this.refreshUnread(); // ⬅️ أول تحميل لغير المقروء

    // ⬅️ راقب أي Ping من الـ Hub ليُحدّث العدّاد/القائمة فورًا
    this.userPing$.pipe(filter(ping => !!ping), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.refreshUnread();
      // لو عندك قائمة إشعارات في نفس الشاشة، حدّثها أيضًا هنا:
      this.loadLatestNotifs();
    });
  }

  private refreshUnread() {
    this.notifsApi.getMy(true).subscribe({
      next: list => this.unread.set(list.length),
      error: () => { /* تجاهل الصمت */ }
    });
  }

  private loadLatestNotifs() {
    // (اختياري) اجلب آخر N إشعارًا لعرض سريع
    this.notifsApi.getMy(false).subscribe({
      next: list => this.latestNotifs.set(list.slice(0, 10)),
      error: () => { /* تجاهل الصمت */ }
    });
  }

  private normalizeStatus(status: string): string {
    return (status || '').toLowerCase().replace(/\s|_/g, '');
  }

  private loadOrders() {
    this.loading.set(true);
    this.errorMsg.set(null);

    this.ordersSvc.getMyOrders().subscribe({
      next: (arr) => {
        this.allOrders.set(arr);
        const page = this.pageIndex();
        const size = this.pageSize();
        this.paged.set({
          items: arr.slice((page - 1) * size, page * size),
          totalCount: arr.length,
        });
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
    const ok = await this.notify.confirm('هل تريد إلغاء هذا الطلب؟', 'تأكيد الحذف', {variant:'danger', confirmLabel:'حذف الطلب', entity:{name:o.jobTitle, icon:'documentCheck'}, warning:'سيتم حذف طلب التقديم المحدد.'});
    if (!ok) return;

    this.ordersSvc.deleteMyOrder(o.orderId).subscribe({
      next: () => {
        this.notify.success('تم إلغاء الطلب وحذفه.');
        this.loadOrders();
      },
      error: () => this.notify.error('تعذر إلغاء الطلب'),
    });
  }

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

  chipClass(s: string) {
    const k = this.normalizeStatus(s);
    if (k === 'submitted') return 'empChip--submitted';
    if (['underreview','pending','inreview'].includes(k)) return 'empChip--under';
    if (k === 'interview') return 'empChip--interview';
    if (k === 'rejected') return 'empChip--rejected';
    if (k === 'hired') return 'empChip--hired';
    return 'empChip--neutral';
  }

  rowClass(s: string) {
    const k = this.normalizeStatus(s);
    return {
      'is-submitted': k === 'submitted',
      'is-under': ['underreview','pending','inreview'].includes(k),
      'is-interview': k === 'interview',
      'is-rejected': k === 'rejected',
      'is-hired': k === 'hired'
    };
  }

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

  backdropClick(ev: MouseEvent) {
    const target = ev.target as HTMLElement;
    if (target.closest('.drawer__panel')) return;
    this.closeDetail();
  }
}
