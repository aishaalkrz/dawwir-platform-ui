// libs/data-access/auth/role.guard.ts
import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

/** يتحقق من السماح بالدخول حسب الدور/النطاق.
 *  أمثلة الاستخدام:
 *  - roleGuard(['company:'])   أي دور نطاقه Company أو اسمه Company
 *  - roleGuard(['system:'])    أي دور نطاقه System
 *  - roleGuard(['admin'])      اسم دور محدد
 */
export const roleGuard = (allowed: string[]): CanActivateFn => {
  return (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const roles = auth.getRoles?.() ?? [];

    const ok = roles.some(r => {
      const name  = (r.roleName  || '').toLowerCase();   // user/owner/hr/recruiter/admin/company/...
      const scope = (r.roleScope || '').toLowerCase();   // system/company

      return allowed.some(a => {
        const want = a.toLowerCase();

        // "company:" أو "system:" → مطابقة نطاق
        if (want.endsWith(':')) {
          const ns = want.slice(0, -1);
          if (ns === 'company') return scope === 'company' || name === 'company';
          if (ns === 'system')  return scope === 'system';
          return false;
        }

        // اسم دور محدد
        return name === want;
      });
    });

    return ok ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  };
};
