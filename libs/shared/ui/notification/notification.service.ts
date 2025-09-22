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

@Injectable({
  providedIn: 'root'
})
export class NotificationService {

  constructor(private toastr: ToastrService) {}

  // 🌟 رسائل سريعة (Toasts)
  success(
    message: string,
    title: string = 'نجاح',
    options?: Partial<IndividualConfig> & { positionClass?: ToastPosition }
  ) {
    this.toastr.success(message, title, {
      positionClass: options?.positionClass || 'toast-top-right',
      timeOut: options?.timeOut ?? 3000,
      closeButton: true,
      progressBar: true,
      enableHtml: true,
      ...options
    });
  }

  error(
    message: string,
    title: string = 'خطأ',
    options?: Partial<IndividualConfig> & { positionClass?: ToastPosition }
  ) {
    this.toastr.error(message, title, {
      positionClass: options?.positionClass || 'toast-top-right',
      timeOut: options?.timeOut ?? 4000,
      closeButton: true,
      progressBar: true,
      enableHtml: true,
      
      ...options
    });
  }

  warning(
    message: string,
    title: string = 'تحذير',
    options?: Partial<IndividualConfig> & { positionClass?: ToastPosition }
  ) {
    this.toastr.warning(message, title, {
      positionClass: options?.positionClass || 'toast-top-right',
      timeOut: options?.timeOut ?? 3500,
      closeButton: true,
      progressBar: true,
      enableHtml: true,
      ...options
    });
  }

  info(
    message: string,
    title: string = 'معلومة',
    options?: Partial<IndividualConfig> & { positionClass?: ToastPosition }
  ) {
    this.toastr.info(message, title, {
      positionClass: options?.positionClass || 'toast-top-right',
      timeOut: options?.timeOut ?? 3000,
      closeButton: true,
      progressBar: true,
      enableHtml: true,
      ...options
    });
  }

  // 🌟 رسائل منبثقة (Modals) باستخدام SweetAlert2
  async confirm(message: string, title: string = 'تأكيد'): Promise<boolean> {
    const result = await Swal.fire({
      title,
      text: message,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'نعم',
      cancelButtonText: 'إلغاء',
      focusCancel: true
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
      showClass: {
        popup: 'animate__animated animate__fadeInDown'
      },
      hideClass: {
        popup: 'animate__animated animate__fadeOutUp'
      }
    });
  }

  
}
