import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { environment } from "src/environments/environment";
import { NotificationDto } from "../models/Notification.model";



// notifications.service.ts
@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private http = inject(HttpClient);
  private base = `${environment.apiBase}/notifications`;

  getMy(onlyUnread = false) {
    return this.http.get<NotificationDto[]>(`${this.base}?onlyUnread=${onlyUnread}`);
  }
  markRead(id: number) {
    return this.http.put<void>(`${this.base}/${id}/read`, {});
  }
  markAllRead() {
    return this.http.put<void>(`${this.base}/mark-all-read`, {});
  }
}
