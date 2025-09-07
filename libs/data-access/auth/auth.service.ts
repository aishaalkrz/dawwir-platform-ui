import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, tap } from 'rxjs';
import { LoginRequest, LoginResponse, Role } from './auth.models';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private readonly apiUrl = 'https://localhost:7160/api/Auth';

  // BehaviorSubjects لتخزين التوكن والصلاحيات
  private tokenSubject = new BehaviorSubject<string | null>(this.getToken());
  private rolesSubject = new BehaviorSubject<Role[]>(this.getRolesFromStorage());

  // Observables يمكن لأي مكون الاشتراك بها
  token$ = this.tokenSubject.asObservable();
  roles$ = this.rolesSubject.asObservable();

  // تعديل login لقبول خيار rememberMe
  login(credentials: LoginRequest, rememberMe: boolean): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap(res => {
        const storage = rememberMe ? localStorage : sessionStorage;

        // حفظ التوكن والصلاحيات في التخزين المناسب
        storage.setItem('authToken', res.data.token);
        storage.setItem('roles', JSON.stringify(res.data.roles));

        // تحديث BehaviorSubjects
        this.tokenSubject.next(res.data.token);
        this.rolesSubject.next(res.data.roles);
      })
    );
  }

  logout(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('roles');
    sessionStorage.removeItem('authToken');
    sessionStorage.removeItem('roles');
    this.tokenSubject.next(null);
    this.rolesSubject.next([]);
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
}
