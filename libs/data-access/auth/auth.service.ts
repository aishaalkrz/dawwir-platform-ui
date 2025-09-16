import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, tap, map } from 'rxjs';
import { ForgotPasswordRequest, ForgotPasswordResponse, LoginRequest, LoginResponse, RegisterUserRequest, Role } from './auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  // تأكد أنه نفس المسار الصغير الموجود في Swagger
  private readonly apiUrl = 'https://localhost:7160/api/auth';

  // إدارة الجلسة كما هي لديك
  private tokenSubject = new BehaviorSubject<string | null>(this.getToken());
  private rolesSubject = new BehaviorSubject<Role[]>(this.getRolesFromStorage());

  token$ = this.tokenSubject.asObservable();
  roles$ = this.rolesSubject.asObservable();

  // --- Login كما هو لديك
  login(credentials: LoginRequest, rememberMe: boolean): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, credentials).pipe(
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
      .post<{ message?: string }>(`${this.apiUrl}/register-user`, payload)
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
    const url = `${this.apiUrl}/forgot-password`;

    return this.http.post<ForgotPasswordResponse>(url, body).pipe(
      map(() => '.تم إرسال رابط إعادة التعيين إلى بريدك الإلكتروني')
    );
  }

  resetPassword(token: string, newPassword: string) {
  const url = `${this.apiUrl}/reset-password`;
  return this.http.post<{ message?: string; code?: string }>(url, { token, newPassword })
    .pipe(
      map(() => '.تم تعيين كلمة المرور بنجاح')
    );
}
}
