/* eslint-disable @angular-eslint/prefer-inject */
import { Injectable, NgZone, signal, computed, inject } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { environment } from 'src/environments/environment';
import { NotificationsApiService } from './notifications.api.service';
import { AuthService } from 'libs/data-access/auth/auth.service';

type UserEvent =
  | 'OrderUnderReview'
  | 'InterviewScheduled'
  | 'OrderRejected'
  | 'OrderHired'
  | 'OrderStatusChanged'
  | 'notifications:readChanged';

export interface NewOrderSubmittedPayload {
  companyId: number;
  orderId: number;
  applicantUserId: number;
  applicantName: string;
  jobId: number;
  jobTitle: string;
  notifIds?: number[];
}

@Injectable({ providedIn: 'root' })
export class NotificationsHubService {
  private hub?: signalR.HubConnection;

  // نبض لأحداث المستخدم (باحث عمل)
  readonly lastUserPing = signal<Date | null>(null);

  // نبض لأحداث الشركة مع الحمولة (طلب جديد)
  readonly lastCompanyPing = signal<NewOrderSubmittedPayload | null>(null);

  // حالة الاتصال
  private _state = signal<'disconnected' | 'connecting' | 'connected' | 'reconnecting'>('disconnected');
  state = computed(() => this._state());

  private auth = inject(AuthService);

  constructor(private zone: NgZone, private api: NotificationsApiService) {}

  async connect(): Promise<void> {
    if (this.hub?.state === signalR.HubConnectionState.Connected) return;

    this._state.set('connecting');

     const hubUrl = (environment as any).signalR?.hubUrl

    this.hub = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl, {
        accessTokenFactory: () => this.auth.getToken() ?? '',
        transport: signalR.HttpTransportType.WebSockets,
      })
      .withAutomaticReconnect()
      .build();

    // ===== أحداث الشركة =====
    this.hub.on('NewOrderSubmitted', (payload: NewOrderSubmittedPayload) => {
      this.zone.run(() => {
        this.lastCompanyPing.set(payload);
      });
    });

    // ===== أحداث المستخدم =====
    const onUser = (eventName: UserEvent, handler: (p: any) => void) => {
      this.hub!.on(eventName, (payload) =>
        this.zone.run(() => {
          handler(payload);
          this.lastUserPing.set(new Date());
        })
      );
    };

    onUser('OrderUnderReview',   () => this.bumpUnread(+1));
    onUser('InterviewScheduled', () => this.bumpUnread(+1));
    onUser('OrderRejected',      () => this.bumpUnread(+1));
    onUser('OrderHired',         () => this.bumpUnread(+1));
    onUser('OrderStatusChanged', () => this.bumpUnread(+1));

    onUser('notifications:readChanged', (p) => {
      if (typeof p?.unread === 'number') this.api.unreadCount$.next(p.unread);
    });

    this.hub.onreconnecting(() => this.zone.run(() => this._state.set('reconnecting')));
    this.hub.onreconnected(() => this.zone.run(() => this._state.set('connected')));
    this.hub.onclose(() => this.zone.run(() => this._state.set('disconnected')));

    await this.hub
      .start()
      .then(() => {
        this._state.set('connected');
        // تحميل شارة غير المقروء بعد الاتصال
        this.api.loadUnreadCount().subscribe();
      })
      .catch((err) => {
        this._state.set('disconnected');
        // eslint-disable-next-line no-console
        console.error('Hub start error', err);
      });
  }

  private bumpUnread(delta: number) {
    this.api.unreadCount$.next(Math.max(0, this.api.unreadCount$.value + delta));
  }

  async joinCompany(companyId: number) {
    if (!this.hub) return;
    try {
      await this.hub.invoke('JoinCompany', companyId);
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('JoinCompany failed', e);
    }
  }

  async leaveCompany(companyId: number) {
    if (!this.hub) return;
    try {
      await this.hub.invoke('LeaveCompany', companyId);
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('LeaveCompany failed', e);
    }
  }

  disconnect() {
    this.hub?.stop();
    this._state.set('disconnected');
  }
}
