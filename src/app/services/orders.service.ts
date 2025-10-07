// src/app/services/user-orders.service.ts
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {  Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { CompanyOrderStatsDto, OrderDetailDto, OrderSummaryDto, UserOrderStatsDto } from '../models/order.model';

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBase}/orders`;

  // ========== [1] تقديم طلب ==========
 submitOrder(jobId: number, resumePath: string | null, coverLetter?: string | null): Observable<OrderDetailDto> {
  const dto = { jobId, resumePath, coverLetter };
  return this.http.post<OrderDetailDto>(`${this.baseUrl}`, dto);
}

  submitOrderWithFile(jobId: number, file: File, coverLetter: string | null): Observable<OrderDetailDto> {
    const form = new FormData();
    form.append('jobId', jobId.toString());
    form.append('resume', file, file.name);
    if (coverLetter) form.append('coverLetter', coverLetter);
    return this.http.post<OrderDetailDto>(`${this.baseUrl}`, form);
  }

  // ========== [2] المستخدم (الباحث عن عمل) ==========
  /** جميع طلبات المستخدم */
  getMyOrders(): Observable<OrderSummaryDto[]> {
    return this.http.get<OrderSummaryDto[]>(`${this.baseUrl}/me/summaries`);
  }

  /** تفاصيل طلب واحد */
  getOrderDetail(orderId: number): Observable<OrderDetailDto> {
    return this.http.get<OrderDetailDto>(`${this.baseUrl}/${orderId}`);
  }

  /** إحصائيات المستخدم */
  getUserStats(): Observable<UserOrderStatsDto> {
    return this.http.get<UserOrderStatsDto>(`${this.baseUrl}/me/stats`);
  }

  /** حذف طلب */
  deleteMyOrder(orderId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/me/${orderId}`);
  }

  // ========== [3] الشركة ==========
  /** قائمة طلبات الشركة */
  getCompanyOrders(companyId: number, status?: string): Observable<OrderSummaryDto[]> {
    const query = status ? `?status=${status}` : '';
    return this.http.get<OrderSummaryDto[]>(`${this.baseUrl}/company/${companyId}/summaries${query}`);
  }

  /** إحصائيات الشركة */
  getCompanyStats(companyId: number): Observable<CompanyOrderStatsDto> {
    return this.http.get<CompanyOrderStatsDto>(`${this.baseUrl}/company/${companyId}/stats`);
  }

  // ========== [4] تحديث الحالة ==========
  setUnderReview(companyId: number, orderId: number, note?: string): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/company/${companyId}/orders/${orderId}/under-review`, { note });
  }

  scheduleInterview(companyId: number, orderId: number, interviewAt: string, note?: string): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/company/${companyId}/orders/${orderId}/schedule-interview`, {
      interviewAt,
      note,
    });
  }

  markHired(companyId: number, orderId: number, hiredForJobId: number, note?: string): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/company/${companyId}/orders/${orderId}/hire`, {
      hiredForJobId,
      note,
    });
  }

  markRejected(companyId: number, orderId: number, note?: string): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/company/${companyId}/orders/${orderId}/reject`, { note });
  }

  updateNote(companyId: number, orderId: number, note: string): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/company/${companyId}/orders/${orderId}/note`, { note });
  }
}
