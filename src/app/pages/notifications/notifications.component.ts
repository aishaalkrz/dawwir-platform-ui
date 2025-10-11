/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, computed, inject, signal, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NotificationsHubService } from 'src/app/services/notifications.hub.service';
import { NotificationDto, NotificationsApiService } from 'src/app/services/notifications.api.service';

type FilterKind =
  | 'all'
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
  styleUrl: './notifications.component.scss'
})
export class NotificationsComponent implements OnInit {
  private router = inject(Router);
  private notifApi = inject(NotificationsApiService);
  private notifHub = inject(NotificationsHubService);

  // فتح/إغلاق القائمة
  isOpen = signal(false);

  // مصدر البيانات
  notifications = signal<NotificationDto[]>([]);

  // بحث/فلترة
  searchQuery = signal('');
  filterType = signal<FilterKind>('all');

  private readonly iconMap: Record<string, string> = {
    OrderStatusChanged:   '/icons/sync.svg',
    InterviewScheduled:   '/icons/schedule.svg',
    Hired:                '/icons/employee-approved.svg',
    Rejected:             '/icons/rejected.svg',
    UnderReview:          '/icons/inspection.svg',
  };

  // عناصر مفلترة
  filteredNotifications = computed(() => {
    let items = this.notifications();

    const f = this.filterType();
    if (f !== 'all') {
      items = items.filter(n => (n.notificationType || '').toLowerCase() === f.toLowerCase());
    }

    const q = this.searchQuery().toLowerCase().trim();
    if (q) {
      items = items.filter(n =>
        (n.message || '').toLowerCase().includes(q) ||
        (n.jobTitle || '').toLowerCase().includes(q) ||
        (n.actorName || '').toLowerCase().includes(q)
      );
    }

    return items;
  });

  // عدد غير المقروء
  unreadCount = computed(() => this.notifications().filter(n => !n.isRead).length);

  // خيارات الفلتر (العناوين عربية)
  filterOptions: { value: FilterKind; label: string }[] = [
    { value: 'all',               label: 'الكل' },
    { value: 'OrderSubmitted',    label: 'طلب جديد' },
    { value: 'OrderStatusChanged',label: 'تحديث الحالة' },
    { value: 'InterviewScheduled',label: 'مقابلة' },
    { value: 'Hired',             label: 'توظيف' },
    { value: 'Rejected',          label: 'رفض' },
    { value: 'UnderReview',       label: 'قيد المراجعة' },
  ];

  async ngOnInit() {
    this.loadNotifications();
    try {
      await this.notifHub.connect();
      // بإمكانك إعادة التحميل عند وصول أي حدث جديد
      // مثال سريع:
      const orig = this.notifHub.lastUserPing;
      const unsub = setInterval(() => {
        if (orig()) { this.loadNotifications(); orig.set(null); }
      }, 700);
      (this as any).__tick = unsub;
    } catch (err) {
      console.error('SignalR connection error', err);
    }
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
    if (this.unreadCount() === 0) return;
    this.notifApi.markAllRead().subscribe({
      next: () => this.notifications.update(list => list.map(n => ({ ...n, isRead: true }))),
      error: (err) => console.error('خطأ في تأشير الكل:', err)
    });
  }

  onNotificationClick(notif: NotificationDto) {
    this.markAsRead(notif);
    // تنقلات حسب الحقول الخفيفة
    if (notif.orderId)      this.router.navigate(['/orders', notif.orderId]);
    else if (notif.jobId)   this.router.navigate(['/jobs', notif.jobId]);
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
      OrderSubmitted:    'طلب جديد',
      OrderStatusChanged:'تحديث الحالة',
      InterviewScheduled:'موعد مقابلة',
      Hired:             'تم قبولك',
      Rejected:          'تم الرفض',
      UnderReview:       'قيد المراجعة',
    };
    return map[notif.notificationType] ?? 'إشعار';
  }

  // حالة الاتصال (اختياري)
  hubState = computed(() => this.notifHub.state());
}
