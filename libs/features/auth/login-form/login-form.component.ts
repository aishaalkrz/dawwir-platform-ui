/* eslint-disable @angular-eslint/prefer-inject */
/* eslint-disable @typescript-eslint/no-inferrable-types */
import { Component } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  FormsModule,
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../data-access/auth/auth.service';
import { LoginRequest } from 'libs/data-access/auth/auth.models';

@Component({
  selector: 'app-login-form',
  standalone: true,
  templateUrl: './login-form.component.html',
  styleUrls: ['./login-form.component.scss'],
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
})
export class LoginFormComponent {
  loginForm: FormGroup;
  errorMessage: string | null = null;
  showPassword: boolean = false;
  rememberMe: boolean = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
    });
  }

  // ===== UI helpers =====
  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  // ===== Submit =====
  submit() {
    this.loginForm.markAllAsTouched();
    if (!this.loginForm.dirty || this.loginForm.invalid) return;

    const payload: LoginRequest = this.loginForm.value;

    this.authService.login(payload, this.rememberMe).subscribe({
      next: async (res) => {
        const roles = res.data?.roles ?? [];
        // جرّب returnUrl الآمن والمسموح للأدوار
        if (!(await this.tryReturnUrlIfAllowed(roles))) {
          await this.redirectByRoles(roles);
        }
      },
      error: () => {
        this.errorMessage = 'البريد الإلكتروني أو كلمة المرور غير صحيحة';
        this.loginForm.get('password')?.reset();
      },
    });
  }

  // ===== Navigation logic =====
  private async redirectByRoles(roles: { roleName: string }[]) {
    const names = roles.map((r) => (r.roleName || '').toLowerCase());

    let target = '/';
    if (names.includes('admin')) {
      target = '/admin';
    } else if (names.some((n) => ['owner', 'hr', 'recruiter'].includes(n))) {
      target = '/company/home';
    } else if (names.includes('user')) {
      target = '/user/home';
    }

    try {
      const ok = await this.router.navigateByUrl(target, { replaceUrl: true });
      if (!ok) window.location.href = target;
    } catch {
      window.location.href = target;
    }
  }

  private async tryReturnUrlIfAllowed(
    roles: { roleName: string; roleScope?: string }[]
  ): Promise<boolean> {
    // نقرأ returnUrl عند الحاجة فقط
    const url = this.route.snapshot.queryParamMap.get('returnUrl') ?? '';
    if (!url) return false;

    // آمن داخليًا فقط
    const isSafe =
      url.startsWith('/') &&
      !url.startsWith('//') &&
      !/^https?:\/\//i.test(url);
    if (!isSafe) return false;

    // تحقّق إن كانت الأدوار تسمح بهذه الوجهة
    if (!this.isAllowedForRoles(url, roles)) return false;

    const ok = await this.router.navigateByUrl(url, { replaceUrl: true });
    if (!ok) window.location.href = url;
    return true;
  }

  private isAllowedForRoles(
    url: string,
    roles: { roleName: string; roleScope?: string }[]
  ): boolean {
    const names = roles.map((r) => (r.roleName || '').toLowerCase());
    const scopes = roles.map((r) => (r.roleScope || '').toLowerCase());

  if (url.startsWith('/company')) {
  const hasCompanyRole =
    (scopes.includes('company') || names.includes('company')) &&
    names.some(n => ['owner', 'hr', 'recruiter', 'admin', 'company'].includes(n));
  return hasCompanyRole;
}


    // صفحات المستخدم تتطلب دور User
    if (url.startsWith('/user')) {
      return names.includes('user');
    }

    // باقي الصفحات عامة
    return true;
    }

  // ===== Quick links =====
  goToHome() {
    this.router.navigate(['']);
  }
  goToForgetPasswordPage() {
    this.router.navigate(['/forget-password']);
  }
  goToRegister() {
    this.router.navigate(['/register']);
  }
}
