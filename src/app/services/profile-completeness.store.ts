import { Injectable, computed, signal } from '@angular/core';

export type CompletenessState = {
  percent: number;
  missing: string[];
  canApply: boolean;
  loading: boolean;
  error: string | null;
};

@Injectable({ providedIn: 'root' })
export class ProfileCompletenessStore {
  // ======= الحالة الأساسية =======
  private _percent  = signal(0);
  private _missing  = signal<string[]>([]);
  private _canApply = signal(false);
  private _loading  = signal(false);
  private _error    = signal<string | null>(null);

  // ======= مشتقات =======
  percent      = computed(() => this._percent());
  missing      = computed(() => this._missing());
  missingCount = computed(() => this._missing().length);
  hasMissing   = computed(() => this.missingCount() > 0);

  // صارم
  isCompleteStrict = computed(() => this._percent() >= 100);

  // مرن (اختياري للاستخدام العرضي)
  isCompleteSoft = computed(() => this._percent() >= 100 || !this.hasMissing());

  // قيمة الباك الخام (إن احتجت عرضها)
  canApplyRaw = computed(() => this._canApply());

  // قرار فعّال (لو أردته بمكان واحد)
  canApplyEffective = computed(() => this.isCompleteStrict());

  loading = computed(() => this._loading());
  error   = computed(() => this._error());

  // ======= تحديثات =======
  setLoading(v: boolean) { this._loading.set(v); }
  setError(e: string | null) { this._error.set(e); }

  setSnapshot(s: Partial<CompletenessState>) {
    if (s.percent   != null) this._percent.set(s.percent);
    if (s.missing   != null) this._missing.set(s.missing);
    if (s.canApply  != null) this._canApply.set(s.canApply);
    if (s.loading   != null) this._loading.set(s.loading);
    if (s.error     !== undefined) this._error.set(s.error);
  }

  reset() {
    this._percent.set(0);
    this._missing.set([]);
    this._canApply.set(false);
    this._loading.set(false);
    this._error.set(null);
  }
}
