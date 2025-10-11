/* eslint-disable @angular-eslint/prefer-inject */
// libs/data-access/auth/company-manage.guard.ts
import { Injectable } from '@angular/core';
import { CanActivate, CanActivateChild, ActivatedRouteSnapshot, RouterStateSnapshot, Router, UrlTree } from '@angular/router';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class CompanyManageGuard implements CanActivate, CanActivateChild {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
    return this.check(route, state);
  }

  canActivateChild(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
    return this.check(route, state);
  }

  private check(route: ActivatedRouteSnapshot, _state: RouterStateSnapshot): boolean | UrlTree {
    // 1) لازم يكون مسجّل دخول
    if (!this.auth.isAuthenticated()) {
      return this.router.createUrlTree(['/login'], { queryParams: { returnUrl: _state.url } });
    }

    // 2) أدوار المستخدم
    const roles = this.auth.getRoles() || [];
    const manageableNames = new Set(['owner','recruiter','hr','manager','admin']); // أسماء أدوار الإدارة
    // هل يملك أي دور إدارة على أي شركة؟
    const anyManageable = roles.some(r =>
      (r.roleScope || '').toLowerCase() === 'company' &&
      manageableNames.has((r.roleName || '').toLowerCase())
    );

    if (!anyManageable) {
      // مستخدم لا يملك إدارة شركات (مثلاً Employee فقط) → رجّعه للوضع الشخصي
      return this.router.createUrlTree(['/user/home']);
    }

    // 3) لو المسار فيه :id تأكد أن لديه إدارة لهذه الشركة نفسها
    const idParam = route.paramMap.get('id');
    if (idParam) {
      const cid = Number(idParam);
      if (!Number.isFinite(cid) || cid <= 0) {
        return this.router.createUrlTree(['/user/home']);
      }
      const canManageThis = roles.some(r =>
        (r.roleScope || '').toLowerCase() === 'company' &&
        Number(r.companyId) === cid &&
        manageableNames.has((r.roleName || '').toLowerCase())
      );
      if (!canManageThis) {
        return this.router.createUrlTree(['/user/home']);
      }
    }

    // مسموح
    return true;
  }
}
