import { IconComponent } from '../icons/icon.component';
import { ChangeDetectionStrategy, Component, Input, Signal, ViewEncapsulation } from '@angular/core';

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

/** Uses the existing public toast CSS; messages remain sanitized by Angular bindings. */
@Component({
  selector: 'app-notification-toasts',
  standalone: true,
  imports: [IconComponent],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (position of positions; track position) {
      @if (at(position).length) {
        <div id="toast-container" class="toast-container" [class]="'toast-container ' + position">
          @for (toast of at(position); track toast.id) {
            <div [class]="'ngx-toastr toast-' + toast.kind" role="alert" aria-live="polite"
              [style.opacity]="toast.removing ? 0 : 1"
              [style.transition]="'opacity ' + toast.easeTime + 'ms ' + toast.easing"
              [style.animation]="toast.removing ? 'none' : 'dw-toast-enter ' + toast.easeTime + 'ms ' + toast.easing"
              [attr.tabindex]="toast.tapToDismiss ? 0 : null"
              (keydown.enter)="toast.tapToDismiss && dismiss(toast.id)"
              (keydown.space)="$event.preventDefault(); toast.tapToDismiss && dismiss(toast.id)"
              (click)="toast.tapToDismiss && dismiss(toast.id)"
              (mouseenter)="pause(toast.id)" (mouseleave)="resume(toast.id)">
              <app-icon class="toast-status-icon" [name]="toast.kind === 'success' ? 'check' : toast.kind === 'error' ? 'close' : toast.kind === 'warning' ? 'warning' : 'info'"></app-icon>
              @if (toast.closeButton) {
                <button type="button" class="toast-close-button" aria-label="Close"
                  (click)="$event.stopPropagation(); dismiss(toast.id)"><app-icon name="close" size="md"></app-icon></button>
              }
              @if (toast.title) {
                @if (toast.enableHtml) { <div class="toast-title" [innerHTML]="toast.title"></div> }
                @else { <div class="toast-title">{{ toast.title }}</div> }
              }
              @if (toast.message) {
                @if (toast.enableHtml) { <div class="toast-message" [innerHTML]="toast.message"></div> }
                @else { <div class="toast-message">{{ toast.message }}</div> }
              }
              @if (toast.progressBar) {
                <div class="toast-progress" [style.width.%]="0"
                  [style.animation]="toast.progressActive ? (toast.increasing ? 'dw-toast-progress-up ' : 'dw-toast-progress ') + toast.duration + 'ms linear forwards' : 'none'"></div>
              }
            </div>
          }
        </div>
      }
    }
  `,
  styles: [`
    .toast-container .ngx-toastr {background-image:none}
    .toast-status-icon {position:absolute;left:var(--dw-space-4);top:50%;transform:translateY(-50%)}
    @keyframes dw-toast-enter { from { opacity: 0; } to { opacity: 1; } }
    @keyframes dw-toast-progress { from { width: 100%; } to { width: 0; } }
    @keyframes dw-toast-progress-up { from { width: 0; } to { width: 100%; } }
  `],
})
export class ToastContainerComponent {
  @Input({ required: true }) items!: Signal<readonly NotificationToast[]>;
  @Input({ required: true }) dismiss!: (id: number) => void;
  @Input({ required: true }) pause!: (id: number) => void;
  @Input({ required: true }) resume!: (id: number) => void;
  readonly positions = ['toast-top-center', 'toast-top-right', 'toast-top-left', 'toast-bottom-center', 'toast-bottom-right', 'toast-bottom-left'];
  at(position: string) { return this.items().filter(toast => toast.position === position); }
}
