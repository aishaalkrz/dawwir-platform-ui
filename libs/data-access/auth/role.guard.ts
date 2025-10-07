// libs/data-access/auth/role.guard.ts
import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

export const roleGuard = (allowed: string[]): CanActivateFn => {
  return (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);

    const roles = auth.getRoles?.() ?? [];
    // debug مفيد
    console.debug('[roleGuard] allowed=', allowed, 'userRoles=', roles);

    const ok = roles.some(r => {
      const name  = (r.roleName  || '').toLowerCase();   // user / owner / company ...
      const scope = (r.roleScope || '').toLowerCase();   // system / company

      return allowed.some(a => {
        const want = a.toLowerCase();

        // if "company:" => نتحقق من النطاق
        if (want.endsWith(':')) {
          const ns = want.slice(0, -1); // company / system
          if (ns === 'company') {
            // اسم "company" يُقبل حتى لو كان scope=system (لدعم دور Company عندك)
            return scope === 'company' || name === 'company';
          }
          if (ns === 'system') {
            return scope === 'system';
          }
          return false;
        }

        // لو المسموح اسم محدد
        return name === want;
      });
    });

    return ok ? true
      : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  };
};
