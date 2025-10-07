// libs/data-access/auth/auth.guard.ts
import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const ok = auth.isAuthenticated();
  console.log('[authGuard]', { url: state.url, isAuthenticated: ok });
  return ok ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
