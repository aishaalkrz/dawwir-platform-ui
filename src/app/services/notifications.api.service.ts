import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { BehaviorSubject, tap } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface NotificationDto {
  notificationId: number;
  userId: number;
  notificationType: string;
  message: string;
  isRead: boolean;
  sentAt: string;
  actorUserId?: number;
  actorName?: string;
  jobId?: number;
  jobTitle?: string;
  orderId?: number;
  companyId?: number;
}

@Injectable({ providedIn: 'root' })
export class NotificationsApiService {
  private http = inject(HttpClient);
  private base = `${environment.apiBase}/notifications`;

  // عدّاد غير المقروء (لإظهار شارة في الهيدر إن احتجت)
  readonly unreadCount$ = new BehaviorSubject<number>(0);

  // يطابق استعمالك في المكوّن
  getMy(onlyUnread = false) {
    const params = new HttpParams().set('onlyUnread', String(onlyUnread));
    return this.http.get<NotificationDto[]>(this.base, { params });
  }

  markRead(notificationId: number) {
    return this.http.put<void>(`${this.base}/${notificationId}/read`, {}).pipe(
      tap(() => this.unreadCount$.next(Math.max(0, this.unreadCount$.value - 1)))
    );
  }

  markAllRead() {
    return this.http.put<void>(`${this.base}/mark-all-read`, {}).pipe(
      tap(() => this.unreadCount$.next(0))
    );
  }

  // اختياري: لتحميل الشارة عند الإقلاع أو بعد اتصال الهب
  loadUnreadCount() {
    return this.http
      .get<number>(`${this.base}/unread-count`)
      .pipe(tap((c) => this.unreadCount$.next(c)));
  }
}
