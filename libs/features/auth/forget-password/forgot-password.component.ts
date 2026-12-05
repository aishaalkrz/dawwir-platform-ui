import { SpinnerComponent } from 'libs/shared/ui/feedback/spinner.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
/* eslint-disable @angular-eslint/prefer-inject */
import { Component, inject, signal, OnInit, OnDestroy, ElementRef, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormBuilder, Validators, ReactiveFormsModule, AbstractControl } from '@angular/forms';
import { AuthService } from '../../../data-access/auth/auth.service';
import { NotificationService } from '../../../shared/ui/notification/notification.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [SpinnerComponent, IconComponent, CommonModule, ReactiveFormsModule],
  templateUrl: './forgot-password.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './forgot-password.component.scss',
})
export class ForgotPasswordComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private notify = inject(NotificationService);

  @ViewChild('emailInput') emailInput!: ElementRef<HTMLInputElement>;

  loading = signal(false);
  private subs = new Subscription();

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  get emailCtrl(): AbstractControl {
    return this.form.controls['email']!;
  }

  ngOnInit(): void {
    // أي تغيير بالبريد يزيل أخطاء الخادم المخصصة
    this.subs.add(
      this.emailCtrl.valueChanges.subscribe(() => {
        const errors = { ...(this.emailCtrl.errors || {}) };
        delete (errors as any)['notFound'];
        this.emailCtrl.setErrors(Object.keys(errors).length ? errors : null);
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  goToLogin() {
    this.router.navigate(['login']);
  }

  private focusEmail() {
    setTimeout(() => this.emailInput?.nativeElement.focus(), 0);
  }

  onSubmit() {

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusEmail();
      return;
    }

    this.loading.set(true);
    const email = (this.form.value.email || '').trim();

    this.auth.forgotPassword(email).subscribe({
      next: (msg) => {
        this.loading.set(false);
        this.notify.success(msg || '.تم إرسال رابط إعادة التعيين', 'تم الإرسال'); // Toast نجاح
      },
      error: (err) => {
        this.loading.set(false);

        const status = err?.status;
        const code = err?.error?.code as string | undefined;
        const serverMsg = (err?.error?.message || '').toString();

        // حقلية: بريد غير موجود → رسالة تحت الحقل فقط
        if (status === 404 || code === 'EMAIL_NOT_FOUND' ||
            /not\s*found|does\s*not\s*exist|غير.*موجود/i.test(serverMsg)) {
          const current = this.emailCtrl.errors || {};
          this.emailCtrl.setErrors({ ...current, notFound: true });
          this.emailCtrl.markAsTouched();
          this.focusEmail();
          return;
        }

        // حقلية: صيغة البريد غير صحيحة → رسالة تحت الحقل فقط
        if (status === 400 && (code === 'INVALID_EMAIL' ||
            /invalid.*email|صيغة.*البريد/i.test(serverMsg))) {
          const current = this.emailCtrl.errors || {};
          this.emailCtrl.setErrors({ ...current, email: true });
          this.emailCtrl.markAsTouched();
          this.focusEmail();
          return;
        }

        // غير حقلية: حساب غير مفعّل أو شبكة/خادم → Toast واضح
        if (status === 400 && code === 'USER_INACTIVE') {
          this.notify.error('.هذا الحساب غير مفعّل', 'خطأ');
          return;
        }
        if (status === 0) {
          this.notify.error('.تعذّر الاتصال بالخادم. تحقّق من العنوان والشهادة', 'خطأ شبكة');
          return;
        }

        this.notify.error(serverMsg || '.تعذّر معالجة الطلب. حاول مجددًا', 'خطأ');
      },
    });
  }
}
