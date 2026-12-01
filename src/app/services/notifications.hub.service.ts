/* eslint-disable @angular-eslint/prefer-inject */
import { Injectable, NgZone, signal, computed, inject } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { signalR as signalRConfig } from 'src/environments/environment';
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
    if (this.hub && this.hub.state !== signalR.HubConnectionState.Disconnected) return;

    this._state.set('connecting');

     const hubUrl = signalRConfig.hubUrl

    const hub = this.hub = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl, {
        accessTokenFactory: () => this.auth.getToken() ?? '',
        transport: signalR.HttpTransportType.WebSockets,
      })
      .configureLogging({
        // SignalR transport messages can contain access_token URLs. Do not forward message text.
        log(level: signalR.LogLevel) {
          if (level === signalR.LogLevel.Warning) console.warn('SignalR transport warning');
          else if (level >= signalR.LogLevel.Error && level < signalR.LogLevel.None) console.error('SignalR transport error');
        }
      })
      .withAutomaticReconnect()
      .build();

    // ===== أحداث الشركة =====
    hub.on('NewOrderSubmitted', (payload: NewOrderSubmittedPayload) => {
      this.zone.run(() => {
        this.lastCompanyPing.set(payload);
      });
    });

    // ===== أحداث المستخدم =====
    const onUser = (eventName: UserEvent, handler: (p: unknown) => void) => {
      hub.on(eventName, (payload) =>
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
      if (p && typeof p === 'object' && 'unread' in p && typeof p.unread === 'number') this.api.unreadCount$.next(p.unread);
    });

    hub.onreconnecting(() => this.zone.run(() => this._state.set('reconnecting')));
    hub.onreconnected(() => this.zone.run(() => this._state.set('connected')));
    hub.onclose(() => this.zone.run(() => this._state.set('disconnected')));

    await hub
      .start()
      .then(() => {
        this._state.set('connected');
        // تحميل شارة غير المقروء بعد الاتصال
        this.api.loadUnreadCount().subscribe({ error: () => console.warn('Notification unread count unavailable') });
      })
      .catch(() => {
        this._state.set('disconnected');
        console.error('Hub start failed');
      });
  }

  private bumpUnread(delta: number) {
    this.api.unreadCount$.next(Math.max(0, this.api.unreadCount$.value + delta));
  }

  async joinCompany(companyId: number) {
    if (!this.hub) return;
    try {
      await this.hub.invoke('JoinCompany', companyId);
    } catch {
      console.error('JoinCompany failed');
    }
  }

  async leaveCompany(companyId: number) {
    if (!this.hub) return;
    try {
      await this.hub.invoke('LeaveCompany', companyId);
    } catch {
      console.error('LeaveCompany failed');
    }
  }

  disconnect() {
    this.hub?.stop();
    this._state.set('disconnected');
  }
}
