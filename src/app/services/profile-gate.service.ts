import { HttpErrorResponse } from '@angular/common/http';
/* eslint-disable @angular-eslint/prefer-inject */
import {
  ApplicationRef,
  ComponentRef,
  EnvironmentInjector,
  Inject,
  Injectable,
  Injector,
  OnDestroy,
  Optional,
  createComponent
} from '@angular/core';
import { Router } from '@angular/router';
import { DOCUMENT } from '@angular/common';

import { ProfileApiService } from './profile-api.service';
import { CompleteProfilePromptComponent, PromptMode } from '../pages/complete-profile-prompt/complete-profile-prompt.component';
import { ProfileCompletenessStore } from './profile-completeness.store';
import { Subscription, of } from 'rxjs';
import { timeout, catchError, finalize } from 'rxjs/operators';
import type { ProfileCompletenessDto } from '../models/user.model';

type ProfileStatus = Pick<ProfileCompletenessDto, 'percent' | 'missing' | 'canApply'>;

@Injectable({ providedIn: 'root' })
export class ProfileGateService implements OnDestroy {
  private cmpRef: ComponentRef<CompleteProfilePromptComponent> | null = null;

  private completenessSub: Subscription | null = null;
  private uiSubs: Subscription[] = [];

  private loadingWatchdog: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private appRef: ApplicationRef,
    private injector: Injector,
    private env: EnvironmentInjector,
    private router: Router,
    private api: ProfileApiService,
    @Optional() private store?: ProfileCompletenessStore,
    @Inject(DOCUMENT) private doc?: Document
  ) {}

  ngOnDestroy(): void {
    this.teardown();
  }

  // ======= Store helper =======
  private pushToStore(partial: Partial<{
    percent: number;
    missing: string[];
    canApply: boolean;
    loading: boolean;
    error: string | null;
  }>) {
    this.store?.setSnapshot(partial);
  }

  // ======= UI helpers =======
  private currentMode(): PromptMode | null {
    return this.cmpRef?.instance.mode ?? null;
  }

  private setBodyScroll(block: boolean) {
    this.doc?.documentElement.classList.toggle('no-scroll', block);
    this.doc?.body.classList.toggle('no-scroll', block);
  }

  /** معيار السماح بالتقديم */
  private effectiveCanApply(dto: ProfileStatus | undefined | null): boolean {
    const percent = Number(dto?.percent ?? 0);
    return percent >= 100;
  }

  /** type guard للـ DTO القادم */
  private isCompletenessDto(v: unknown): v is ProfileStatus {
    return v !== null && typeof v === 'object' && 'percent' in v && typeof v.percent === 'number'
      && 'missing' in v && Array.isArray(v.missing) && v.missing.every((item: unknown) => typeof item === 'string')
      && 'canApply' in v && typeof v.canApply === 'boolean';
  }

  private completenessError(error: unknown): string {
    const body: unknown = error instanceof HttpErrorResponse ? error.error : null;
    return body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
      ? body.message : 'تعذر جلب حالة الاكتمال';
  }

  /** إنشاء/تحديث الكومبوننت وضبط الوضع */
  private attach(mode: PromptMode) {
    if (this.cmpRef) {
      const prev = this.currentMode();
      this.cmpRef.instance.mode = mode;
      this.cmpRef.instance.allowSkip = (mode !== 'blocking');

      if (prev !== 'blocking' && mode === 'blocking') this.setBodyScroll(true);
      if (prev === 'blocking' && mode !== 'blocking') this.setBodyScroll(false);

      this.cmpRef.changeDetectorRef.detectChanges();
      return;
    }

    this.cmpRef = createComponent(CompleteProfilePromptComponent, {
      environmentInjector: this.env,
      elementInjector: this.injector,
    });

    this.cmpRef.instance.mode = mode;
    this.cmpRef.instance.allowSkip = (mode !== 'blocking');

    // ربط أحداث الكومبوننت (مع حفظ الاشتراكات لفكّها لاحقًا)
    this.uiSubs.push(
      this.cmpRef.instance.refresh.subscribe(() => this.refresh()),
      this.cmpRef.instance.close.subscribe(() => this.detach()),
      this.cmpRef.instance.skip.subscribe(() => this.detach())
    );

    // إلحاق للـ DOM
    this.appRef.attachView(this.cmpRef.hostView);
    this.doc?.body.appendChild(this.cmpRef.location.nativeElement);

    if (mode === 'blocking') this.setBodyScroll(true);

    // فوكس أولي
    setTimeout(() => {
      const host = this.cmpRef?.location?.nativeElement as HTMLElement | null;
      if (!host) return;
      const focusable = host.querySelector<HTMLElement>(
        '.cpp-btn.cpp-btn-primary, .cpp-btn, button, [tabindex]:not([tabindex="-1"])'
      );
      focusable?.focus();
    }, 0);
  }

  private setState(partial: Partial<CompleteProfilePromptComponent>) {
    if (!this.cmpRef) return;
    Object.assign(this.cmpRef.instance, partial);
    this.cmpRef.changeDetectorRef.detectChanges();
  }

  private clearWatchdog() {
    if (this.loadingWatchdog) {
      clearTimeout(this.loadingWatchdog);
      this.loadingWatchdog = null;
    }
  }

  private detach() {
    // أوقف أي اشتراك طلب جارٍ
    this.completenessSub?.unsubscribe();
    this.completenessSub = null;

    // حرّر اشتراكات UI
    this.uiSubs.forEach(s => s?.unsubscribe());
    this.uiSubs = [];

    if (!this.cmpRef) return;

    if (this.cmpRef.instance.mode === 'blocking') this.setBodyScroll(false);

    this.appRef.detachView(this.cmpRef.hostView);
    this.cmpRef.destroy();
    this.cmpRef = null;
  }

  private teardown() {
    this.clearWatchdog();
    this.detach();
    this.pushToStore?.({ loading: false });
  }

  // ======= API + مزامنة UI/Store =======
  private refresh() {
    // UI + Store: بدأ التحميل
    this.setState({ loading: true, error: null });
    this.pushToStore({ loading: true, error: null });

    // حارس مهلة الواجهة
    this.clearWatchdog();
    this.loadingWatchdog = setTimeout(() => {
      if (!this.cmpRef) return; // انغلق المودال
      const msg = 'انقطع الاتصال. حاول مجددًا.';
      this.setState({ loading: false, error: msg });
      this.pushToStore({ loading: false, error: msg, canApply: false });
    }, 10000);

    // ألغِ أي طلب سابق
    this.completenessSub?.unsubscribe();

    this.completenessSub = this.api.getCompleteness()
      .pipe(
        timeout(12000),
        catchError((e: unknown) => {
          if (e instanceof HttpErrorResponse && e.status === 401) {
            const returnUrl = this.router.url || '/';
            this.router.navigate(['/login'], { queryParams: { returnUrl } });
            return of({ __auth__: true });
          }
          const msg = this.completenessError(e);
          return of({ percent: 0, missing: [], canApply: false, __error__: msg });
        }),
        finalize(() => {
          this.clearWatchdog();
          this.pushToStore({ loading: false });
          this.setState({ loading: false });
        })
      )
      .subscribe((raw: unknown) => {
        const data = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
        // معالجة فروع خاصة
        if (data['__auth__']) {
          this.pushToStore({ canApply: false });
          this.detach();
          return;
        }

        // إن كانت استجابة خطأ مُغلّفة
        if (data['__error__']) {
          const msg = String(data['__error__']);
          this.pushToStore({
            percent: Number(data['percent'] ?? 0),
            missing: Array.isArray(data['missing']) ? data['missing'].filter((item: unknown): item is string => typeof item === 'string') : [],
            canApply: false,
            error: msg,
          });
          this.setState({ error: msg });
          return;
        }

        const dto = this.isCompletenessDto(data) ? data : {
          percent: Number(data['percent'] ?? 0),
          missing: Array.isArray(data['missing']) ? data['missing'].filter((item: unknown): item is string => typeof item === 'string') : [],
          canApply: !!data['canApply']
        };

        const can = this.effectiveCanApply(dto);

        // تحديث الستور دائمًا
        this.pushToStore({
          percent: dto.percent,
          missing: dto.missing,
          canApply: can,
          error: null,
        });

        // UI
        if (can) {
          this.detach(); // مكتمل → أغلق
        } else if (this.cmpRef) {
          this.setState({
            error: null,
            percent: dto.percent,
            missing: dto.missing,
          });
        }
      });
  }

  // ======= واجهات عامة =======

  /** يحجب الصفحة حتى يصبح الاكتمال فعليًا (blocking) */
  blockHomeUntilComplete() {
    this.attach('blocking');
    this.setState({ loading: true, error: null, percent: 0, missing: [] });
    this.pushToStore({ loading: true, error: null, percent: 0, missing: [], canApply: false });
    this.refresh();
  }

  /** بطاقة عائمة غير حاجبة – تُغلق تلقائيًا عند الاكتمال */
  showFloatingUntilComplete() {
    this.attach('floating');
    this.setState({ loading: true, error: null, percent: 0, missing: [] });
    this.pushToStore({ loading: true, error: null, percent: 0, missing: [], canApply: false });
    this.refresh();
  }

  /**
   * يستخدم عند محاولة التقديم: يعيد true إذا مكتمل فعليًا،
   * وإلا يفتح مودال/إنلاين ويعيد false.
   * inline=true: حوار مركزي قابل للإغلاق. false: مودال حاجب.
   */
  async ensureCompleteOrPrompt(inline = true): Promise<boolean> {
    this.pushToStore({ loading: true, error: null });

    return new Promise<boolean>((resolve) => {
      // ألغِ طلب سابق
      this.completenessSub?.unsubscribe();

      this.completenessSub = this.api.getCompleteness()
        .pipe(
          timeout(12000),
          catchError((e: unknown) => {
            if (e instanceof HttpErrorResponse && e.status === 401) {
              const returnUrl = this.router.url || '/';
              this.router.navigate(['/login'], { queryParams: { returnUrl } });
              return of({ __auth__: true });
            }
            const msg = this.completenessError(e);
            return of({ percent: 0, missing: [], canApply: false, __error__: msg });
          }),
          finalize(() => {
            this.pushToStore({ loading: false });
          })
        )
        .subscribe((raw: unknown) => {
        const data = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
          if (data['__auth__']) {
            this.pushToStore({ canApply: false });
            resolve(false);
            return;
          }

          if (data['__error__']) {
            const percent = Number(data['percent'] ?? 0);
            const missing = Array.isArray(data['missing']) ? data['missing'].filter((item: unknown): item is string => typeof item === 'string') : [];
            const err = String(data['__error__']);

            this.pushToStore({ loading: false, error: err, percent, missing, canApply: false });

            this.attach(inline ? 'inline' : 'blocking');
            this.setState({
              loading: false,
              error: err,
              percent,
              missing,
              ...(inline ? { allowSkip: true } : { allowSkip: false }),
            });
            resolve(false);
            return;
          }

          const dto = this.isCompletenessDto(data) ? data : {
            percent: Number(data['percent'] ?? 0),
            missing: Array.isArray(data['missing']) ? data['missing'].filter((item: unknown): item is string => typeof item === 'string') : [],
            canApply: !!data['canApply']
          };

          const can = this.effectiveCanApply(dto);

          const snapshot = {
            loading: false,
            error: null as string | null,
            percent: dto.percent,
            missing: dto.missing,
            canApply: can,
          };
          this.pushToStore(snapshot);

          if (can) {
            resolve(true);
            return;
          }

          // غير مكتمل → أعرض المودال حسب السيناريو
          this.attach(inline ? 'inline' : 'blocking');
          this.setState({
            loading: false,
            error: null,
            percent: snapshot.percent,
            missing: snapshot.missing,
            ...(inline ? { allowSkip: true } : { allowSkip: false }),
          });
          resolve(false);
        });
    });
  }
}
