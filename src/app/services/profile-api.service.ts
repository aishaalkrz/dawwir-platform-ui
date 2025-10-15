/* eslint-disable @typescript-eslint/no-explicit-any */
// src/app/services/profile-api.service.ts
import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { map, catchError, throwError, Observable, tap } from 'rxjs';
import { environment, fileUrl } from 'src/environments/environment';
import { ApiResponse } from '../models/shared.model';
import { AddUserSkillDto, ProfileCompletenessDto, UserSkillDto } from '../models/user.model';
import { AuthService } from 'libs/data-access/auth/auth.service';

// مرنة: تقبل ApiResponse<T> أو T مباشرة
export function pickPayload<T>(res: ApiResponse<T> | T | undefined | null): T | undefined {
  if (res == null) return undefined;
  const r = res as any;
  if (Object.prototype.hasOwnProperty.call(r, 'data')) return r.data as T;
  if (Object.prototype.hasOwnProperty.call(r, 'Data')) return r.Data as T;
  if (Object.prototype.hasOwnProperty.call(r, 'returnValue')) return r.returnValue as T;
  if (Object.prototype.hasOwnProperty.call(r, 'ReturnValue')) return r.ReturnValue as T;
  return res as T;
}

export interface UserProfileDto {
  userId: number;
  fullName: string;
  email: string;
  gender?: string | null;
  dateOfBirth?: string | null;
  bio?: string | null;
  linkedInUrl?: string | null;
  gitHubUrl?: string | null;
  profilePhoto?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
  addressCountry?: string | null;
  employmentStatus: string;
  educationLevel?: string | null;
  educationField?: string | null;
  resumePath?: string | null;
  resumeUploadedAt?: string | null;
  salaryMin?: number | null;
  skills: UserSkillDto[];
  languages: string[];
}

export interface UpdateUserProfileDto {
  gender?: string | null;
  dateOfBirth?: string | Date | null; // يسمح بـ Date أو string
  bio?: string | null;
  linkedInUrl?: string | null;
  gitHubUrl?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
  addressCountry?: string | null;
  employmentStatus?: string | null;
  educationLevel?: string | null;
  educationField?: string | null;
  salaryMin?: number | null;
}

@Injectable({ providedIn: 'root' })
export class ProfileApiService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private base = `${environment.apiBase}/profiles`;

  // ===== Helpers =====
  private uid(): number {
    return this.auth.getUserId?.() ?? 0;
  }
  private is404(e: unknown) {
    return e instanceof HttpErrorResponse && e.status === 404;
  }
  private toYMD(d: Date): string {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  private normalizeUpdateDto(dto: UpdateUserProfileDto): UpdateUserProfileDto {
    const clone: any = { ...dto };
    if (clone.dateOfBirth instanceof Date) {
      clone.dateOfBirth = this.toYMD(clone.dateOfBirth);
    }
    return clone;
  }
getCompleteness(): Observable<ProfileCompletenessDto> {
  console.log('[API] getCompleteness() → starting request...');
  return this.http.get<ProfileCompletenessDto>(`${this.base}/completeness`).pipe(
    tap({
      next: (res) => console.log('[API] ✅ response:', res),
      error: (err) => console.error('[API] ❌ error:', err),
      complete: () => console.log('[API] ✅ completed')
    })
  );
}

  // ========== Get by explicit id ==========
  getProfile(userId: number): Observable<UserProfileDto> {
    return this.http.get<ApiResponse<UserProfileDto>>(`${this.base}/${userId}`).pipe(
      map(res => pickPayload(res) as UserProfileDto),
      map(p => {
        if (p) {
          p.profilePhoto = fileUrl(p.profilePhoto);
          p.resumePath = fileUrl(p.resumePath);
        }
        return p;
      })
    );
  }

  // ========== Get /me with fallback ==========
  getMyProfile(): Observable<UserProfileDto> {
    return this.http.get<ApiResponse<UserProfileDto>>(`${this.base}/me`).pipe(
      map(res => pickPayload(res) as UserProfileDto),
      catchError(err => {
        if (!this.is404(err)) return throwError(() => err);
        const id = this.uid();
        return this.http.get<ApiResponse<UserProfileDto>>(`${this.base}/${id}`).pipe(
          map(res => pickPayload(res) as UserProfileDto)
        );
      }),
      map(p => {
        if (p) {
          p.profilePhoto = fileUrl(p.profilePhoto);
          p.resumePath = fileUrl(p.resumePath);
        }
        return p;
      })
    );
  }

  // ========== Update /me with fallback ==========
  updateMyProfile(dto: UpdateUserProfileDto): Observable<void> {
    const payload = this.normalizeUpdateDto(dto);
    return this.http.put<ApiResponse<string>>(`${this.base}/me`, payload).pipe(
      map(() => void 0),
      catchError(err => {
        if (!this.is404(err)) return throwError(() => err);
        const id = this.uid();
        return this.http.put<ApiResponse<string>>(`${this.base}/${id}`, payload).pipe(map(() => void 0));
      })
    );
  }

  // ========== Uploads ==========
  // تُعيد المسار النسبي مثل: /uploads/profiles/xxx.png
  uploadPhoto(userId: number, file: File): Observable<string> {
    const fd = new FormData();
    fd.append('file', file);
    return this.http
      .post<ApiResponse<{ url: string }>>(`${this.base}/${userId}/photo-upload`, fd)
      .pipe(map(res => (pickPayload(res) as any).url as string));
  }

  uploadResume(userId: number, file: File): Observable<string> {
    const fd = new FormData();
    fd.append('file', file);
    return this.http
      .post<ApiResponse<{ url: string }>>(`${this.base}/${userId}/resume-upload`, fd)
      .pipe(map(res => (pickPayload(res) as any).url as string));
  }

  // ========== Skills ==========
  getMySkills(): Observable<UserSkillDto[]> {
    return this.http.get<ApiResponse<UserSkillDto[]>>(`${this.base}/me/skills`).pipe(
      map(res => pickPayload(res) ?? []),
      catchError(err => {
        if (!this.is404(err)) return throwError(() => err);
        const id = this.uid();
        return this.http
          .get<ApiResponse<UserSkillDto[]>>(`${this.base}/${id}/skills`)
          .pipe(map(res => pickPayload(res) ?? []));
      })
    );
  }

  addMySkill(dto: AddUserSkillDto): Observable<void> {
    return this.http.post<ApiResponse<string>>(`${this.base}/me/skills`, dto).pipe(
      map(() => void 0),
      catchError(err => {
        if (!this.is404(err)) return throwError(() => err);
        const id = this.uid();
        return this.http
          .post<ApiResponse<string>>(`${this.base}/${id}/skills`, dto)
          .pipe(map(() => void 0));
      })
    );
  }

  removeMySkill(skillId: number): Observable<void> {
    return this.http.delete<ApiResponse<string>>(`${this.base}/me/skills/${skillId}`).pipe(
      map(() => void 0),
      catchError(err => {
        if (!this.is404(err)) return throwError(() => err);
        const id = this.uid();
        return this.http
          .delete<ApiResponse<string>>(`${this.base}/${id}/skills/${skillId}`)
          .pipe(map(() => void 0));
      })
    );
  }

  // ========== Languages ==========
  getMyLanguages(): Observable<string[]> {
    return this.http.get<ApiResponse<string[]>>(`${this.base}/me/languages`).pipe(
      map(res => pickPayload(res) ?? []),
      catchError(err => {
        if (!this.is404(err)) return throwError(() => err);
        const id = this.uid();
        return this.http
          .get<ApiResponse<string[]>>(`${this.base}/${id}/languages`)
          .pipe(map(res => pickPayload(res) ?? []));
      })
    );
  }

  addMyLanguage(language: string): Observable<void> {
    return this.http.post<ApiResponse<string>>(`${this.base}/me/languages`, { language }).pipe(
      map(() => void 0),
      catchError(err => {
        if (!this.is404(err)) return throwError(() => err);
        const id = this.uid();
        return this.http
          .post<ApiResponse<string>>(`${this.base}/${id}/languages`, { language })
          .pipe(map(() => void 0));
      })
    );
  }

  removeMyLanguage(language: string): Observable<void> {
    return this.http.delete<ApiResponse<string>>(`${this.base}/me/languages/${encodeURIComponent(language)}`).pipe(
      map(() => void 0),
      catchError(err => {
        if (!this.is404(err)) return throwError(() => err);
        const id = this.uid();
        return this.http
          .delete<ApiResponse<string>>(`${this.base}/${id}/languages/${encodeURIComponent(language)}`)
          .pipe(map(() => void 0));
      })
    );
  }
}
