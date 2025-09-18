import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

export const roleGuard = (allowed: string[]): CanActivateFn => {
  return (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const roles = (auth.getRoles?.() ?? []).map(r => r.roleName);
    const ok = roles.some(r => allowed.includes(r));
    return ok ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  };
};
