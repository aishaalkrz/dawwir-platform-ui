/* eslint-disable @typescript-eslint/no-inferrable-types */
/* eslint-disable @angular-eslint/prefer-inject */
import { Injectable } from '@angular/core';
import { ToastrService, IndividualConfig } from 'ngx-toastr';
import Swal, { SweetAlertIcon } from 'sweetalert2';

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

  constructor(private toastr: ToastrService) {}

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
    this.toastr.success(message, title || '', this.buildOptions(options, 3000));
  }

  error(
    message: string,
    title?: string,
    options?: Partial<IndividualConfig> & { positionClass?: ToastPosition }
  ) {
    this.toastr.error(message, title || '', this.buildOptions(options, 4000));
  }

  warning(
    message: string,
    title?: string,
    options?: Partial<IndividualConfig> & { positionClass?: ToastPosition }
  ) {
    this.toastr.warning(message, title || '', this.buildOptions(options, 3500));
  }

  info(
    message: string,
    title?: string,
    options?: Partial<IndividualConfig> & { positionClass?: ToastPosition }
  ) {
    this.toastr.info(message, title || '', this.buildOptions(options, 3000));
  }

  async confirm(message: string, title: string = 'تأكيد'): Promise<boolean> {
    const result = await Swal.fire({
      title,
      text: message,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'نعم',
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
