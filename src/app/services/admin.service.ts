/* eslint-disable @angular-eslint/prefer-inject */
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

// نماذج مطابقة للباك إند (CamelCase)
import {
  // Core
  PagedResult,
  PaginationRequest,
  SortRequest,

  // Dashboard
  AdminDashboardSummaryDto,

  // Users
  AdminUserListItemDto,
  AdminUserDetailDto,
  AdminUserListRequest,
  AdminUserActivateCommand,
  AdminUserDeactivateCommand,
  AdminUserHardDeleteCommand,

  // Companies
  AdminCompanyListItemDto,
  AdminCompanyDetailDto,
  AdminCompanyListRequest,
  AdminCompanySetStatusCommand,

  // Jobs
  AdminJobListItemDto,
  AdminJobDetailDto,
  AdminJobListRequest,
  AdminJobSetStatusCommand,

  // Orders
  AdminOrderListItemDto,
  AdminOrderDetailDto,
  AdminOrderListRequest,
  AdminOrderSetStatusCommand,
  AdminOrderScheduleInterviewCommand,
  AdminOrderMarkHiredCommand,
  AdminOrderRejectCommand,

  // Reviews
  AdminReviewListItemDto,
  AdminReviewListRequest,
  AdminTimeSeriesResponse,
  AdminTopCompanyDto,
} from 'src/app/models/admin.models';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private http = inject(HttpClient);
  private readonly base = `${environment.apiBase}/admin`;

  // =========================
  //       📊 Dashboard
  // =========================
  /**
   * GET /api/admin/dashboard/summary
   */
  getDashboardSummary(): Observable<AdminDashboardSummaryDto> {
    return this.http.get<AdminDashboardSummaryDto>(`${this.base}/dashboard/summary`);
  }

  // =========================
  //       👥 Users
  // =========================
  /**
   * POST /api/admin/users/list
   */
  getUsersList(req: AdminUserListRequest): Observable<PagedResult<AdminUserListItemDto>> {
    return this.http.post<PagedResult<AdminUserListItemDto>>(`${this.base}/users/list`, req);
  }

  /**
   * GET /api/admin/users/{userId}
   */
  getUserDetail(userId: number): Observable<AdminUserDetailDto> {
    return this.http.get<AdminUserDetailDto>(`${this.base}/users/${userId}`);
  }

  /**
   * POST /api/admin/users/activate
   */
  activateUser(cmd: AdminUserActivateCommand): Observable<{ success?: boolean; message?: string } | boolean> {
    return this.http.post<{ success?: boolean; message?: string } | boolean>(`${this.base}/users/activate`, cmd);
  }

  /**
   * POST /api/admin/users/deactivate
   */
  deactivateUser(cmd: AdminUserDeactivateCommand): Observable<{ success?: boolean; message?: string } | boolean> {
    return this.http.post<{ success?: boolean; message?: string } | boolean>(`${this.base}/users/deactivate`, cmd);
  }

  /**
   * POST /api/admin/users/hard-delete
   */
  hardDeleteUser(cmd: AdminUserHardDeleteCommand): Observable<{ success?: boolean; message?: string } | boolean> {
    return this.http.post<{ success?: boolean; message?: string } | boolean>(`${this.base}/users/hard-delete`, cmd);
  }

  // =========================
  //       🏢 Companies
  // =========================
  /**
   * POST /api/admin/companies/list
   */
  getCompaniesList(req: AdminCompanyListRequest): Observable<PagedResult<AdminCompanyListItemDto>> {
    return this.http.post<PagedResult<AdminCompanyListItemDto>>(`${this.base}/companies/list`, req);
  }

  /**
   * GET /api/admin/companies/{companyId}
   */
  getCompanyDetail(companyId: number): Observable<AdminCompanyDetailDto> {
    return this.http.get<AdminCompanyDetailDto>(`${this.base}/companies/${companyId}`);
  }

  /**
   * POST /api/admin/companies/set-status
   */
  setCompanyStatus(cmd: AdminCompanySetStatusCommand): Observable<{ success?: boolean; message?: string } | boolean> {
    return this.http.post<{ success?: boolean; message?: string } | boolean>(`${this.base}/companies/set-status`, cmd);
  }

  // =========================
  //       💼 Jobs
  // =========================
  /**
   * POST /api/admin/jobs/list
   */
  getJobsList(req: AdminJobListRequest): Observable<PagedResult<AdminJobListItemDto>> {
    return this.http.post<PagedResult<AdminJobListItemDto>>(`${this.base}/jobs/list`, req);
  }

  /**
   * GET /api/admin/jobs/{companyId}/{jobId}
   */
  getJobDetail(companyId: number, jobId: number): Observable<AdminJobDetailDto> {
    return this.http.get<AdminJobDetailDto>(`${this.base}/jobs/${companyId}/${jobId}`);
  }

  /**
   * POST /api/admin/jobs/set-status
   */
  setJobStatus(cmd: AdminJobSetStatusCommand): Observable<{ success?: boolean; message?: string } | boolean> {
    return this.http.post<{ success?: boolean; message?: string } | boolean>(`${this.base}/jobs/set-status`, cmd);
  }

  // =========================
  //       📋 Orders
  // =========================
  /**
   * POST /api/admin/orders/list
   */
  getOrdersList(req: AdminOrderListRequest): Observable<PagedResult<AdminOrderListItemDto>> {
    return this.http.post<PagedResult<AdminOrderListItemDto>>(`${this.base}/orders/list`, req);
  }

  /**
   * GET /api/admin/orders/{orderId}
   */
  getOrderDetail(orderId: number): Observable<AdminOrderDetailDto> {
    return this.http.get<AdminOrderDetailDto>(`${this.base}/orders/${orderId}`);
  }

  /**
   * POST /api/admin/orders/set-status
   */
  setOrderStatus(cmd: AdminOrderSetStatusCommand): Observable<{ success?: boolean; message?: string } | boolean> {
    return this.http.post<{ success?: boolean; message?: string } | boolean>(`${this.base}/orders/set-status`, cmd);
  }

  /**
   * POST /api/admin/orders/schedule-interview
   */
  scheduleInterview(cmd: AdminOrderScheduleInterviewCommand): Observable<{ success?: boolean; message?: string } | boolean> {
    return this.http.post<{ success?: boolean; message?: string } | boolean>(`${this.base}/orders/schedule-interview`, cmd);
  }

  /**
   * POST /api/admin/orders/mark-hired
   */
  markHired(cmd: AdminOrderMarkHiredCommand): Observable<{ success?: boolean; message?: string } | boolean> {
    return this.http.post<{ success?: boolean; message?: string } | boolean>(`${this.base}/orders/mark-hired`, cmd);
  }

  /**
   * POST /api/admin/orders/reject
   */
  rejectOrder(cmd: AdminOrderRejectCommand): Observable<{ success?: boolean; message?: string } | boolean> {
    return this.http.post<{ success?: boolean; message?: string } | boolean>(`${this.base}/orders/reject`, cmd);
  }

  // =========================
  //       ⭐ Reviews
  // =========================
  /**
   * POST /api/admin/reviews/list
   */
  getReviewsList(req: AdminReviewListRequest): Observable<PagedResult<AdminReviewListItemDto>> {
    return this.http.post<PagedResult<AdminReviewListItemDto>>(`${this.base}/reviews/list`, req);
  }

  
getDashboardTimeSeries(days = 30): Observable<AdminTimeSeriesResponse> {
  return this.http.get<AdminTimeSeriesResponse>(`${this.base}/dashboard/timeseries`, { params: { days } as any });
}
getTopCompanies(top = 5) {
  return this.http.get<AdminTopCompanyDto[]>(`${this.base}/dashboard/top-companies`, { params: { top } as any });
}
}

/* ====== مساعدات اختيارية افتراضية (يمكنك استخدامها أو حذفها) ====== */
export const defaultPagination = (pageNumber = 1, pageSize = 20): PaginationRequest => ({ pageNumber, pageSize });
export const defaultSort = (sortBy: string | null = null, sortDir: 'asc' | 'desc' | null = 'desc'): SortRequest => ({ sortBy, sortDir });
