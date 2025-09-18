import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { environment } from '../../../src/environments/environment';
import { ApiResponse, JobSummaryDto } from 'libs/models/latest-jobs.model';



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
