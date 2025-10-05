import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { Observable, map } from 'rxjs';
import {
  CreateJobRequestDto,
  JobDetailDto,
  JobQuery,
  JobSummaryDto,
  UpdateJobFullDto,
  UpdateJobStatusDto,
} from '../pages/company-home/company-dashboard/jobs-list/job-list.model';
import { PagedResult } from '../pages/user-home/user.model';
import { ApiResponse } from '../pages/company-home/company.models';


export function pickPayload<T>(
  res: ApiResponse<T> | T | undefined | null
): T | undefined {
  if (res == null) return undefined;

  const r = res as any;

  // لو المفتاح موجود حتى لو قيمته null نرجّعه كما هو
  if (Object.prototype.hasOwnProperty.call(r, 'data')) return r.data as T;
  if (Object.prototype.hasOwnProperty.call(r, 'Data')) return r.Data as T;
  if (Object.prototype.hasOwnProperty.call(r, 'returnValue')) return r.returnValue as T;
  if (Object.prototype.hasOwnProperty.call(r, 'ReturnValue')) return r.ReturnValue as T;

  // otherwise: اعتبر الاستجابة نفسها هي الحمولة
  return res as T;
}


function buildJobsQueryParams(q: JobQuery): HttpParams {
  let params = new HttpParams()
    .set('page', String(q.page ?? 1))
    .set('pageSize', String(q.pageSize ?? 10));

  if (q.search) params = params.set('search', q.search);
  if (q.status) params = params.set('status', q.status);
  if (q.type) params = params.set('type', q.type);
  if (q.level) params = params.set('level', q.level);
  if (q.city) params = params.set('city', q.city);
  if (q.isRemote !== null && q.isRemote !== undefined)
    params = params.set('isRemote', String(q.isRemote));
  if (q.sort) params = params.set('sort', q.sort);
  if (q.includeOrdersCount !== undefined)
    params = params.set('includeOrdersCount', String(!!q.includeOrdersCount));
  return params;
}

@Injectable({ providedIn: 'root' })
export class JobApiService {
  private http = inject(HttpClient);
  private base = `${environment.apiBase}/jobs`;

  // إنشاء وظيفة جديدة
  createJob(
    companyId: number,
    payload: CreateJobRequestDto
  ): Observable<number> {
    return this.http
      .post<ApiResponse<JobDetailDto>>(
        `${this.base}/${companyId}`,
        payload
      )
      .pipe(map((res) => pickPayload(res)?.jobId ?? 0));
  }

  // جلب وظائف شركة (PagedResult)
  getCompanyJobs(
    companyId: number,
    q: JobQuery
  ): Observable<PagedResult<JobSummaryDto>> {
    const params = buildJobsQueryParams(q);
    return this.http
      .get<ApiResponse<PagedResult<JobSummaryDto>>>(
        `${environment.apiBase}/companies/${companyId}/jobs`,
        { params }
      )
      .pipe(
        map((res) => {
          const rv = pickPayload(res);
          return (
            rv ?? {
              items: [],
              totalCount: 0,
              pageIndex: q.page ?? 1,
              pageSize: q.pageSize ?? 10,
            }
          );
        })
      );
  }
  // JobApiService.getJobById
  getJobById(jobId: number): Observable<JobDetailDto> {
    return this.http
      .get<{ data?: any; returnValue?: any }>(`${this.base}/${jobId}`)
      .pipe(
        map((res) => (res as any).returnValue ?? (res as any).data ?? res),
        map((dto: any) => {
          // وحّدي إلى camelCase داخل الفرونت
          const job: any = { ...dto };
          job.jobDeadline = dto?.jobDeadline ?? dto?.JobDeadline ?? null;
          return job as JobDetailDto;
        })
      );
  }

  updateJob(jobId: number, payload: UpdateJobFullDto): Observable<void> {
    return this.http
      .put<ApiResponse<string>>(`${this.base}/${jobId}`, payload)
      .pipe(map(() => void 0));
  }

  // حذف وظيفة
  deleteJob(jobId: number): Observable<void> {
    return this.http
      .delete<ApiResponse<string>>(`${this.base}/${jobId}`)
      .pipe(map(() => void 0));
  }

  // تغيير حالة وظيفة
  updateJobStatus(
    jobId: number,
    payload: UpdateJobStatusDto
  ): Observable<void> {
    return this.http
      .patch<ApiResponse<string>>(`${this.base}/${jobId}/status`, payload)
      .pipe(map(() => void 0));
  }

  // أحدث الوظائف
  getLatestJobs(count = 8): Observable<JobSummaryDto[]> {
    return this.http
      .get<ApiResponse<JobSummaryDto[]>>(`${this.base}/latest`, {
        params: new HttpParams().set('count', String(count)),
      })
      .pipe(map((res) => pickPayload(res) ?? []));
  }

searchJobs(q: string | JobQuery): Observable<JobSummaryDto[]> {
  let params = new HttpParams();

  if (typeof q === 'string') {
    const s = q?.trim();
    if (s) params = params.set('keyword', s); // Backend: JobSearchDto.Keyword
  } else if (q) {
    if (q.search)  params = params.set('keyword', q.search);      // maps to DTO.Keyword
    if (q.type)    params = params.set('jobType', q.type);        // maps to DTO.JobType
    if (q.city)    params = params.set('city', q.city);           // maps to DTO.City
    if (q.isRemote !== null && q.isRemote !== undefined)
                   params = params.set('isRemote', String(q.isRemote)); // maps to DTO.IsRemote
    // اختياري: قد يتجاهله السيرفر الآن — نتركه للفرونت للترتيب المحلي
    if (q.sort)    params = params.set('sort', q.sort);
    // لو أضفت لاحقًا MinSalary في الـ DTO، مرّرها بهذه الطريقة:
    // if ((q as any).minSalary != null) params = params.set('minSalary', String((q as any).minSalary));
  }

  return this.http
    .get<ApiResponse<JobSummaryDto[]>>(`${this.base}/search`, { params })
    .pipe(map((res) => pickPayload(res) ?? []));
}


  // IDs فقط من الباك (أدقّ وأخفّ)
  getSavedIds(): Observable<number[]> {
    return this.http
      .get<ApiResponse<number[]>>(`${environment.apiBase}/users/me/saved-ids`)
      .pipe(map((res) => pickPayload(res) ?? []));
  }

  saveJob(jobId: number) {
    return this.http.post(`${this.base}/${jobId}/save`, {}).pipe(map(() => void 0));
  }

  unsaveJob(jobId: number) {
    return this.http.delete(`${this.base}/${jobId}/save`).pipe(map(() => void 0));
  }

  getSavedJobs() {
    return this.http
      .get<ApiResponse<JobSummaryDto[]>>(`${environment.apiBase}/users/me/saved-jobs`)
      .pipe(map((res) => pickPayload(res) ?? []));
  }

}
