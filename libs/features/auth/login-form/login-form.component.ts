/* eslint-disable @typescript-eslint/no-non-null-assertion */
/* eslint-disable @typescript-eslint/no-inferrable-types */
/* eslint-disable @angular-eslint/prefer-inject */
import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { AuthService } from '../../../data-access/auth/auth.service';
import { LoginRequest } from '../../../data-access/auth/auth.models';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login-form',
  templateUrl: './login-form.component.html',
  styleUrls: ['./login-form.component.scss'],
  imports: [CommonModule, ReactiveFormsModule],
})
export class LoginFormComponent implements OnInit {
  loginForm: FormGroup;
  errorMessage: string | null = null;
  showPassword: boolean = false;
  rememberMe: boolean = false;

  // نقرأ returnUrl من كويري سترينغ
  private returnUrl?: string;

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

    this.returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? undefined;

    // اختياري: لو المستخدم أصلاً مسجّل، رجّعه مباشرة
    if (this.authService.isAuthenticated?.() && this.tryReturnUrl()) {
      // تم التوجيه حسب returnUrl
    }
  }
  ngOnInit(): void {
      this.authService.logout();
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

 submit() {
  this.loginForm.markAllAsTouched();
  if (!this.loginForm.dirty || this.loginForm.invalid) return;

  const request: LoginRequest = this.loginForm.value;

  this.authService.login(request, this.rememberMe).subscribe({
    next: (res) => {
      // نجاح حقيقي هنا فقط
      if (!this.tryReturnUrl()) {
        this.redirectByRoles(res.data?.roles ?? []);
      }
    },
    error: () => {
      this.errorMessage = 'البريد الإلكتروني أو كلمة المرور غير صحيحة';
      this.loginForm.get('password')?.reset();
    },
  });
}


  // يحاول التوجيه إلى returnUrl إن كان داخليًّا وآمنًا
  private tryReturnUrl(): boolean {
    if (!this.returnUrl) return false;
    const url = this.returnUrl;

    // حماية بسيطة من open redirect: اسمح فقط بمسارات داخلية تبدأ بـ "/" ولا تحتوي بروتوكول
    const isSafe =
      url.startsWith('/') &&
      !url.startsWith('//') &&
      !/^https?:\/\//i.test(url);

    if (!isSafe) return false;

    this.router.navigateByUrl(url);
    return true;
  }

  private redirectByRoles(roles: { roleName: string }[]) {
    const roleNames = roles.map((r) => r.roleName);
    if (roleNames.includes('Admin')) {
      this.router.navigate(['/admin/dashboard']);
    } else if (roleNames.includes('Owner')) {
      this.router.navigate(['/company/home']);
    } else if (roleNames.includes('User')) {
      this.router.navigate(['/user/home']);
    } else {
      this.router.navigate(['']);
    }
  }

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
