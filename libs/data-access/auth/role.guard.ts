// src/app/guards/role.guard.ts
import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

export const roleGuard = (allowed: string[]): CanActivateFn => {
  return (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const roles = (auth.getRoles?.() ?? []).map(r => r.roleName);

    // مطابقة مرنة: لو المسموح "company:" يكفي وجود أي دور يبدأ بها
    const ok = roles.some(r =>
      allowed.some(a => r === a || (a.endsWith(':') && r.startsWith(a)))
    );

    return ok ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  };
};
