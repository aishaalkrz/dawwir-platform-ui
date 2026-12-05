import { IconComponent } from '../icons/icon.component';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
  Signal,
} from '@angular/core';
export interface NotificationToast {
  id: number;
  kind: 'success' | 'error' | 'warning' | 'info';
  message: string;
  title: string;
  position: string;
  closeButton: boolean;
  progressBar: boolean;
  enableHtml: boolean;
  tapToDismiss: boolean;
  easeTime: number;
  easing: string;
  duration: number;
  progressActive: boolean;
  increasing: boolean;
  removing: boolean;
}

/** Almohtaref toast presentation; Dawwir's delivery/options/timers remain unchanged. */
@Component({
  selector: 'app-notification-toasts',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './toast-container.component.html',
  styleUrl: './toast-container.component.scss',
})
export class ToastContainerComponent {
  @Input({ required: true }) items!: Signal<readonly NotificationToast[]>;
  @Input({ required: true }) dismiss!: (id: number) => void;
  @Input({ required: true }) pause!: (id: number) => void;
  @Input({ required: true }) resume!: (id: number) => void;
  readonly positions = [
    'toast-top-center',
    'toast-top-right',
    'toast-top-left',
    'toast-bottom-center',
    'toast-bottom-right',
    'toast-bottom-left',
  ];
  at(position: string) {
    return this.items().filter((toast) => toast.position === position);
  }
  readonly toastIcons = {
    success: 'check',
    error: 'close',
    warning: 'warning',
    info: 'info',
  } as const;
}
