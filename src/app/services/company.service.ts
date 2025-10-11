/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @angular-eslint/prefer-inject */
import { DOCUMENT, Inject, Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment'
import { CompanyTeamMemberDto ,AddCompanyUserDto ,CompanyDetailDto, UpdateCompanyDto} from '../models/company.models';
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

getCompanyApplicationsCount(companyId: number): Observable<number> {
  return this.http
    .get<ApiResponse<number>>(`${this.base}/companie/${companyId}/applications/count`)
    .pipe(map(res => (res.data ?? res.Data ?? 0) as number));
}

}
