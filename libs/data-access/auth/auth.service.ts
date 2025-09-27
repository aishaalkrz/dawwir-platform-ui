import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, tap, map } from 'rxjs';
import { ForgotPasswordRequest, ForgotPasswordResponse, LoginRequest, LoginResponse, RegisterCompanyRequest, RegisterUserRequest, Role } from './auth.models';
import { environment } from '../../../src/environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  // تأكد أنه نفس المسار الصغير الموجود في Swagger
  private apiBase = environment.apiBase;
  private readonly authBase = `${this.apiBase}/auth`;

  // إدارة الجلسة كما هي لديك
  private tokenSubject = new BehaviorSubject<string | null>(this.getToken());
  private rolesSubject = new BehaviorSubject<Role[]>(this.getRolesFromStorage());

  token$ = this.tokenSubject.asObservable();
  roles$ = this.rolesSubject.asObservable();

  // --- Login كما هو لديك
  login(credentials: LoginRequest, rememberMe: boolean): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.authBase}/login`, credentials).pipe(
      tap(res => {
        const storage = rememberMe ? localStorage : sessionStorage;
        storage.setItem('authToken', res.data.token);
        storage.setItem('roles', JSON.stringify(res.data.roles));
        this.tokenSubject.next(res.data.token);
        this.rolesSubject.next(res.data.roles);
      })
    );
  }
  registerUser(payload: RegisterUserRequest): Observable<string> {
    return this.http
      .post<{ message?: string }>(`${this.authBase}/register-user`, payload)
      .pipe(map((r) => r?.message ?? 'تم إنشاء الحساب بنجاح.'));
  }
  
  logout(): void {
    localStorage.removeItem('authToken'); localStorage.removeItem('roles');
    sessionStorage.removeItem('authToken'); sessionStorage.removeItem('roles');
    this.tokenSubject.next(null); this.rolesSubject.next([]);
  }

  getToken(): string | null {
    return localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  setRoles(roles: Role[], rememberMe: boolean) {
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem('roles', JSON.stringify(roles));
    this.rolesSubject.next(roles);
  }

  getRoles(): Role[] {
    const roles = localStorage.getItem('roles') || sessionStorage.getItem('roles');
    return roles ? JSON.parse(roles) : [];
  }

  private getRolesFromStorage(): Role[] {
    const stored = localStorage.getItem('roles') || sessionStorage.getItem('roles');
    return stored ? JSON.parse(stored) : [];
  }

  
  forgotPassword(rawEmail: string): Observable<string> {
    const email = (rawEmail || '').trim().toLowerCase();
    const body: ForgotPasswordRequest = { email };
    const url = `${this.authBase}/forgot-password`;

    return this.http.post<ForgotPasswordResponse>(url, body).pipe(
      map(() => '.تم إرسال رابط إعادة التعيين إلى بريدك الإلكتروني')
    );
  }

  setPrimaryCompanyId(id: number) {
  localStorage.setItem('company_id', String(id));
}
getPrimaryCompanyId(): number | null {
  const n = Number(localStorage.getItem('company_id') ?? 0);
  return n > 0 ? n : null;
}

  resetPassword(token: string, newPassword: string) {
  const url = `${this.authBase}/reset-password`;
  return this.http.post<{ message?: string; code?: string }>(url, { token, newPassword })
    .pipe(
      map(() => '.تم تعيين كلمة المرور بنجاح')
    );
}

getUserId(): number | null {
  const token = this.getToken();
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const raw =
      payload['nameid'] ??
      payload['sub'] ??
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'];
    const id = Number(raw);
    return Number.isFinite(id) ? id : null;
  } catch {
    return null;
  }
}


registerCompany(payload: RegisterCompanyRequest): Observable<string> {
  const url = `${this.authBase}/register-company`; // => /api/auth/register-company
  return this.http.post<string>(url, payload, { responseType: 'text' as 'json' });
}

}
