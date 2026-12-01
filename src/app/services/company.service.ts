/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @angular-eslint/prefer-inject */
import { DOCUMENT, Inject, Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../environments/environment'
import { CompanyTeamMemberDto, AddCompanyUserDto, CompanyDetailDto, UpdateCompanyDto, CompanyReviewDto, CreateReviewDto, UpdateReviewDto, CompanyRatingStatsDto, CompanyJobDto, CompanyListResponse, CompanySearchParams } from '../models/company.models';
import { Router } from '@angular/router';
import { AuthService } from '../../../libs/data-access/auth/auth.service';
import { UserProfileDto } from '../models/user.model';
import { ApiResponse, PagedResult } from '../models/shared.model';

@Injectable({ providedIn: 'root' })
export class CompanyService {
  private http = inject(HttpClient);
  private base = environment.apiBase;

  constructor(private router: Router, @Inject(DOCUMENT) private document: Document,
            private auth: AuthService) {}

  /** GET /api/companie/{companyId}/team/paged?pageIndex=&pageSize=&search=&sortBy=&sortDir= */
  getCompanyTeamPaged(
    companyId: number,
    pageIndex = 1,
    pageSize = 10,
    search = '',
    sortBy = 'JoinedAt',
    sortDir: 'asc' | 'desc' = 'desc'
  ): Observable<PagedResult<CompanyTeamMemberDto>> {
    let params = new HttpParams()
      .set('pageIndex', pageIndex)
      .set('pageSize', pageSize)
      .set('sortBy', sortBy)
      .set('sortDir', sortDir);
    if (search?.trim()) params = params.set('search', search.trim());

    return this.http
      .get<ApiResponse<PagedResult<CompanyTeamMemberDto>>>(`${this.base}/companie/${companyId}/team/paged`, { params })
      .pipe(map(res => (res.data ?? res.Data) as PagedResult<CompanyTeamMemberDto>));
  }

  /** GET /api/companie/{companyId}/team/count */
  getCompanyTeamCount(companyId: number): Observable<number> {
    return this.http
      .get<ApiResponse<number>>(`${this.base}/companie/${companyId}/team/count`)
      .pipe(map(res => (res.data ?? res.Data ?? 0) as number));
  }

addCompanyMember(companyId: number, payload: AddCompanyUserDto): Observable<void> {
  return this.http.post(
    `${this.base}/companie/${companyId}/team`,
    payload,
    { responseType: 'text' as const } 
  ).pipe(map(() => void 0));
}


  /** DELETE /api/companie/{companyId}/team/{companyUserId} */
  removeCompanyMember(companyId: number, companyUserId: number): Observable<void> {
    return this.http
      .delete(`${this.base}/companie/${companyId}/team/${companyUserId}`, { observe: 'response' })
      .pipe(map(() => void 0));
  }
  getCompanyDetails(companyId: number) {
  return this.http
    .get<ApiResponse<CompanyDetailDto>>(`${this.base}/companie/${companyId}`)
    .pipe(map(res => res.data));
}

 getCompanyApplicationsCount(companyId: number): Observable<number> {
    return this.http
      .get<ApiResponse<number>>(`${this.base}/companie/${companyId}/applications/count`)
      .pipe(map(res => (res.data ?? res.Data ?? 0) as number));
  }

goToCompanyDashboard() {
  const cid = this.auth.getPrimaryCompanyId();
  this.router.navigate(cid ? ['/company', cid, 'dashboard'] : ['/company','home']);
}
 getCompanyById(id: number) {
    return this.http.get<any>(`${this.base}/companie/${id}`);
  }
getCompanyRoles(companyId: number) {
  return this.http
    .get<{ data: { id: number; name: string; scope: string }[] }>(`${this.base}/companie/${companyId}/roles`)
    .pipe(map(r => r?.data ?? []));
}

getCompanyUserProfile(companyId: number, userId: number) {
  return this.http
    .get<ApiResponse<UserProfileDto>>(`${this.base}/companie/${companyId}/team/${userId}/profile`)
    .pipe(map(res => (res.data ?? res.Data) as UserProfileDto));
}

updateCompanyMember(companyId: number, companyUserId: number, payload: { roleId: number }) {
  return this.http
    .put(`${this.base}/companie/${companyId}/team/${companyUserId}`, payload, { responseType: 'text' as const })
    .pipe(map(() => void 0));
}

updateCompany(companyId: number, payload: UpdateCompanyDto) {
  return this.http
    .put<ApiResponse<CompanyDetailDto>>(`${this.base}/companie/${companyId}`, payload)
    .pipe(map(res => (res.data ?? res.Data) as CompanyDetailDto));
}

uploadCompanyLogo(companyId: number, file: File) {
  const fd = new FormData();
  fd.append('file', file);
  return this.http
    .post<ApiResponse<CompanyDetailDto>>(`${this.base}/companie/${companyId}/logo`, fd)
    .pipe(map(res => (res.data ?? res.Data) as CompanyDetailDto));
}

getAllCompanies(params: CompanySearchParams): Observable<CompanyListResponse> {
    // استخدام camelCase لأن C# Model Binding يتوقع ذلك
    let httpParams = new HttpParams()
      .set('pageNumber', params.pageNumber.toString())
      .set('pageSize', params.pageSize.toString());

    // إضافة المعاملات الاختيارية فقط إذا كانت موجودة
    if (params.searchTerm && params.searchTerm.trim()) {
      httpParams = httpParams.set('searchTerm', params.searchTerm.trim());
    }
    if (params.industry && params.industry.trim()) {
      httpParams = httpParams.set('industry', params.industry.trim());
    }
    if (params.addressCity && params.addressCity.trim()) {
      httpParams = httpParams.set('city', params.addressCity.trim());
    }
    if (params.sizeRange && params.sizeRange.trim()) {
      httpParams = httpParams.set('sizeRange', params.sizeRange.trim());
    }
    if (params.sortBy && params.sortBy.trim()) {
      httpParams = httpParams.set('sortBy', params.sortBy.trim());
    }
    if (params.isDescending !== undefined && params.isDescending !== null) {
      httpParams = httpParams.set('isDescending', params.isDescending.toString());
    }

    return this.http.get<CompanyListResponse>(`${this.base}/companie`, { params: httpParams });
  }

  /**
   * الحصول على وظائف الشركة النشطة
   * GET /api/companie/{companyId}/jobs
   */
  getCompanyActiveJobs(companyId: number): Observable<CompanyJobDto[]> {
    return this.http
      .get<ApiResponse<CompanyJobDto[]>>(`${this.base}/companie/${companyId}/jobs`)
      .pipe(map(res => res.data ?? []));
  }

  /**
   * الحصول على إحصائيات التقييمات
   * GET /api/companie/{companyId}/ratings/stats
   */
  getCompanyRatingStats(companyId: number): Observable<CompanyRatingStatsDto> {
    return this.http
      .get<ApiResponse<CompanyRatingStatsDto>>(`${this.base}/companie/${companyId}/ratings/stats`)
      .pipe(map(res => {
        if (res.data == null) throw new Error('تعذر تحميل بيانات الشركة');
        return res.data;
      }));
  }

  /**
   * الحصول على مراجعات الشركة
   * GET /api/companie/{companyId}/reviews
   */
  getCompanyReviews(companyId: number, pageNumber = 1, pageSize = 10): Observable<CompanyReviewDto[]> {
    const params = new HttpParams()
      .set('pageNumber', pageNumber.toString())
      .set('pageSize', pageSize.toString());

    return this.http
      .get<ApiResponse<CompanyReviewDto[]>>(`${this.base}/companie/${companyId}/reviews`, { params })
      .pipe(map(res => res.data ?? []));
  }

  /**
   * إضافة تقييم جديد
   * POST /api/companie/{companyId}/reviews
   */
addReview(companyId: number, reviewDto: CreateReviewDto) {
  const url = `${this.base}/companie/${companyId}/reviews`;

  // المحاولة 1: بدون companyId داخل الجسم
  const body1: any = { rating: reviewDto.rating };
  if (reviewDto.reviewText) body1.reviewText = reviewDto.reviewText;

  return this.http.post<ApiResponse<CompanyReviewDto>>(url, body1).pipe(
    catchError(err => {
      // لو 400، جرّب تضمين companyId داخل الجسم
      if (err?.status === 400) {
        const body2: any = { companyId, rating: reviewDto.rating };
        if (reviewDto.reviewText) body2.reviewText = reviewDto.reviewText;

        return this.http.post<ApiResponse<CompanyReviewDto>>(url, body2).pipe(
          catchError(e2 => {
            // رجّع خطأ واضح للمكوّن
            const msg = e2?.error?.message || 'تعذّر حفظ التقييم. تأكد من تسجيل الدخول أو صحة البيانات.';
            return throwError(() => ({ ...e2, _friendly: msg }));
          })
        );
      }
      const msg = err?.error?.message || 'تعذّر حفظ التقييم. تأكد من تسجيل الدخول أو صحة البيانات.';
      return throwError(() => ({ ...err, _friendly: msg }));
    })
  );
}

  /**
   * تحديث تقييم موجود
   * PUT /api/companie/reviews/{reviewId}
   */
  updateReview(reviewId: number, reviewDto: UpdateReviewDto): Observable<ApiResponse<CompanyReviewDto>> {
    return this.http.put<ApiResponse<CompanyReviewDto>>(
      `${this.base}/companie/reviews/${reviewId}`,
      reviewDto
    );
  }

  /**
   * حذف تقييم
   * DELETE /api/companie/reviews/{reviewId}
   */
  deleteReview(reviewId: number): Observable<ApiResponse<boolean>> {
    return this.http.delete<ApiResponse<boolean>>(
      `${this.base}/companie/reviews/${reviewId}`
    );
  }

  /**
   * الحصول على تقييم المستخدم الحالي للشركة
   * GET /api/companie/{companyId}/reviews/my-review
   */
  getMyReview(companyId: number): Observable<CompanyReviewDto | null> {
    return this.http
      .get<ApiResponse<CompanyReviewDto>>(`${this.base}/companie/${companyId}/reviews/my-review`)
      .pipe(
        map(res => res.data ?? null),
        // في حالة 404 نرجع null
        // catchError(() => of(null))
      );
  }

  /**
   * الحصول على متوسط التقييم
   * GET /api/companie/{companyId}/ratings/average
   */
  getCompanyAverageRating(companyId: number): Observable<number> {
    return this.http
      .get<ApiResponse<number>>(`${this.base}/companie/${companyId}/ratings/average`)
      .pipe(map(res => res.data ?? 0));
  }


  getCompanyFullDetails(companyId: number) {
  return this.http
    .get<ApiResponse<CompanyDetailDto>>(`${this.base}/companie/${companyId}/details`)
    .pipe(
      map(res => {
        if (res.data == null) throw new Error('تعذر تحميل بيانات الشركة');
        return res.data;
      }),
    );
}
}
