// libs/data-access/auth/auth.interceptor.ts
import { HttpInterceptorFn } from '@angular/common/http';

/** يضيف Authorization لكل الطلبات ما عدا نقاط auth */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const path = new URL(req.url, window.location.origin).pathname;
  const isAuthEndpoint = /\/api\/auth\/(login|register-user|register-company|forgot-password|reset-password)$/i.test(path);

  const raw = localStorage.getItem('authToken') ?? sessionStorage.getItem('authToken');
  const token = raw && raw !== 'undefined' && raw !== 'null' && raw.trim() !== '' ? raw : null;

  if (!token || isAuthEndpoint) return next(req);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
