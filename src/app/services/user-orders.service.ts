// src/app/services/user-orders.service.ts
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  CreateOrderRequest,
  OrderDetailDto,
  OrderSummaryDto,
  PagedResult,
  UpdateOrderStatusRequest,
} from '../pages/user-home/user.model';
import { ApiResponse } from '../pages/company-home/company.models';
import { map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({ providedIn: 'root' })
export class UserOrdersService {
  private http = inject(HttpClient);
  private base = `${environment.apiBase}/order`; // matches [Route("api/order")]

  private unwrap<T>() {
    return map((res: ApiResponse<T> | T) => (res as ApiResponse<T>)?.data ?? (res as T));
  }


  submitOrder(body: CreateOrderRequest, resumeFile?: File | null): Observable<OrderDetailDto> {
    const form = new FormData();
    form.append('jobId', String(body.jobId));
    if (body.coverLetter) form.append('coverLetter', body.coverLetter);

    if (resumeFile) {
      form.append('resume', resumeFile);
    } else if (body.resumePath) {
      form.append('resumePath', body.resumePath);
    }

    return this.http.post<ApiResponse<OrderDetailDto>>(this.base, form).pipe(this.unwrap<OrderDetailDto>());
  }

  /**
   * راحة إضافية لو تبي تبعتيها مباشرة بملف
   */
  submitOrderWithFile(jobId: number, resume: File, coverLetter?: string | null): Observable<OrderDetailDto> {
    const form = new FormData();
    form.append('jobId', String(jobId));
    if (coverLetter) form.append('coverLetter', coverLetter);
    form.append('resume', resume);
    return this.http.post<ApiResponse<OrderDetailDto>>(this.base, form).pipe(this.unwrap<OrderDetailDto>());
  }

  /** GET /api/order/job/{jobId} */
  getOrdersByJobId(jobId: number): Observable<OrderSummaryDto[]> {
    return this.http
      .get<ApiResponse<OrderSummaryDto[]>>(`${this.base}/job/${jobId}`)
      .pipe(this.unwrap<OrderSummaryDto[]>());
  }

  /** GET /api/order/company/{companyId} */
  getOrdersByCompanyId(companyId: number): Observable<OrderSummaryDto[]> {
    return this.http
      .get<ApiResponse<OrderSummaryDto[]>>(`${this.base}/company/${companyId}`)
      .pipe(this.unwrap<OrderSummaryDto[]>());
  }

  /** GET /api/order/user/{userId}  (محمية عادة للأدمن حسب الكنترولر) */
  getOrdersByUserId(userId: number): Observable<OrderSummaryDto[]> {
    return this.http
      .get<ApiResponse<OrderSummaryDto[]>>(`${this.base}/user/${userId}`)
      .pipe(this.unwrap<OrderSummaryDto[]>());
  }

  /** GET /api/order/user/me */
  getMyOrders(): Observable<OrderSummaryDto[]> {
    return this.http.get<ApiResponse<OrderSummaryDto[]>>(`${this.base}/user/me`).pipe(this.unwrap<OrderSummaryDto[]>());
  }

  /** GET /api/order/{orderId} */
  getOrder(orderId: number): Observable<OrderDetailDto> {
    return this.http.get<ApiResponse<OrderDetailDto>>(`${this.base}/${orderId}`).pipe(this.unwrap<OrderDetailDto>());
  }

  /** DELETE /api/order/{orderId} */
  withdraw(orderId: number) {
    return this.http.delete<ApiResponse<string>>(`${this.base}/${orderId}`).pipe(this.unwrap<string>());
  }

  /** PUT /api/order/{orderId}/status */
  updateOrderStatus(orderId: number, status: string): Observable<string> {
    const body: UpdateOrderStatusRequest = { orderStatus: status };
    return this.http
      .put<ApiResponse<string>>(`${this.base}/${orderId}/status`, body)
      .pipe(this.unwrap<string>());
  }

  /** ✅ جديد: GET /api/order/job/{jobId}/has-applied — لتعطيل زر "تقديم" */
  hasApplied(jobId: number): Observable<boolean> {
    return this.http
      .get<ApiResponse<boolean>>(`${this.base}/job/${jobId}/has-applied`)
      .pipe(this.unwrap<boolean>());
  }

  /** ✅ جديد: GET /api/order/user/me/applied-ids — لتهيئة Set لتعطيل الأزرار جماعياً */
  getMyAppliedJobIds(): Observable<number[]> {
    return this.http
      .get<ApiResponse<number[]>>(`${this.base}/user/me/applied-ids`)
      .pipe(this.unwrap<number[]>());
  }

  // ===================== دوال قديمة/مسارات غير متوفرة في الـAPI الحالي =====================
  // getCompanyOrdersPaged(...)  // ❌ Endpoint غير موجود في OrderController الحالي
  // getUserOrdersPaged(...)     // ❌ Endpoint غير موجود
  // getUserOrders(userId, ...)  // ❌ كان يضرب /users/{userId}/orders — غير موجود الآن
  // create(jobId, ...)          // ❌ كان يضرب /orders — المسار الحالي هو مفرد /order
}
