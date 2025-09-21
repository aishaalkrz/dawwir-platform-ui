// skill-api.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from 'src/environments/environment';
import { EnsureNamesRequest, NamedId } from '../pages/company-home/company-dashboard/add-job/add-job.model';


@Injectable({ providedIn: 'root' })
export class SkillApiService {
  private http = inject(HttpClient);
  private base = `${environment.apiBase}/skills`;

  search(q: string, take = 20): Observable<NamedId[]> {
    const url = `${this.base}/search?q=${encodeURIComponent(q)}&take=${take}`;
    return this.http.get<{ data: { skillId: number; skillName: string }[] }>(url).pipe(
      map(res => (res?.data ?? []).map(s => ({ id: s.skillId, name: s.skillName })))
    );
  }

  // يضمن وجود المهارات (ينشئ غير الموجود) ويعيد IDs
  ensure(names: string[]): Observable<NamedId[]> {
    const url = `${this.base}/ensure`;
    const body: EnsureNamesRequest = { names };
    return this.http.post<{ data: { skillId: number; skillName: string }[] }>(url, body).pipe(
      map(res => (res?.data ?? []).map(s => ({ id: s.skillId, name: s.skillName })))
    );
  }
}
