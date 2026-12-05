import { SpinnerComponent } from 'libs/shared/ui/feedback/spinner.component';
import { SkeletonComponent } from 'libs/shared/ui/feedback/skeleton.component';
import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { CustomSelectComponent } from 'libs/shared/ui/drop-down/app-custom-select.component';
/* eslint-disable @typescript-eslint/no-non-null-assertion */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @angular-eslint/use-lifecycle-interface */
import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CompanyService } from 'src/app/services/company.service';
import {
  CompanyDetailDto,
  UpdateCompanyDto,
  CompanyRatingStatsDto,
  CompanyReviewDto,
} from 'src/app/models/company.models';
import { fileUrl } from 'src/environments/environment';
import { finalize } from 'rxjs/operators';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';

@Component({
  selector: 'app-company-profile',
  standalone: true,
  imports: [SpinnerComponent, SkeletonComponent, FeedbackComponent, IconComponent, CustomSelectComponent,CommonModule, ReactiveFormsModule],
  templateUrl: './company-profile.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./company-profile.component.scss']
})
export class CompanyProfileComponent {
  private route  = inject(ActivatedRoute);
  private api    = inject(CompanyService);
  private fb     = inject(FormBuilder);
  private router = inject(Router);
  private notify = inject(NotificationService);

  fileUrl = (path?: string | null) => fileUrl(path, 'icons/building.svg');

  companyId = Number(
    this.route.parent?.snapshot.paramMap.get('id')
    ?? this.route.snapshot.paramMap.get('id')
    ?? 0
  );

  // ===== Signals (state) =====
  readonly previewUrl = signal<string | null>(null);
  readonly loading    = signal(false);
  readonly error      = signal<string | null>(null);
  readonly company    = signal<CompanyDetailDto | null>(null);
  readonly editMode   = signal(false);

  // ⭐ التقييمات
  readonly ratingStats = signal<CompanyRatingStatsDto | null>(null);
  readonly reviews       = signal<CompanyReviewDto[]>([]);
  readonly reviewsLoading = signal(false);
  readonly reviewsError   = signal<string | null>(null);
  private reviewsPage = 1;
  private readonly reviewsPageSize = 10;
  readonly hasMoreReviews = signal(true);

  sizeOptions = ['1-10','11-50','51-200','201-500','501-1000','1000+','10000+'];

  form = this.fb.group({
    companyName: this.fb.control<string>({ value: '', disabled: true }),
    email:       this.fb.control<string>({ value: '', disabled: true }),

    industry:       this.fb.control<string>(''),
    addressCity:    this.fb.control<string>(''),
    addressState:   this.fb.control<string>(''),
    addressCountry: this.fb.control<string>(''),

    phone:     this.fb.control<string>(''),
    website:   this.fb.control<string>(''),
    logoUrl:   this.fb.control<string>(''),
    sizeRange: this.fb.control<string>(''),

    foundedYear: this.fb.control<number | null>(
      null,
      [Validators.min(1800), Validators.max(new Date().getFullYear() + 1)]
    ),

    description: this.fb.control<string>(''),
  });

  ngOnInit(){ this.load(); }

  // ===== UI actions =====
  toggleEdit(){ this.editMode.set(true); }

  cancelEdit(){
    const c = this.company(); if (!c) return;
    this.patchForm(c);
    this.editMode.set(false);
    this.previewUrl.set(null);
    this.notify.info('تم إلغاء التعديل.');
  }

  // ===== Load company + ratings + reviews =====
  load(){
    this.loading.set(true);
    this.error.set(null);

    this.api.getCompanyDetails(this.companyId)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (dto) => {
          if (!dto) {
            const msg = 'لا توجد بيانات شركة لعرضها.';
            this.error.set(msg);
            this.notify.info(msg);
            return;
          }
          this.company.set(dto);
          this.patchForm(dto);

          // ⭐ حمّل الإحصائيات والمراجعات بعد بيانات الشركة
          this.loadRatingStats();
          this.resetAndLoadReviews();
        },
        error: err => {
          const msg = err?.error?.message || 'تعذّر تحميل بيانات الشركة';
          this.error.set(msg);
          this.notify.error(msg);
        }
      });
  }

  private loadRatingStats(){
    this.api.getCompanyRatingStats(this.companyId).subscribe({
      next: (st) => this.ratingStats.set(st ?? null),
      error: () => this.ratingStats.set(null)
    });
  }

  private resetAndLoadReviews(){
    this.reviews.set([]);
    this.reviewsPage = 1;
    this.hasMoreReviews.set(true);
    this.loadMoreReviews(true);
  }

  loadMoreReviews(reset = false){
    if (this.reviewsLoading()) return;

    const page = reset ? 1 : this.reviewsPage + 1;
    this.reviewsLoading.set(true);
    this.reviewsError.set(null);

    this.api.getCompanyReviews(this.companyId, page, this.reviewsPageSize)
      .pipe(finalize(() => this.reviewsLoading.set(false)))
      .subscribe({
        next: (list) => {
          const items = list ?? [];
          if (reset) this.reviews.set(items);
          else this.reviews.update(prev => [...prev, ...items]);

          this.reviewsPage = page;
          if (items.length < this.reviewsPageSize) this.hasMoreReviews.set(false);
        },
        error: err => {
          this.reviewsError.set(err?.error?.message || 'تعذّر تحميل المراجعات');
          this.hasMoreReviews.set(false);
        }
      });
  }

  // ===== Form helpers =====
  private patchForm(c: CompanyDetailDto){
    this.form.patchValue({
      companyName: c.companyName,
      email: c.email,
      industry: c.industry ?? '',
      addressCity: c.addressCity ?? '',
      addressState: c.addressState ?? '',
      addressCountry: c.addressCountry ?? '',
      phone: c.phone ?? '',
      website: c.website ?? '',
      logoUrl: c.logoUrl ?? '',
      sizeRange: c.sizeRange ?? '',
      foundedYear: c.foundedYear ?? null,
      description: c.description ?? '',
    }, { emitEvent: false });
  }

  private emptyToNull<T extends Record<string, any>>(obj: T): T {
    const o: any = {};
    for (const k of Object.keys(obj)) {
      const v = (obj as any)[k];
      o[k] = (typeof v === 'string' && v.trim() === '') ? null : v;
    }
    return o as T;
  }

  save(){
    if (this.form.invalid) {
      this.notify.warning('تحقق من الحقول المطلوبة قبل الحفظ.');
      return;
    }

    const raw = this.form.getRawValue();
    const dto: UpdateCompanyDto = this.emptyToNull({
      industry: raw.industry!,
      addressCity: raw.addressCity!,
      addressState: raw.addressState!,
      addressCountry: raw.addressCountry!,
      phone: raw.phone!,
      website: raw.website!,
      logoUrl: raw.logoUrl!,
      sizeRange: raw.sizeRange || null,
      foundedYear: raw.foundedYear!,
      description: raw.description!,
    });

    this.loading.set(true);
    this.error.set(null);

    this.api.updateCompany(this.companyId, dto)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (updated) => {
          if (!updated) {
            const msg = 'تم الحفظ لكن لم تُرجع الواجهة بيانات محدثة.';
            this.error.set(msg);
            this.notify.info(msg);
            return;
          }
          this.company.set(updated);
          this.patchForm(updated);
          this.editMode.set(false);
          this.notify.success('تم حفظ التعديلات بنجاح.');

          // بعد الحفظ، حدّث الإحصائيات لو تغيّر الوصف/الحجم… (اختياري)
          this.loadRatingStats();
        },
        error: err => {
          const msg = err?.error?.message || 'تعذّر حفظ التعديلات';
          this.error.set(msg);
          this.notify.error(msg);
        }
      });
  }

  onLogoSelected(evt: Event){
    const input = evt.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];

    const okTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!okTypes.includes(file.type)){
      const msg = 'اختر صورة JPG/PNG/WEBP';
      this.error.set(msg);
      this.notify.error(msg);
      return;
    }
    if (file.size > 5*1024*1024){
      const msg = 'الحجم الأقصى 5MB';
      this.error.set(msg);
      this.notify.error(msg);
      return;
    }

    const url = URL.createObjectURL(file);
    this.previewUrl.set(url);

    this.loading.set(true);
    this.error.set(null);

    this.api.uploadCompanyLogo(this.companyId, file)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (updated) => {
          URL.revokeObjectURL(url);
          this.previewUrl.set(null);

          if (!updated) {
            const msg = 'تم الرفع لكن لم تُرجع الواجهة بيانات محدثة.';
            this.error.set(msg);
            this.notify.info(msg);
            return;
          }

          this.company.set(updated);
          this.form.patchValue({ logoUrl: updated.logoUrl ?? '' }, { emitEvent:false });
          this.notify.success('تم تحديث الشعار بنجاح.');
        },
        error: err => {
          const msg = err?.error?.message || 'تعذّر رفع الشعار';
          this.error.set(msg);
          this.notify.error(msg);
        }
      });
  }

  normalizeUrl(url?: string | null){
    if (!url) return '';
    if (/^https?:\/\//i.test(url)) return url;
    return 'https://' + url;
  }

  // تنقية رقم الهاتف إلى أرقام فقط + حد أقصى 9
  onPhoneInput(evt: Event) {
    const el = evt.target as HTMLInputElement;
    const digits = (el.value || '').replace(/\D+/g, '').slice(0, 9);
    el.value = digits;
    this.form.get('phone')?.setValue(digits, { emitEvent: false });
  }


  back() {
    this.router.navigate(['/company', this.companyId, 'dashboard', 'settings']);
  }
}
