import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { JobSearchDto } from 'libs/models/search-jobs.model';
import { ApiResponse } from '../pages/company-home/company.models';
import { JobSummaryDto } from '../pages/company-home/company-dashboard/jobs-list/job-list.model';



@Injectable({ providedIn: 'root' })
export class JobsService {
  private http = inject(HttpClient);
  private apiBase = environment.apiBase;

  getLatest(count = 8): Observable<JobSummaryDto[]> {
    return this.http
      .get<ApiResponse<JobSummaryDto[]>>(`${this.apiBase}/jobs/latest?count=${count}`)
      .pipe(map(res => res.data ?? []));
  }

  searchJobs(criteria: JobSearchDto): Observable<JobSummaryDto[]> {
    let params = new HttpParams();
    if (criteria.keyword)   params = params.set('keyword', criteria.keyword);
    if (criteria.city)      params = params.set('city', criteria.city);
    if (criteria.jobType)   params = params.set('jobType', criteria.jobType);
    if (criteria.minSalary != null) params = params.set('minSalary', String(criteria.minSalary));
    if (criteria.isRemote != null)  params = params.set('isRemote', String(criteria.isRemote));

    return this.http
      .get<ApiResponse<JobSummaryDto[]>>(`${this.apiBase}/jobs/search`, {
        params,
        // withCredentials: true, // فعّلها إذا الـ API يحتاج كوكيز
      })
      .pipe(map(res => res.data ?? []));
  }

}
