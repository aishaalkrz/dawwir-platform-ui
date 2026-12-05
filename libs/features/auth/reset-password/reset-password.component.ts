import { SpinnerComponent } from 'libs/shared/ui/feedback/spinner.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
/* eslint-disable no-useless-escape */
/* eslint-disable @angular-eslint/prefer-inject */
import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../data-access/auth/auth.service';
import { NotificationService } from '../../../shared/ui/notification/notification.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [SpinnerComponent, IconComponent, CommonModule, ReactiveFormsModule],
})
export class ResetPasswordComponent implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);
  private notify = inject(NotificationService);

  loading = signal(false);
  private token: string | null = null;

  // عرّف الـ RegExp قبل form
  private strongPw = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[!@#$%^&*()_\-+\[\]{}|;:',.<>\/?]).{8,}$/;

  // استخدم الدالة (method) مباشرة — لا يوجد "before initialization" الآن
  form = this.fb.group(
    {
      password: ['', [Validators.required, Validators.pattern(this.strongPw)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: this.passwordsMatchValidator }
  );

  get passwordCtrl() { return this.form.controls['password']!; }
  get confirmCtrl()  { return this.form.controls['confirmPassword']!; }

  showPassword = false;
  showConfirm  = false;

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token');
    if (!this.token) {
      this.notify.error('رابط غير صالح: لا يوجد رمز إعادة تعيين.', 'خطأ');
    }
  }

  // ✅ حولناها إلى method بدل arrow property
  private passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
    const pw  = group.get('password')?.value;
    const cpw = group.get('confirmPassword')?.value;
    if (pw && cpw && pw !== cpw) return { passwordsMismatch: true };
    return null;
  }

  toggleEye(which: 'password' | 'confirm') {
    if (which === 'password') this.showPassword = !this.showPassword;
    else this.showConfirm = !this.showConfirm;
  }

  goToLogin() {
    this.router.navigateByUrl('/login');
  }

  onSubmit() {
    if (!this.token) {
      this.notify.error('لا يمكن المتابعة بدون رمز إعادة تعيين صالح.', 'خطأ');
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      if (this.passwordCtrl.hasError('required')) {
        this.notify.error('يرجى إدخال كلمة المرور.', 'خطأ' ,{ positionClass: 'toast-bottom-left' });
      } else if (this.passwordCtrl.hasError('pattern')) {
        this.notify.warning('كلمة المرور ضعيفة. يجب أن تتضمن حرفًا كبيرًا وصغيرًا ورقمًا ورمزًا خاصًا وأن لا تقل عن 8 أحرف.', 'تنبيه',{ positionClass: 'toast-bottom-left' });
      } else if (this.form.hasError('passwordsMismatch')) {
        this.notify.error('كلمتا المرور غير متطابقتين.', 'خطأ', { positionClass: 'toast-bottom-left' });
      }
      return;
    }

    this.loading.set(true);
    const newPassword = this.passwordCtrl.value as string;

    this.auth.resetPassword(this.token, newPassword).subscribe({
      next: (msg) => {
        this.loading.set(false);
        this.notify.success(msg || 'تم تعيين كلمة المرور بنجاح.', 'تم');
        this.router.navigateByUrl('/login');
      },
      error: (err) => {
        this.loading.set(false);
        const status   = err?.status;
        const code     = err?.error?.code as string | undefined;
        const serverMsg = (err?.error?.message || '').toString();

        if (status === 400 && /invalid.*token|رمز.*غير.*صالح/i.test(serverMsg)) {
          this.notify.error('رمز إعادة التعيين غير صالح.', 'خطأ');
          return;
        }
        if (status === 400 && /expired|منتهي/i.test(serverMsg)) {
          this.notify.error('انتهت صلاحية رابط إعادة التعيين. اطلب رابطًا جديدًا.', 'انتهت الصلاحية');
          return;
        }
        if (status === 400 && (/weak|ضعيف/i.test(serverMsg) || code === 'WEAK_PASSWORD')) {
          this.passwordCtrl.setErrors({ ...(this.passwordCtrl.errors || {}), pattern: true });
          this.passwordCtrl.markAsTouched();
          this.notify.warning('كلمة المرور ضعيفة. الرجاء اتباع الشروط المطلوبة.', 'تنبيه');
          return;
        }

        this.notify.error(serverMsg || 'تعذر إتمام العملية. حاول مجددًا.', 'خطأ');
      },
    });
  }
}
