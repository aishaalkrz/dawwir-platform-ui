/* eslint-disable @angular-eslint/prefer-inject */
import { Component } from '@angular/core';
import { Router } from '@angular/router';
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
export class LoginFormComponent {
  loginForm: FormGroup;
  errorMessage: string | null = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
    });
  }

  submit() {

    this.loginForm.markAllAsTouched();

    if (!this.loginForm.dirty) {
      this.loginForm.markAllAsTouched(); // يضمن ظهور الأخطاء أسفل كل حقل
    }

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    const request: LoginRequest = this.loginForm.value;
    console.log('Sending login request', request);

    this.authService.login(request).subscribe({
      next: (res) => {
        console.log('Login successful', res);
        // حفظ التوكن والصلاحيات
        this.authService.setToken(res.data!.token);
        this.authService.setRoles(res.data!.roles);

        // توجيه حسب الصلاحيات
        this.redirectByRoles(res.data!.roles);
      },
      error: (err) => {
        this.errorMessage = 'البريد الإلكتروني أو كلمة المرور غير صحيحة';
        this.loginForm.get('password')?.reset(); // اختياري لمسح كلمة المرور
      },
    });
  }

  // دالة التوجيه
  private redirectByRoles(roles: { roleName: string }[]) {
    const roleNames = roles.map((r) => r.roleName);

    if (roleNames.includes('Admin')) {
      this.router.navigate(['/admin/dashboard']);
    } else if (roleNames.includes('Owner')) {
      this.router.navigate(['/company/dashboard']);
    } else if (roleNames.includes('User')) {
      this.router.navigate(['/user/dashboard']);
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
}
