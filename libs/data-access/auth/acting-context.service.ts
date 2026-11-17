// src/app/core/acting-context.service.ts
import { Injectable, signal, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

export type ActingMode = 'personal' | 'company';

@Injectable({ providedIn: 'root' })
export class ActingContextService {
  private router = inject(Router);
  private auth = inject(AuthService);

  private _mode = signal<ActingMode>(this.loadMode());
  private _companyId = signal<number | null>(this.loadCompanyId());
  private _companyName = signal<string | null>(this.loadCompanyName());

  mode = computed(() => this._mode());
  companyId = computed(() => this._companyId());
  companyName = computed(() => this._companyName());

  constructor() {
    // ✅ صحّح الوضع عند الإقلاع
    this.ensureValidModeForCurrentUser();
  }

  switchToPersonal(navigate = true) {
    this._mode.set('personal'); this._companyId.set(null); this._companyName.set(null); this.persist();
    if (navigate) this.router.navigateByUrl('/user/home');
  }

  switchToCompany(id: number, name: string, navigate = true) {
    if (!this.canManageCompany(id)) { // حارس إضافي
      this.switchToPersonal(navigate);
      return;
    }
    this._mode.set('company'); this._companyId.set(id); this._companyName.set(name); this.persist();
    if (navigate) this.router.navigate(['/company', id, 'dashboard']);
  }

  // ===== Helpers =====
  private canManageCompany(targetId?: number | null): boolean {
    const roles = this.auth.getRoles?.() ?? [];
    return roles.some(r => {
      const scopeOk = (r.roleScope || '').toLowerCase() === 'company';
      const nameOk  = /(owner|admin|recruiter|manager)/i.test((r.roleName || ''));
      const idOk    = targetId ? Number(r.companyId) === Number(targetId) : true;
      return scopeOk && nameOk && idOk;
    });
  }

  private ensureValidModeForCurrentUser() {
    if (this._mode() !== 'company') return;
    const cid = this._companyId();
    if (!cid || !this.canManageCompany(cid)) {
      // ❌ المستخدم ليس Manager لهذه الشركة → ارجعه للوضع الشخصي
      this.switchToPersonal(false);
    }
  }

  private persist() {
    localStorage.setItem('ctx_mode', this._mode());
    localStorage.setItem('ctx_companyId', this._companyId() ? String(this._companyId()) : '');
    localStorage.setItem('ctx_companyName', this._companyName() || '');
  }
  private loadMode(): ActingMode {
    return localStorage.getItem('ctx_mode') === 'company' ? 'company' : 'personal';
  }
  private loadCompanyId(): number | null {
    const v = localStorage.getItem('ctx_companyId'); return v ? Number(v) : null;
  }
  private loadCompanyName(): string | null {
    const v = localStorage.getItem('ctx_companyName'); return v || null;
  }
}
