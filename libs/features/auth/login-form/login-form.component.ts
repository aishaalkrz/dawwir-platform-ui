import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
/* eslint-disable @angular-eslint/prefer-inject */
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../data-access/auth/auth.service';
import { LoginRequest } from 'libs/data-access/auth/auth.models';

@Component({
  selector: 'app-login-form',
  standalone: true,
  templateUrl: './login-form.component.html',
  styleUrls: ['./login-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FeedbackComponent, IconComponent, CommonModule, ReactiveFormsModule, FormsModule],
})
export class LoginFormComponent {
  loginForm: FormGroup;
  errorMessage: string | null = null;
  showPassword = false;
  rememberMe   = false;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
    });
  }

  togglePasswordVisibility() { this.showPassword = !this.showPassword; }

  submit() {
    this.loginForm.markAllAsTouched();
    if (this.loginForm.invalid) return;

    const payload: LoginRequest = this.loginForm.value;

    this.auth.login(payload, this.rememberMe).subscribe({
      next: async () => {
        // بعد حفظ التوكن والأدوار بالـ AuthService
        if (!(await this.tryReturnUrlIfAllowed())) {
          await this.afterLoginNavigate();
        }
      },
      error: () => {
        this.errorMessage = 'البريد الإلكتروني أو كلمة المرور غير صحيحة';
        this.loginForm.get('password')?.reset();
      },
    });
  }

  /** منطق التوجيه الافتراضي بعد الدخول */
private async afterLoginNavigate() {
  // ✅ لو أدمن النظام → للوحة الأدمن
  if (this.auth.isSystemAdmin?.()) {
    const target = '/admin';
    try {
      const ok = await this.router.navigateByUrl(target, { replaceUrl: true });
      if (!ok) window.location.href = target;
    } catch {
      window.location.href = target;
    }
    return;
  }

  // 🔹 وإلا لو عنده شركات قابلة للإدارة → شركة
  const manageableIds = this.auth.getManageableCompanyIds?.() ?? [];
  if (manageableIds.length > 0) {
    this.auth.setActingMode?.('company');
    this.auth.setPrimaryCompanyId(manageableIds[0]);

    const target = '/company/home';
    try {
      const ok = await this.router.navigateByUrl(target, { replaceUrl: true });
      if (!ok) window.location.href = target;
    } catch {
      window.location.href = target;
    }
    return;
  }

  // 🔸 خلاف ذلك → مستخدم عادي
  this.auth.setActingMode?.('personal');
  const target = '/user/home';
  try {
    const ok = await this.router.navigateByUrl(target, { replaceUrl: true });
    if (!ok) window.location.href = target;
  } catch {
    window.location.href = target;
  }
}

  /** استخدم returnUrl فقط إذا كان داخليًا ومسموحًا حسب الأدوار (بدون Employee) */
  private async tryReturnUrlIfAllowed(): Promise<boolean> {
    const url = this.route.snapshot.queryParamMap.get('returnUrl') ?? '';
    if (!url) return false;

    const isSafe = url.startsWith('/') && !url.startsWith('//') && !/^https?:\/\//i.test(url);
    if (!isSafe) return false;

    if (!this.isAllowedForRoles(url)) return false;

    const ok = await this.router.navigateByUrl(url, { replaceUrl: true });
    if (!ok) window.location.href = url;
    return true;
  }

  /** تصريح الوصول وفق الدور
   *  - /company ==> يتطلب شركة قابلة للإدارة (NOT employee)
   *  - /user    ==> دائمًا مسموح
   */
  private isAllowedForRoles(url: string): boolean {
    if (url.startsWith('/company')) {
      const manageableIds = this.auth.getManageableCompanyIds?.() ?? [];
      return manageableIds.length > 0;
    }
    // بقية الروابط (ومنها /user) مسموحة
    return true;
  }

  // روابط سريعة
  goToHome() { this.router.navigate(['']); }
  goToForgetPasswordPage() { this.router.navigate(['/forget-password']); }
  goToRegister() { this.router.navigate(['/register']); }
}
