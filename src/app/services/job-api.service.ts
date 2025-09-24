import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { Observable, map } from 'rxjs';
import {
  CreateJobRequestDto,
  JobDetailDto,
  JobQuery,
  JobSummaryDto,
  PagedResult,
  UpdateJobRequestDto,
  UpdateJobStatusDto,
} from '../pages/company-home/company-dashboard/jobs-list/job-list.model';

// نعرّف واجهة مرنة تغطي الاحتمالين: data أو returnValue (وكذلك الحروف الكبيرة)
type ApiResponseLoose<T> = {
  success?: boolean;
  message?: string;
  data?: T;
  returnValue?: T;
  Data?: T;
  ReturnValue?: T;
};

function pickPayload<T>(res: ApiResponseLoose<T> | undefined | null): T | undefined {
  return res?.data ?? res?.Data ?? res?.returnValue ?? res?.ReturnValue;
}

function buildJobsQueryParams(q: JobQuery): HttpParams {
  let params = new HttpParams()
    .set('page', String(q.page ?? 1))
    .set('pageSize', String(q.pageSize ?? 10));

  if (q.search)               params = params.set('search', q.search);
  if (q.status)               params = params.set('status', q.status);
  if (q.type)                 params = params.set('type', q.type);
  if (q.level)                params = params.set('level', q.level);
  if (q.city)                 params = params.set('city', q.city);
  if (q.isRemote !== null && q.isRemote !== undefined)
                              params = params.set('isRemote', String(q.isRemote));
  if (q.sort)                 params = params.set('sort', q.sort);
  if (q.includeOrdersCount !== undefined)
                              params = params.set('includeOrdersCount', String(!!q.includeOrdersCount));
  return params;
}

@Injectable({ providedIn: 'root' })
export class JobApiService {
  private http = inject(HttpClient);
  private base = `${environment.apiBase}/jobs`;

  // إنشاء وظيفة جديدة
  createJob(companyId: number, payload: CreateJobRequestDto): Observable<number> {
    return this.http
      .post<ApiResponseLoose<JobDetailDto>>(`${this.base}/${companyId}`, payload)
      .pipe(map(res => pickPayload(res)?.jobId ?? 0));
  }

  // جلب وظائف شركة (PagedResult)
  getCompanyJobs(companyId: number, q: JobQuery): Observable<PagedResult<JobSummaryDto>> {
    const params = buildJobsQueryParams(q);
    return this.http
      .get<ApiResponseLoose<PagedResult<JobSummaryDto>>>(
        `${environment.apiBase}/companies/${companyId}/jobs`,
        { params }
      )
      .pipe(
        map(res => {
          const rv = pickPayload(res);
          // قيمة افتراضية آمنة حتى لا تكسر الواجهة إن رجعت null
          return rv ?? { items: [], total: 0, page: q.page ?? 1, pageSize: q.pageSize ?? 10 };
        })
      );
  }
// JobApiService.getJobById
getJobById(jobId: number): Observable<JobDetailDto> {
  return this.http
    .get<{ data?: any; returnValue?: any }>(`${this.base}/${jobId}`)
    .pipe(
      map(res => (res as any).returnValue ?? (res as any).data ?? res),
      map((dto: any) => {
        // وحّدي إلى camelCase داخل الفرونت
        const job: any = { ...dto };
        job.jobDeadline = dto?.jobDeadline ?? dto?.JobDeadline ?? null;
        return job as JobDetailDto;
      })
    );
}


  // تحديث وظيفة
  updateJob(jobId: number, payload: UpdateJobRequestDto): Observable<void> {
    return this.http
      .put<ApiResponseLoose<string>>(`${this.base}/${jobId}`, payload)
      .pipe(map(() => void 0));
  }

  // حذف وظيفة
  deleteJob(jobId: number): Observable<void> {
    return this.http
      .delete<ApiResponseLoose<string>>(`${this.base}/${jobId}`)
      .pipe(map(() => void 0));
  }

  // تغيير حالة وظيفة
  updateJobStatus(jobId: number, payload: UpdateJobStatusDto): Observable<void> {
    return this.http
      .patch<ApiResponseLoose<string>>(`${this.base}/${jobId}/status`, payload)
      .pipe(map(() => void 0));
  }

  // أحدث الوظائف
  getLatestJobs(count = 8): Observable<JobSummaryDto[]> {
    return this.http
      .get<ApiResponseLoose<JobSummaryDto[]>>(
        `${this.base}/latest`,
        { params: new HttpParams().set('count', String(count)) }
      )
      .pipe(map(res => pickPayload(res) ?? []));
  }

  // بحث وظائف عام
  searchJobs(q: string): Observable<JobSummaryDto[]> {
    return this.http
      .get<ApiResponseLoose<JobSummaryDto[]>>(
        `${this.base}/search`,
        { params: new HttpParams().set('search', q) }
      )
      .pipe(map(res => pickPayload(res) ?? []));
  }
}
