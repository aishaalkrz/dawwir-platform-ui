/* eslint-disable @typescript-eslint/no-empty-function */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, computed, inject, signal, HostListener, OnInit, OnDestroy, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NotificationsHubService, NewOrderSubmittedPayload } from 'src/app/services/notifications.hub.service';
import { NotificationDto, NotificationsApiService } from 'src/app/services/notifications.api.service';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, takeUntil } from 'rxjs';
import { Subject } from 'rxjs';

type Mode = 'user' | 'company' | 'auto'; // auto = افتراضي قديم
type FilterKind =
  | 'all'
  | 'JobApplied'
  | 'OrderSubmitted'
  | 'OrderStatusChanged'
  | 'InterviewScheduled'
  | 'Hired'
  | 'Rejected'
  | 'UnderReview';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './notifications.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './notifications.component.scss'
})
export class NotificationsComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private notifApi = inject(NotificationsApiService);
  private notifHub = inject(NotificationsHubService);
  private destroy$ = new Subject<void>();

  // ======= الإضافات الجديدة =======
  @Input() mode: Mode = 'auto';         // 'company' أو 'user' (أو auto كسلوك قديم)
  @Input() companyId?: number | null;   // مطلوبة لو mode='company' لفلترة إشعارات هذه الشركة فقط

  // فتح/إغلاق القائمة
  isOpen = signal(false);

  // مصدر البيانات
  notifications = signal<NotificationDto[]>([]);

  // بحث/فلترة
  searchQuery = signal('');
  filterType = signal<FilterKind>('all');

  private readonly iconMap: Record<string, string> = {
    JobApplied:            '/icons/request.svg',
    OrderSubmitted:        '/icons/bell.svg',
    OrderStatusChanged:    '/icons/sync.svg',
    InterviewScheduled:    '/icons/schedule.svg',
    Hired:                 '/icons/employee-approved.svg',
    Rejected:              '/icons/rejected.svg',
    UnderReview:           '/icons/inspection.svg',
    default:               '/icons/bell.svg',
  };

  // عناصر مفلترة بحسب الوضع
  filteredNotifications = computed(() => {
    const items = this.applyModeFilter(this.notifications());

    let filtered = items;
    const f = this.filterType();
    if (f !== 'all') {
      filtered = filtered.filter(n => (n.notificationType || '').trim() === f);
    }

    const q = this.searchQuery().toLowerCase().trim();
    if (q) {
      filtered = filtered.filter(n =>
        (n.message || '').toLowerCase().includes(q) ||
        (n.jobTitle || '').toLowerCase().includes(q) ||
        (n.actorName || '').toLowerCase().includes(q)
      );
    }
    return filtered;
  });

  // عدد غير المقروء (بعد فلترة الوضع)
  unreadCount = computed(() => this.filteredNotifications().filter(n => !n.isRead).length);

  // خيارات الفلتر (تُضبط بحسب الوضع)
  filterOptions = computed((): { value: FilterKind; label: string }[] => {
    if (this.effectiveMode() === 'company') {
      return [
        { value: 'all',        label: 'الكل' },
        { value: 'JobApplied', label: 'وصل طلب جديد (شركة)' },
      ];
    }
    // وضع المستخدم
    return [
      { value: 'all',                label: 'الكل' },
      { value: 'OrderSubmitted',     label: 'طلب جديد' },
      { value: 'OrderStatusChanged', label: 'تحديث الحالة' },
      { value: 'InterviewScheduled', label: 'مقابلة' },
      { value: 'Hired',              label: 'توظيف' },
      { value: 'Rejected',           label: 'رفض' },
      { value: 'UnderReview',        label: 'قيد المراجعة' },
    ];
  });

  // يحدد الوضع الفعلي (حالياً auto == user)
  private effectiveMode(): 'user' | 'company' {
    return this.mode === 'company' ? 'company' : 'user';
  }

private applyModeFilter(list: NotificationDto[]): NotificationDto[] {
  const mode = this.effectiveMode();
  if (mode === 'company') {
    const isCompanyType = (t?: string | null) => {
      const k = (t ?? '').trim().toLowerCase();
      // ادعم التسميتين المحتملتين:
      return k === 'jobapplied' || k === 'ordersubmitted';
    };
    return list.filter(n =>
      isCompanyType(n.notificationType) &&
      (this.companyId ? n.companyId === this.companyId : true)
    );
  }
  // وضع المستخدم: استبعد إشعارات الشركة
  const isCompanyType = (t?: string | null) => {
    const k = (t ?? '').trim().toLowerCase();
    return k === 'jobapplied' || k === 'ordersubmitted';
  };
  return list.filter(n => !isCompanyType(n.notificationType));
}

  async ngOnInit() {
    this.loadNotifications();

    // اتصال الهب
    try {
      await this.notifHub.connect();
    } catch (err) {
      console.error('SignalR connection error', err);
    }

    // أحداث المستخدم → أعد التحميل
    toObservable(this.notifHub.lastUserPing)
      .pipe(takeUntil(this.destroy$), filter((d): d is Date => !!d))
      .subscribe(() => this.loadNotifications());

    // أحداث الشركة (NewOrderSubmitted) → أعد التحميل
    toObservable(this.notifHub.lastCompanyPing)
      .pipe(takeUntil(this.destroy$), filter((p): p is NewOrderSubmittedPayload => !!p))
      .subscribe(() => this.loadNotifications());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // --- واجهة المستخدم ---
  toggleDropdown() {
    this.isOpen.update(v => !v);
    if (this.isOpen()) this.loadNotifications();
  }
  closeDropdown() { this.isOpen.set(false); }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    const root = document.querySelector('.notif');
    if (root && !root.contains(target)) this.closeDropdown();
  }

  // --- API ---
  loadNotifications(onlyUnread = false) {
    // نستخدم نفس API القديم (ثم نفلتر حسب الوضع في الواجهة)
    this.notifApi.getMy(onlyUnread).subscribe({
      next: (data) => this.notifications.set(Array.isArray(data) ? data : []),
      error: (err) => { console.error('خطأ تحميل الإشعارات:', err); this.notifications.set([]); }
    });
  }

  markAsRead(notif: NotificationDto, event?: MouseEvent) {
    if (event) event.stopPropagation();
    if (notif.isRead) return;

    this.notifApi.markRead(notif.notificationId).subscribe({
      next: () => {
        this.notifications.update(list =>
          list.map(n => n.notificationId === notif.notificationId ? { ...n, isRead: true } : n)
        );
      },
      error: (err) => console.error('خطأ في تأشير الإشعار:', err)
    });
  }

  markAllAsRead() {
    const items = this.filteredNotifications().filter(n => !n.isRead).map(n => n.notificationId);
    if (items.length === 0) return;

    // خيار سريع: استدعاء markAllRead() القديمة ثم تحديث محلي
    this.notifApi.markAllRead().subscribe({
      next: () => this.notifications.update(list => list.map(n => ({ ...n, isRead: true }))),
      error: (err) => console.error('خطأ في تأشير الكل:', err)
    });
  }

  onNotificationClick(notif: NotificationDto) {
    this.markAsRead(notif);
    // تنقلات
    if (notif.orderId)      this.router.navigate(['/orders', notif.orderId]).catch(() => {});
    else if (notif.jobId)   this.router.navigate(['/jobs', notif.jobId]).catch(() => {});
    this.closeDropdown();
  }

  // أيقونة SVG لمسار مناسب
  getNotificationIcon(type: string): string {
    return this.iconMap[type] || this.iconMap['default'];
  }

  // كلاس موضوعي لكل نوع (للألوان)
  getNotificationClass(type: string): string {
    return `notif__type--${(type || 'default').toLowerCase()}`;
  }

  // عنوان عربي (fallback)
  getNotificationTitle(notif: NotificationDto): string {
    if (notif.jobTitle) return notif.jobTitle;
    const map: Record<string, string> = {
      JobApplied:          'وصل طلب جديد',
      OrderSubmitted:      'طلب جديد',
      OrderStatusChanged:  'تحديث الحالة',
      InterviewScheduled:  'موعد مقابلة',
      Hired:               'تم قبولك',
      Rejected:            'تم الرفض',
      UnderReview:         'قيد المراجعة',
    };
    return map[notif.notificationType] ?? 'إشعار';
  }

  // حالة الاتصال (اختياري)
  hubState = computed(() => this.notifHub.state());
  trackByValue = (_: number, opt: { value: FilterKind; label: string }) => opt.value;

}
