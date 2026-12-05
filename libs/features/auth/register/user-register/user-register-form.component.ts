import { SpinnerComponent } from 'libs/shared/ui/feedback/spinner.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
/* eslint-disable @typescript-eslint/no-non-null-assertion */
/* eslint-disable no-useless-escape */

import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, Validators, AbstractControl, ValidationErrors, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../../data-access/auth/auth.service';
import { NotificationService } from '../../../../shared/ui/notification';

@Component({
  selector: 'app-user-register-form',
  standalone: true,
  imports: [SpinnerComponent, IconComponent, CommonModule, ReactiveFormsModule],
  templateUrl: './user-register-form.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './user-register-form.component.scss',
})
export class UserRegisterFormComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private notify = inject(NotificationService);
  private router = inject(Router);

  showPassword = false;
  showConfirmPassword = false;
  loading = signal(false);

  private passwordStrong =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()\[\]{}\-_=+;:'",.<>/?\\|`~]).{8,}$/;

  form = this.fb.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(10)]],
      email: ['', [Validators.required, Validators.email]],
      nationalNumber: ['', [Validators.required, Validators.pattern(/^\d{10,}$/)]],
      password: ['', [Validators.required, Validators.pattern(this.passwordStrong)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [this.passwordsMatchValidator] }
  );

  get fullNameCtrl(): AbstractControl { return this.form.controls['fullName']!; }
  get emailCtrl(): AbstractControl { return this.form.controls['email']!; }
  get nationalCtrl(): AbstractControl { return this.form.controls['nationalNumber']!; }
  get passwordCtrl(): AbstractControl { return this.form.controls['password']!; }
  get confirmCtrl(): AbstractControl { return this.form.controls['confirmPassword']!; }

  private passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
    const pass = group.get('password')?.value;
    const confirm = group.get('confirmPassword')?.value;
    return pass && confirm && pass !== confirm ? { passwordMismatch: true } : null;
  }

  togglePasswordVisibility() { this.showPassword = !this.showPassword; }
  toggleConfirmPasswordVisibility() { this.showConfirmPassword = !this.showConfirmPassword; }

  goToRegister() { this.router.navigate(['/register']); }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    const payload = {
      fullName: (this.fullNameCtrl.value as string).trim(),
      email: (this.emailCtrl.value as string).trim().toLowerCase(),
      nationalNumber: (this.nationalCtrl.value as string).trim(),
      password: this.passwordCtrl.value as string,
    };

    this.auth.registerUser(payload).subscribe({
      next: (msg) => {
        this.loading.set(false);
        this.notify.success('.تم إنشاء الحساب بنجاح', 'نجاح',{positionClass : 'toast-top-center'});
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.loading.set(false);
        const status = err?.status as number | undefined;
        const serverMsg = (err?.error?.message || '').toString();


        if (/Invalid email format/i.test(serverMsg)) {
          this.emailCtrl.setErrors({ ...(this.emailCtrl.errors || {}), email: true });
          this.emailCtrl.markAsTouched();
          return;
        }
        if (/Email must be a Gmail address/i.test(serverMsg)) {
          this.emailCtrl.setErrors({ ...(this.emailCtrl.errors || {}), domain: true });
          this.emailCtrl.markAsTouched();
          return;
        }
        if (/Password must be strong/i.test(serverMsg)) {
          this.passwordCtrl.setErrors({ ...(this.passwordCtrl.errors || {}), pattern: true });
          this.passwordCtrl.markAsTouched();
          return;
        }
        if (/National number must contain digits only/i.test(serverMsg)) {
          this.nationalCtrl.setErrors({ ...(this.nationalCtrl.errors || {}), pattern: true });
          this.nationalCtrl.markAsTouched();
          return;
        }
        if (/Email already registered/i.test(serverMsg)) {
          this.emailCtrl.setErrors({ ...(this.emailCtrl.errors || {}), taken: true });
          this.emailCtrl.markAsTouched();
          return;
        }
        if (/National number already exists/i.test(serverMsg)) {
          this.nationalCtrl.setErrors({ ...(this.nationalCtrl.errors || {}), taken: true });
          this.nationalCtrl.markAsTouched();
          return;
        }

        // أخطاء شبكة/خادم فقط هي اللي نطلّع لها توستر
        if (status === 0 || status! >= 500) {
          this.notify.error('.حدث خطأ في الخادم أو الاتصال. حاول لاحقاً', 'خطأ',{positionClass : 'toast-top-center'});
        } else {
          this.form.setErrors({ server: true });
        }
      },
    });
  }
}
