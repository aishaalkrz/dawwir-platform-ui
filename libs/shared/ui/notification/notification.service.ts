import { ICONS, IconName } from '../icons/icons';
/* eslint-disable @typescript-eslint/no-inferrable-types */
import { ApplicationRef, ComponentRef, createComponent, DestroyRef, DOCUMENT, EnvironmentInjector, inject, Injectable, signal } from '@angular/core';
import { ToastContainerComponent, type NotificationToast } from './toast-container.component';
import type { IndividualConfig } from 'ngx-toastr';
import Swal from 'sweetalert2/dist/sweetalert2.esm.all.js';
import type { SweetAlertIcon, SweetAlertOptions } from 'sweetalert2';

export interface ConfirmationOptions {
  variant?: 'default' | 'danger' | 'warning' | 'success';
  confirmLabel?: string;
}

export type ToastPosition =
  | 'toast-top-right'
  | 'toast-top-left'
  | 'toast-top-center'
  | 'toast-bottom-right'
  | 'toast-bottom-left'
  | 'toast-bottom-center';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly DEFAULT_POSITION: ToastPosition = 'toast-top-center';

  private readonly application = inject(ApplicationRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly environment = inject(EnvironmentInjector);
  private readonly document = inject(DOCUMENT);
  private readonly items = signal<readonly NotificationToast[]>([]);
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
  private readonly options = new Map<number, Partial<IndividualConfig>>();
  private nextId = 0;
  private mounted = false;
  private view?: ComponentRef<ToastContainerComponent>;

  private mount() {
    if (this.mounted) return;
    const element = this.document.createElement('app-notification-toasts');
    const component = createComponent(ToastContainerComponent, { environmentInjector: this.environment, hostElement: element });
    component.setInput('items', this.items.asReadonly());
    component.setInput('dismiss', (id: number) => this.dismiss(id));
    component.setInput('pause', (id: number) => this.pause(id));
    component.setInput('resume', (id: number) => this.resume(id));
    this.document.body.appendChild(element);
    this.application.attachView(component.hostView);
    component.changeDetectorRef.detectChanges();
    this.view = component;
    this.mounted = true;
    this.destroyRef.onDestroy(() => {
      for (const timer of this.timers.values()) clearTimeout(timer);
      this.application.detachView(component.hostView);
      component.destroy();
      element.remove();
    });
  }

  private show(kind: NotificationToast['kind'], message: string, title: string, options: Partial<IndividualConfig>) {
    // Match the existing preventDuplicates + includeTitleDuplicates=false configuration.
    if (message && this.items().some(toast => toast.message === message)) return;
    this.mount();
    const id = ++this.nextId;
    const duration = options.timeOut ?? 5000;
    const timed = options.disableTimeOut !== true && options.disableTimeOut !== 'timeOut' && duration > 0;
    this.options.set(id, options);
    this.items.update(items => [{ id, kind, message, title, position: options.positionClass ?? this.DEFAULT_POSITION,
      closeButton: options.closeButton ?? true, progressBar: options.progressBar ?? true,
      enableHtml: options.enableHtml ?? true, tapToDismiss: options.tapToDismiss ?? true,
      easeTime: Number(options.easeTime ?? 300), easing: options.easing ?? 'ease-in',
      duration, progressActive: timed, increasing: options.progressAnimation === 'increasing', removing: false }, ...items]);
    this.render();
    if (timed) this.schedule(id, duration);
  }

  private render() {
    // The view is created programmatically and can receive notifications outside the Angular zone.
    if (this.view && !this.view.hostView.destroyed) {
      const element = this.view.location.nativeElement as HTMLElement;
      const target = this.overlayTarget();
      if (element.parentElement !== target) target.append(element);
      this.view.changeDetectorRef.detectChanges();
    }
  }

  private patch(id: number, changes: Partial<NotificationToast>) {
    this.items.update(items => items.map(toast => toast.id === id ? { ...toast, ...changes } : toast));
    this.render();
  }

  private schedule(id: number, duration: number) {
    clearTimeout(this.timers.get(id));
    this.timers.set(id, setTimeout(() => this.dismiss(id), duration));
  }

  private pause(id: number) {
    if (this.items().find(toast => toast.id === id)?.removing || this.options.get(id)?.disableTimeOut === 'extendedTimeOut') return;
    clearTimeout(this.timers.get(id));
    this.patch(id, { progressActive: false });
  }

  private resume(id: number) {
    const options = this.options.get(id);
    const toast = this.items().find(item => item.id === id);
    const duration = options?.extendedTimeOut ?? 2000;
    if (!options || !toast || toast.removing || options.disableTimeOut === true || options.disableTimeOut === 'extendedTimeOut' || duration === 0) return;
    this.patch(id, { duration, progressActive: true });
    this.schedule(id, duration);
  }

  private dismiss(id: number) {
    const toast = this.items().find(item => item.id === id);
    if (!toast || toast.removing) return;
    clearTimeout(this.timers.get(id));
    this.patch(id, { removing: true, progressActive: false });
    this.timers.set(id, setTimeout(() => {
      this.items.update(items => items.filter(item => item.id !== id));
      this.render();
      this.options.delete(id);
      this.timers.delete(id);
    }, toast.easeTime));
  }

  private buildOptions(
    options: Partial<IndividualConfig> & { positionClass?: ToastPosition } | undefined,
    fallbackTimeout: number
  ): Partial<IndividualConfig> {
    return {
      positionClass: options?.positionClass ?? this.DEFAULT_POSITION,
      timeOut: options?.timeOut ?? fallbackTimeout,
      closeButton: options?.closeButton ?? true,
      progressBar: options?.progressBar ?? true,
      enableHtml: options?.enableHtml ?? true,
      ...options,
    };
  }

  success(
    message: string,
    title?: string,
    options?: Partial<IndividualConfig> & { positionClass?: ToastPosition }
  ) {
    this.show('success', message, title || '', this.buildOptions(options, 3000));
  }

  error(
    message: string,
    title?: string,
    options?: Partial<IndividualConfig> & { positionClass?: ToastPosition }
  ) {
    this.show('error', message, title || '', this.buildOptions(options, 4000));
  }

  warning(
    message: string,
    title?: string,
    options?: Partial<IndividualConfig> & { positionClass?: ToastPosition }
  ) {
    this.show('warning', message, title || '', this.buildOptions(options, 3500));
  }

  info(
    message: string,
    title?: string,
    options?: Partial<IndividualConfig> & { positionClass?: ToastPosition }
  ) {
    this.show('info', message, title || '', this.buildOptions(options, 3000));
  }

  private overlayTarget(): HTMLElement {
    return this.document.activeElement?.closest<HTMLElement>('dialog[open]') ??
      Array.from(this.document.querySelectorAll<HTMLDialogElement>('dialog[open]')).at(-1) ?? this.document.body;
  }

  private modalPresentation(): SweetAlertOptions {
    return {target: this.overlayTarget(),
      buttonsStyling: false, customClass: {popup: 'dw-dialog', confirmButton: 'dw-button dw-button--primary', cancelButton: 'dw-button dw-button--outline'}};
  }

  async confirm(message: string, title: string = 'تأكيد', options: ConfirmationOptions = {}): Promise<boolean> {
    const variant = options.variant ?? 'default';
    const direction = this.document.defaultView?.getComputedStyle(this.document.activeElement ?? this.document.body).direction ?? 'rtl';
    const icons: Record<NonNullable<ConfirmationOptions['variant']>, IconName> = {default:'info', danger:'trash', warning:'warning', success:'check'};
    const result = await Swal.fire({
      ...this.modalPresentation(),
      title,
      text: message,
      icon: 'info',
      iconHtml: '<span class="dw-confirmation__glyph" aria-hidden="true"></span>',
      customClass: {popup:'dw-dialog dw-confirmation dw-confirmation--'+variant, confirmButton:'dw-button', cancelButton:'dw-button'},
      didOpen: popup => {
        popup.dataset['variant'] = variant; popup.dir = direction;
        // Port the reference header/icon/heading structure; SweetAlert retains focus and Promise handling.
        popup.style.display = 'flex'; popup.style.flexDirection = 'column';
        const header = this.document.createElement('header'); header.className = 'dw-confirmation__header';
        const heading = this.document.createElement('div'); heading.className = 'dw-confirmation__heading';
        const icon = popup.querySelector<HTMLElement>('.swal2-icon');
        const titleElement = popup.querySelector<HTMLElement>('.swal2-title');
        const glyph = popup.querySelector<HTMLElement>('.dw-confirmation__glyph');
        if (icon) header.append(icon); if (titleElement) heading.append(titleElement);
        header.append(heading); popup.prepend(header);
        if (glyph) glyph.style.maskImage = `url("${new URL(ICONS[icons[variant]], this.document.baseURI).href}")`;
      },
      showCancelButton: true,
      confirmButtonText: options.confirmLabel ?? (variant === 'danger' ? 'حذف' : 'نعم'),
      cancelButtonText: 'إلغاء',
      focusCancel: true,
    });
    return result.isConfirmed;
  }

  alertSuccess(message: string, title: string = 'نجاح') {
    this.fireModal(message, title, 'success');
  }

  alertError(message: string, title: string = 'خطأ') {
    this.fireModal(message, title, 'error');
  }

  alertInfo(message: string, title: string = 'معلومة') {
    this.fireModal(message, title, 'info');
  }

  alertWarning(message: string, title: string = 'تحذير') {
    this.fireModal(message, title, 'warning');
  }

  private fireModal(message: string, title: string, icon: SweetAlertIcon) {
    Swal.fire({
      ...this.modalPresentation(),
      icon,
      title,
      text: message,
      confirmButtonText: 'موافق',
      timer: 5000,
      timerProgressBar: true,
      showClass: { popup: 'animate__animated animate__fadeInDown' },
      hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    });
  }
}
