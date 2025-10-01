/* eslint-disable @angular-eslint/prefer-inject */
// src/app/core/acting-context.service.ts
import { Injectable, signal, computed } from '@angular/core';
import { Router } from '@angular/router';

export type ActingMode = 'personal' | 'company';

@Injectable({ providedIn: 'root' })
export class ActingContextService {
  private _mode = signal<ActingMode>(this.loadMode());
  private _companyId = signal<number | null>(this.loadCompanyId());
  private _companyName = signal<string | null>(this.loadCompanyName());

  mode = computed(() => this._mode());
  companyId = computed(() => this._companyId());
  companyName = computed(() => this._companyName());
  label = computed(() => this._mode() === 'personal' ? 'الوضع الشخصي' : (this._companyName() ?? 'شركة'));

  constructor(private router: Router) {}

  switchToPersonal(navigate = true) {
    this._mode.set('personal'); this._companyId.set(null); this._companyName.set(null); this.persist();
    if (navigate) this.router.navigateByUrl('/user/home');
  }

  switchToCompany(id: number, name: string, navigate = true) {
    this._mode.set('company'); this._companyId.set(id); this._companyName.set(name); this.persist();
    if (navigate) this.router.navigate(['/company', id, 'dashboard']);
  }

  private persist() {
    localStorage.setItem('ctx_mode', this._mode());
    localStorage.setItem('ctx_companyId', this._companyId() ? String(this._companyId()) : '');
    localStorage.setItem('ctx_companyName', this._companyName() || '');
  }
  private loadMode(): ActingMode { return localStorage.getItem('ctx_mode') === 'company' ? 'company' : 'personal'; }
  private loadCompanyId(): number | null { const v = localStorage.getItem('ctx_companyId'); return v ? Number(v) : null; }
  private loadCompanyName(): string | null { const v = localStorage.getItem('ctx_companyName'); return v || null; }
}
