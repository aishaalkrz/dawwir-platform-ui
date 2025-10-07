/* eslint-disable @angular-eslint/prefer-inject */
import { Component } from '@angular/core';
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
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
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

  /** إظهار/إخفاء كلمة المرور */
  togglePasswordVisibility() { this.showPassword = !this.showPassword; }

  /** إرسال نموذج الدخول */
  submit() {
    this.loginForm.markAllAsTouched();
    if (this.loginForm.invalid) return;

    const payload: LoginRequest = this.loginForm.value;

    this.auth.login(payload, this.rememberMe).subscribe({
      next: async (res) => {
        const roles = res.data?.roles ?? [];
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

  /** توجيه بحسب الدور */
  private async redirectByRoles(roles: { roleName: string; roleScope?: string }[]) {
    const names  = roles.map(r => (r.roleName  || '').toLowerCase());
    const scopes = roles.map(r => (r.roleScope || '').toLowerCase());

    let target = '/';

    if (names.includes('admin')) {
      target = '/admin';
    } else if (
      names.some(n => ['owner','hr','recruiter','employee','company'].includes(n)) ||
      scopes.includes('company')
    ) {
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

  /** استخدام returnUrl فقط إذا كان داخليًا ومسموحًا للأدوار */
  private async tryReturnUrlIfAllowed(roles: { roleName: string; roleScope?: string }[]): Promise<boolean> {
    const url = this.route.snapshot.queryParamMap.get('returnUrl') ?? '';
    if (!url) return false;

    const isSafe = url.startsWith('/') && !url.startsWith('//') && !/^https?:\/\//i.test(url);
    if (!isSafe) return false;

    if (!this.isAllowedForRoles(url, roles)) return false;

    const ok = await this.router.navigateByUrl(url, { replaceUrl: true });
    if (!ok) window.location.href = url;
    return true;
  }

  /** تصريح الوصول حسب المسار */
  private isAllowedForRoles(url: string, roles: { roleName: string; roleScope?: string }[]): boolean {
    const names  = roles.map(r => (r.roleName  || '').toLowerCase());
    const scopes = roles.map(r => (r.roleScope || '').toLowerCase());

    if (url.startsWith('/company')) {
      return (
        scopes.includes('company') ||
        names.includes('company') ||
        names.some(n => ['owner','hr','recruiter','admin'].includes(n))
      );
    }
    if (url.startsWith('/user')) {
      return names.includes('user');
    }
    return true;
  }

  /** روابط سريعة */
  goToHome() { this.router.navigate(['']); }
  goToForgetPasswordPage() { this.router.navigate(['/forget-password']); }
  goToRegister() { this.router.navigate(['/register']); }
}
