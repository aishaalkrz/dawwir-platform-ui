import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface NotificationDto {
  notificationId: number;
  userId: number;
  notificationType: string;
  message: string;
  isRead: boolean;
  sentAt: string;
  // حقول خفيفة:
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

  getMy(onlyUnread = false): Observable<NotificationDto[]> {
    const params = new HttpParams().set('onlyUnread', String(!!onlyUnread));
    return this.http.get<NotificationDto[]>(this.base, { params });
  }

  markRead(notificationId: number): Observable<void> {
    return this.http.put<void>(`${this.base}/${notificationId}/read`, {});
  }

  markAllRead(): Observable<void> {
    return this.http.put<void>(`${this.base}/mark-all-read`, {});
  }
}
