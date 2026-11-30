// libs/data-access/auth/auth.interceptor.ts
import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../src/environments/environment';

/** Only configured API resources may receive the stored JWT. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  let trusted = false;
  try {
    // Match the browser's resolution of relative HttpClient URLs, including a deployed base href.
    const api = new URL(environment.apiBase, document.baseURI);
    const target = new URL(req.url, document.baseURI);
    const apiPath = api.pathname.replace(/\/+$/, '');
    if (!['https:', 'http:'].includes(api.protocol) || api.search || api.hash ||
        api.username || api.password || target.username || target.password ||
        target.protocol !== api.protocol || target.origin !== api.origin ||
        (target.pathname !== apiPath && !target.pathname.startsWith(`${apiPath}/`)) ||
        /%(?:2f|5c|00)/i.test(target.pathname)) {
      trusted = false;
    } else {
      const relativePath = target.pathname.slice(apiPath.length);
      const isAuthEndpoint = /^\/auth\/(login|register-user|register-company|forgot-password|reset-password)\/?$/i.test(relativePath);
      trusted = !isAuthEndpoint;
    }
  } catch {
    // Malformed request/configuration URLs fail closed without attaching credentials.
    trusted = false;
  }

  if (!trusted) return next(req);

  const raw = localStorage.getItem('authToken') ?? sessionStorage.getItem('authToken');
  const token = raw && raw !== 'undefined' && raw !== 'null' && raw.trim() !== '' ? raw : null;

  if (!token) return next(req);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
