// job-api.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { Observable, map } from 'rxjs';
import { CreateJobRequestDto } from '../pages/company-home/company-dashboard/add-job/add-job.model';


@Injectable({ providedIn: 'root' })
export class JobApiService {
  private http = inject(HttpClient);
  private base = `${environment.apiBase}/jobs`;

  createJob(companyId: number, payload: CreateJobRequestDto): Observable<number> {
    // POST /api/jobs/{companyId}
    return this.http.post<{ data: { jobId: number } }>(`${this.base}/${companyId}`, payload).pipe(
      map(r => r?.data?.jobId ?? 0)
    );
  }
}
