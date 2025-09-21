// job-category-api.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { Observable, map } from 'rxjs';
import { EnsureNamesRequest, NamedId } from '../pages/company-home/company-dashboard/add-job/add-job.model';


@Injectable({ providedIn: 'root' })
export class JobCategoryApiService {
  private http = inject(HttpClient);
  private base = `${environment.apiBase}/job-categories`;

  getAll(): Observable<NamedId[]> {
    return this.http.get<{ data: { categoryId: number; categoryName: string }[] }>(this.base).pipe(
      map(r => (r?.data ?? []).map(c => ({ id: c.categoryId, name: c.categoryName })))
    );
  }

  search(q: string, take = 20): Observable<NamedId[]> {
    const url = `${this.base}/search?q=${encodeURIComponent(q)}&take=${take}`;
    return this.http.get<{ data: { categoryId: number; categoryName: string }[] }>(url).pipe(
      map(r => (r?.data ?? []).map(c => ({ id: c.categoryId, name: c.categoryName })))
    );
  }

  ensure(names: string[]): Observable<NamedId[]> {
    const url = `${this.base}/ensure`;
    const body: EnsureNamesRequest = { names };
    return this.http.post<{ data: { categoryId: number; categoryName: string }[] }>(url, body).pipe(
      map(r => (r?.data ?? []).map(c => ({ id: c.categoryId, name: c.categoryName })))
    );
  }
}
