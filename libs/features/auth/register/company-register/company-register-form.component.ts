import { SpinnerComponent } from 'libs/shared/ui/feedback/spinner.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
/* eslint-disable @typescript-eslint/no-unused-expressions */
import { Component, computed, inject, signal, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import {
  FormBuilder, FormControl, FormGroup, ReactiveFormsModule,
  Validators, AbstractControl, ValidationErrors
} from '@angular/forms';
import { Router } from '@angular/router';
import { NotificationService } from '../../../../shared/ui/notification';
import { AuthService } from '../../../../data-access/auth/auth.service';
import { CustomSelectComponent } from 'libs/shared/ui/drop-down/app-custom-select.component';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-company-register-form',
  standalone: true,
  imports: [SpinnerComponent, IconComponent, CommonModule, ReactiveFormsModule, CustomSelectComponent],
  templateUrl: './company-register-form.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./company-register-form.component.scss'],
})
export class CompanyRegisterFormComponent implements OnInit, OnDestroy {
  private fb       = inject(FormBuilder);
  private router   = inject(Router);
  private location = inject(Location);
  private auth     = inject(AuthService);
  private notify   = inject(NotificationService);

  private subs = new Subscription();

  showPassword = false;
  showConfirmPassword = false;

  #loading = signal(false);
  loading = computed(() => this.#loading());

  step = 1;

  // ---------- القوائم ----------
  readonly COUNTRIES: string[] = ['سوريا', 'تركيا', 'السعودية', 'الإمارات'];
  readonly SIZE_RANGES: string[] = [
    '1-10', '11-50', '51-200', '201-500', '501-1000', '1000+', '10000+'
  ];
  readonly SYRIA_GOVERNORATES: string[] = [
    'دمشق', 'ريف دمشق', 'حلب', 'حمص', 'حماة', 'اللاذقية', 'طرطوس',
    'إدلب', 'دير الزور', 'الحسكة', 'الرقة', 'درعا', 'السويداء', 'القنيطرة'
  ];
  readonly INDUSTRIES: string[] = [
    'ذكاء اصطناعي', 'تصميم', 'تحليل بيانات', 'شبكات',
    'مطاعم', 'تجارة إلكترونية', 'تعليم', 'صحة'
  ];

  // ---------- النموذج ----------
  form: FormGroup = this.fb.group(
    {
      // الخطوة 1
      fullName: ['', [Validators.required, Validators.minLength(10)]],
      email: ['', [Validators.required, Validators.email, gmailDomainValidator()]],
      nationalId: ['', [Validators.required, Validators.pattern(/^\d{10,}$/)]],
      password: ['', [
        Validators.required,
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/),
      ]],
      confirmPassword: ['', [Validators.required]],

      // الخطوة 2
      companyName: ['', [Validators.required, Validators.minLength(2)]],
      industry: ['', [Validators.required]],
      country: ['', [Validators.required]],
      sizeRange: ['', [Validators.required]],
      city: ['', [Validators.required]],
      state: [{ value: '', disabled: true }, [Validators.required]],
      website: ['', [
        Validators.required,
        Validators.pattern(/^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/[^\s]*)?$/i),
      ]],
      phoneCountry: ['+963', [Validators.required]],
      phoneNumber: ['', [Validators.required, Validators.pattern(/^\d{8,10}$/)]],
    },
    { validators: [passwordsMatchValidator('password', 'confirmPassword')] }
  );

  // ---------- Getters ----------
  get fullNameCtrl()     { return this.form.get('fullName') as FormControl; }
  get emailCtrl()        { return this.form.get('email') as FormControl; }
  get nationalIdCtrl()   { return this.form.get('nationalId') as FormControl; }
  get passwordCtrl()     { return this.form.get('password') as FormControl; }
  get confirmCtrl()      { return this.form.get('confirmPassword') as FormControl; }

  get companyNameCtrl()  { return this.form.get('companyName') as FormControl; }
  get industryCtrl()     { return this.form.get('industry') as FormControl; }
  get countryCtrl()      { return this.form.get('country') as FormControl; }
  get sizeRangeCtrl()    { return this.form.get('sizeRange') as FormControl; }
  get cityCtrl()         { return this.form.get('city') as FormControl; }
  get stateCtrl()        { return this.form.get('state') as FormControl; }
  get websiteCtrl()      { return this.form.get('website') as FormControl; }
  get phoneCountryCtrl() { return this.form.get('phoneCountry') as FormControl; }
  get phoneNumberCtrl()  { return this.form.get('phoneNumber') as FormControl; }

  // ---------- حالة الخطوة 1 ----------
  get step1Valid() {
    return (
      this.fullNameCtrl.valid &&
      this.emailCtrl.valid &&
      this.nationalIdCtrl.valid &&
      this.passwordCtrl.valid &&
      this.confirmCtrl.valid &&
      !this.form.hasError('passwordMismatch')
    );
  }

  // ---------- منطق البلد/المحافظة ----------
  get isSyria(): boolean {
    return (this.countryCtrl.value ?? '') === 'سوريا';
  }

  get governorateOptions(): string[] {
    return this.isSyria ? this.SYRIA_GOVERNORATES : [];
  }

  ngOnInit(): void {
    // فعّل/عطّل المحافظة تلقائياً مع تنظيف القيم التابعة
    this.subs.add(
      this.countryCtrl.valueChanges.subscribe((val) => {
        const isSy = val === 'سوريا';
        if (isSy) {
          this.stateCtrl.enable({ emitEvent: false });
        } else {
          this.stateCtrl.reset('', { emitEvent: false });
          this.stateCtrl.disable({ emitEvent: false });
        }
        this.cityCtrl.setValue('', { emitEvent: false });
      })
    );

    // بدايةً: طبّق المنطق على القيمة الابتدائية (إن وُجدت)
    const initialCountry = this.countryCtrl.value;
    if (initialCountry !== 'سوريا') {
      this.stateCtrl.disable({ emitEvent: false });
    }
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  // ---------- أدوات واجهة ----------
  onPhoneInput(e: Event) {
    const input = e.target as HTMLInputElement;
    const digits = input.value.replace(/\D+/g, '').slice(0, 10);
    if (digits !== input.value) {
      input.value = digits;
    }
    this.phoneNumberCtrl.setValue(digits, { emitEvent: false });
  }

  togglePasswordVisibility()        { this.showPassword = !this.showPassword; }
  toggleConfirmPasswordVisibility() { this.showConfirmPassword = !this.showConfirmPassword; }

  next() { this.form.markAllAsTouched(); if (this.step1Valid) this.step = 2; }
  prev() { this.step = 1; }
  goBack() { this.location.back(); }

  // ---------- إرسال ----------
  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const payload = {
      fullName:        this.fullNameCtrl.value,
      email:           this.emailCtrl.value,
      nationalNumber:  this.nationalIdCtrl.value,
      password:        this.passwordCtrl.value,
      companyName:     this.companyNameCtrl.value,
      industry:        this.industryCtrl.value,
      city:            this.cityCtrl.value,
      state:           this.stateCtrl.value,
      country:         this.countryCtrl.value,
      website:         this.websiteCtrl.value,
      sizeRange:       this.sizeRangeCtrl.value,
      // phone: `${this.phoneCountryCtrl.value}${this.phoneNumberCtrl.value}`,
    };

    this.#loading.set(true);
    this.auth.registerCompany(payload).subscribe({
      next: () => {
        this.#loading.set(false);
        (this.notify as any).successCenter
          ? (this.notify as any).successCenter('تم إنشاء حساب الشركة بنجاح')
          : this.notify.success('تم إنشاء حساب الشركة بنجاح', 'نجاح', { positionClass: 'toast-top-center' });
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.#loading.set(false);
        const msg = err?.error?.message || err?.error?.error || err?.message || 'حدث خطأ غير متوقع أثناء إنشاء الحساب.';
        this.notify.error(msg, 'خطأ');
      }
    });
  }
}

/* مطابقة كلمتي المرور */
export function passwordsMatchValidator(passwordKey: string, confirmKey: string) {
  return (group: AbstractControl): ValidationErrors | null => {
    const form = group as FormGroup;
    const pass = form.get(passwordKey)?.value;
    const conf = form.get(confirmKey)?.value;
    if (!pass || !conf) return null;

    const mismatch = pass !== conf;
    const confirmCtrl = form.get(confirmKey);
    if (mismatch) {
      confirmCtrl?.setErrors({ ...(confirmCtrl.errors || {}), passwordMismatch: true });
      return { passwordMismatch: true };
    } else {
      if (confirmCtrl?.errors) {
        const { passwordMismatch, ...rest } = confirmCtrl.errors;
        confirmCtrl.setErrors(Object.keys(rest).length ? rest : null);
      }
      return null;
    }
  };
}

/* السماح فقط بدومين gmail.com (حسب منطقك الحالي) */
function gmailDomainValidator() {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = (control.value ?? '') as string;
    if (!val) return null;
    const at = val.lastIndexOf('@');
    if (at === -1) return null;
    const domain = val.slice(at + 1).toLowerCase();
    return domain === 'gmail.com' ? null : { domain: true };
  };
}
