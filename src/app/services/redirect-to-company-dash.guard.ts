// src/app/services/redirect-to-company-dash.guard.ts
import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../../../libs/data-access/auth/auth.service';

export const redirectToCompanyDashGuard: CanActivateFn = () => {
  const router = inject(Router);
  const auth = inject(AuthService);
  const cid = auth.getPrimaryCompanyId();
  return cid
    ? router.createUrlTree(['/company', cid, 'dashboard'])
    : router.createUrlTree(['/company', 'home']);
};
