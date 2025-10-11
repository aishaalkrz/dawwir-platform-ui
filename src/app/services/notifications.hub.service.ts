// src/app/services/notifications.hub.service.ts
import { Injectable, inject, signal } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { signalR as cfg } from 'src/environments/environment';
import { AuthService } from 'libs/data-access/auth/auth.service';
import { NotificationService as UiNotify } from 'libs/shared/ui/notification';
import { NotificationsApiService, NotificationDto } from './notifications.api.service'; // ⬅️ أضف هذا

export type HubConnectionState = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

@Injectable({ providedIn: 'root' })
export class NotificationsHubService {
  private auth  = inject(AuthService);
  private toast = inject(UiNotify);
  private api   = inject(NotificationsApiService); // ⬅️ API الإشعارات

  private conn: signalR.HubConnection | null = null;
  state = signal<HubConnectionState>('disconnected');

  // إشارات اختيارية للتتبّع الداخلي
  lastCompanyPing = signal<any | null>(null);
  lastUserPing    = signal<any | null>(null);

  /** يجلب نصّ الإشعار الحقيقي من الـ API (يحمل اسم الشركة) ويعرضه كتوسط */
  private toastFromNotif = (notifId?: number, fallback?: string) => {
    if (!notifId) {
      if (fallback) this.toast.info(fallback);
      return;
    }
    this.api.getMy(true).subscribe({
      next: (list: NotificationDto[]) => {
        const n = list.find(x => x.notificationId === notifId);
        if (n?.message?.trim()) {
          // الرسالة مكتوبة من السيرفر وتتضمن "اسم الشركة"
          this.toast.info(n.message);
        } else if (fallback) {
          this.toast.info(fallback);
        }
      },
      error: () => {
        if (fallback) this.toast.info(fallback);
      }
    });
  };

  async connect(): Promise<void> {
    if (this.conn || this.state() === 'connected' || this.state() === 'connecting') return;

    this.state.set('connecting');

    this.conn = new signalR.HubConnectionBuilder()
      .withUrl(cfg.hubUrl, {
        accessTokenFactory: () => this.auth.getToken() ?? '',
        transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling,
        withCredentials: true,
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000])
      .build();

    this.conn.onreconnecting(() => this.state.set('reconnecting'));
    this.conn.onreconnected(() => this.state.set('connected'));
    this.conn.onclose(() => { this.state.set('disconnected'); this.conn = null; });

    /* ===================== أحداث الشركة ===================== */
    this.conn.on('NewOrderSubmitted', payload => {
      // لا تغيير هنا: إشعار الشركة يعرض اسم "المتقدّم"
      this.lastCompanyPing.set(payload);
      this.toast.info(`طلب جديد على "${payload?.jobTitle}" من ${payload?.applicantName}`);
    });

    /* ===================== أحداث المستخدم ===================== */
    // جميع هذه الأحداث يأتي معها notifId -> نسترجع الرسالة من الـ API
    this.conn.on('OrderUnderReview', (p: { orderId: number; note?: string | null; notifId?: number }) => {
      this.lastUserPing.set({ type: 'UnderReview', ...p });
      // fallback عام لو ما قدرنا نجلب الرسالة:
      const fallback = 'تم تحويل طلبك إلى قيد المراجعة.';
      this.toastFromNotif(p?.notifId, fallback);
    });

    this.conn.on('InterviewScheduled', (p: { orderId: number; interviewAt?: string; note?: string | null; notifId?: number }) => {
      this.lastUserPing.set({ type: 'Interview', ...p });
      const when = p?.interviewAt ? new Date(p.interviewAt).toLocaleString() : '';
      const fallback = when ? `تم تحديد موعد مقابلة بتاريخ ${when}.` : 'تم نقل طلبك إلى مرحلة المقابلة.';
      this.toastFromNotif(p?.notifId, fallback);
    });

    this.conn.on('OrderRejected', (p: { orderId: number; note?: string | null; notifId?: number }) => {
      this.lastUserPing.set({ type: 'Rejected', ...p });
      const fallback = 'نعتذر، لم يتم قبول طلبك.';
      this.toastFromNotif(p?.notifId, fallback);
    });

    this.conn.on('OrderHired', (p: { orderId: number; companyId?: number; jobId?: number; note?: string | null; notifId?: number }) => {
      this.lastUserPing.set({ type: 'Hired', ...p });
      const fallback = 'مبروك! تم قبولك.';
      this.toastFromNotif(p?.notifId, fallback);
    });

    // احتياطي: حدث عام
    this.conn.on('OrderStatusChanged', (p: { orderId: number; status: string; notifId?: number }) => {
      this.lastUserPing.set({ type: 'Changed', ...p });
      const fallback = `تم تحديث حالة طلبك إلى: ${p?.status}`;
      this.toastFromNotif(p?.notifId, fallback);
    });

    await this.conn.start();
    this.state.set('connected');
  }

  async disconnect(): Promise<void> {
    if (!this.conn) return;
    try { await this.conn.stop(); }
    finally { this.conn = null; this.state.set('disconnected'); }
  }
}
