import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, tap, map } from 'rxjs';
import { DeactivateAccountRequest, DeleteAccountRequest, ForgotPasswordRequest, ForgotPasswordResponse, LoginRequest, LoginResponse, RegisterCompanyRequest, RegisterUserRequest, Role } from './auth.models';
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

// auth.service.ts
login(credentials: LoginRequest, rememberMe: boolean): Observable<LoginResponse> {
  return this.http.post<LoginResponse>(`${this.authBase}/login`, credentials).pipe(
    map(res => {
      // تحقق صارم من النجاح
      const ok = !!res && res.success === true && !!res.data && !!res.data.token;
      if (!ok) {
        // ارمي خطأ ليدخل فرع error في الـ component
        throw new Error('INVALID_CREDENTIALS');
      }

      const token = res.data.token;
      const roles = res.data.roles ?? [];

      // اختر التخزين وفق rememberMe، ونظّف الآخر
      const keep = rememberMe ? localStorage : sessionStorage;
      const drop = rememberMe ? sessionStorage : localStorage;

      keep.setItem('authToken', token);
      keep.setItem('roles', JSON.stringify(roles));

      drop.removeItem('authToken');
      drop.removeItem('roles');

      this.tokenSubject.next(token);
      this.rolesSubject.next(roles);

      return res; // مرّر الـ response ليستخدمه الـ component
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
  const raw = localStorage.getItem('authToken') ?? sessionStorage.getItem('authToken');
  if (!raw || raw === 'undefined' || raw === 'null' || raw.trim() === '') return null;
  return raw;
}

isAuthenticated(): boolean {
  const token = this.getToken();
  if (!token || token === 'undefined' || token === 'null') {
    this.logout();
    return false;
  }
  try {
    const payload = JSON.parse(atob(token.split('.')[1] || ''));
    const exp = Number(payload?.exp);
    if (Number.isFinite(exp) && Date.now() / 1000 >= exp) {
      this.logout();
      return false;
    }
    return true;
  } catch {
    this.logout();
    return false;
  }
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


// 🔻 تعطيل الحساب (POST /api/auth/deactivate-account)
deactivateAccount(reason?: string | null) {
  const url = `${this.authBase}/deactivate-account`;
  const body: DeactivateAccountRequest = { reason: (reason ?? '').trim() || null };
  return this.http.post<{ success?: boolean; message?: string }>(url, body).pipe(
    tap(() => {
      // عادةً من المنطقي تسجيل الخروج بعد التعطيل
      this.logout();
    })
  );
}

// 🔻 إعادة تفعيل الحساب (POST /api/auth/reactivate-account)
reactivateAccount() {
  const url = `${this.authBase}/reactivate-account`;
  return this.http.post<{ success?: boolean; message?: string }>(url, {}).pipe(
    tap(() => {
      // لا نملك توكن هنا (المفترض أنه غير مسموح بالوصول أثناء التعطيل)
// إذا كان لديك end-point منفصل يسمح بإعادة التفعيل بدون توكن، عدّل التدفق حسب تصميمك.
    })
  );
}

// 🔻 حذف الحساب (DELETE /api/auth/delete-account) مع Body
deleteAccount(reason?: string | null) {
  const url = `${this.authBase}/delete-account`;
  const body: DeleteAccountRequest = { reason: (reason ?? '').trim() || null };

  // ملاحظة مهمة: Angular يسمح بإرسال body مع DELETE عبر خيار { body }
  return this.http.delete<{ success?: boolean; message?: string }>(url, { body }).pipe(
    tap(() => {
      // بعد الحذف ننظّف الجلسة محلياً
      this.logout();
    })
  );
}



getMyCompanyIds(): number[] {
  const roles = this.getRoles() ?? [];
  return roles
    .filter(r => (r.roleScope || '').toLowerCase() === 'company' && r.companyId)
    .map(r => Number(r.companyId));
}

 getManageableCompanyIds(): number[] {
    const roles = this.getRoles() || [];
    return roles
      .filter(r =>
        (r.roleScope || '').toLowerCase() === 'company' &&
        /(owner|admin|recruiter|manager)/i.test(r.roleName || '') &&
        !!r.companyId
      )
      .map(r => Number(r.companyId));
  }

  hasManageableCompany(): boolean {
    return this.getManageableCompanyIds().length > 0;
  }

  /** وضع الواجهة: personal / company (يُستخدم للهيدر والسويتشر) */
  setActingMode(mode: 'personal' | 'company') {
    localStorage.setItem('ctx_mode', mode);
  }
  getActingMode(): 'personal' | 'company' {
    return localStorage.getItem('ctx_mode') === 'company' ? 'company' : 'personal';
  }

/** يحاول استخراج CompanyIds من الأدوار المخزّنة */
getCompanyMemberIdsFromRoles(): number[] {
  const roles = this.getRoles() ?? [];
  return roles
    .filter(r => (r.roleScope || '').toLowerCase() === 'company' && r.companyId != null)
    .map(r => Number(r.companyId))
    .filter(n => Number.isFinite(n));
}

/** يحاول استخراج CompanyIds من الـ JWT Claim: company_member_ids (CSV) */
getCompanyMemberIdsFromJwt(): number[] {
  const token = this.getToken();
  if (!token) return [];
  try {
    const payload = JSON.parse(atob(token.split('.')[1] || ''));
    const csv: string = (payload?.company_member_ids ?? payload?.companyIds ?? '').toString();
    if (!csv) return [];
    return csv
      .split(',')
      .map(s => Number((s || '').trim()))
      .filter(n => Number.isFinite(n) && n > 0);
  } catch {
    return [];
  }
}

/** المصدر الموحّد: يرجّع IDs من الأدوار، وإن كانت فارغة يحاول من الـ JWT */
getCompanyMemberIds(): number[] {
  const fromRoles = this.getCompanyMemberIdsFromRoles();
  if (fromRoles.length > 0) return fromRoles;
  return this.getCompanyMemberIdsFromJwt();
}

/** مساعد سريع */
isMemberOfCompany(companyId: number | null | undefined): boolean {
  if (!companyId) return false;
  const ids = this.getCompanyMemberIds();
  return ids.includes(Number(companyId));
}

/** ترجع true إذا المستخدم يملك دور system:Admin */
isSystemAdmin(): boolean {
  // من الـ roles المخزنة
  const roles = this.getRoles() ?? [];
  const byList = roles.some(r =>
    (r.roleScope || '').toLowerCase() === 'system' &&
    (r.roleName  || '').toLowerCase() === 'admin'
  );

  // من الـ JWT (claim: role = system:Admin)
  const token = this.getToken();
  let byToken = false;
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1] || ''));
      const roleClaim = (payload?.['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ?? payload?.role ?? '').toString().toLowerCase();
      byToken = roleClaim === 'system:admin';
    } catch { /* ignore */ }
  }

  return byList || byToken;
}

/** أداة عامة */
hasRole(roleNameLower: string): boolean {
  const roles = this.getRoles() ?? [];
  return roles.some(r => (r.roleName || '').toLowerCase() === roleNameLower);
}


}
