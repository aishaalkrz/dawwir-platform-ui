/* eslint-disable @angular-eslint/prefer-inject */
import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class AdminGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(): boolean | UrlTree {
    // لو مش مسجل أو منتهي
    if (!this.auth.isAuthenticated()) {
      return this.router.parseUrl('/login?returnUrl=/admin');
    }
    // لازم يكون system:Admin
    if (!this.auth.isSystemAdmin()) {
      return this.router.parseUrl('/');
    }
    return true;
  }
}
