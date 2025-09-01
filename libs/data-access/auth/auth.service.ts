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

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.apiUrl}/login`, credentials)
      .pipe(
        tap((res) => {
          // حفظ التوكن في localStorage و BehaviorSubject
          this.setToken(res.data.token);

          // حفظ الصلاحيات في BehaviorSubject
          this.setRoles(res.data.roles);
        })
      );
  }

  logout(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('roles');
    this.tokenSubject.next(null);
    this.rolesSubject.next([]);
  }

  // توكن
  setToken(token: string) {
    localStorage.setItem('authToken', token);
    this.tokenSubject.next(token);
  }

  getToken(): string | null {
    return localStorage.getItem('authToken');
  }

  // صلاحيات
  setRoles(roles: Role[]) {
    localStorage.setItem('roles', JSON.stringify(roles));
    this.rolesSubject.next(roles);
  }

  getRoles(): Role[] {
    return this.rolesSubject.getValue();
  }

  private getRolesFromStorage(): Role[] {
    const stored = localStorage.getItem('roles');
    return stored ? JSON.parse(stored) : [];
  }
}
