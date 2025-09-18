import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// نتقيّد بالحقول الموجودة فقط
export interface JobSummaryDto {
  jobId: number;
  title: string;
  companyName: string;
  locationCity?: string;
  jobType: string;
  experienceLevel: string;
  jobStatus: string;
  postedAt: string;      // ISO string كافي للـ date pipe
  salaryMin?: number;
  salaryMax?: number;
  isRemote: boolean;
}

@Injectable({ providedIn: 'root' })
export class JobsService {
  private http = inject(HttpClient);
  private apiBase = environment.apiBase;

  getLatest(count = 8): Observable<JobSummaryDto[]> {
    return this.http
      .get<ApiResponse<JobSummaryDto[]>>(`${this.apiBase}/jobs/latest?count=${count}`)
      .pipe(map(res => res.data ?? []));
  }

}
