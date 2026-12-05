import { SpinnerComponent } from 'libs/shared/ui/feedback/spinner.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { CustomSelectComponent } from 'libs/shared/ui/drop-down/app-custom-select.component';
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-non-null-assertion */

import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import {
  FormBuilder, FormGroup, Validators, FormArray,
  ReactiveFormsModule, FormsModule, AbstractControl, ValidationErrors
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { of, forkJoin } from 'rxjs';
import { catchError, finalize, switchMap } from 'rxjs/operators';

import { AuthService } from 'libs/data-access/auth/auth.service';
import { JobApiService } from 'src/app/services/job-api.service';
import { SkillApiService } from 'src/app/services/skill-api.service';
import { JobCategoryApiService } from 'src/app/services/job-category-api.service';
import {
  CreateJobRequestDto,
  JobSkillInputDto,} from '../../../../../models/jobs.model';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';
import { mapEdu, mapExp, mapJobType, mapStatus, NamedId } from 'src/app/models/shared.model';

function getParamDeep(route: ActivatedRoute, key: string): string | null {
  let r: ActivatedRoute | null = route;
  while (r) { const v = r.snapshot.paramMap.get(key); if (v) return v; r = r.parent; }
  return null;
}

// ===== Validators مخصصة =====
function salaryRangeValidator(group: AbstractControl): ValidationErrors | null {
  const minRaw = group.get('salaryMin')?.value;
  const maxRaw = group.get('salaryMax')?.value;
  if (minRaw === '' || maxRaw === '' || minRaw == null || maxRaw == null) return null; // سيغطيها required
  const min = Number(minRaw);
  const max = Number(maxRaw);
  if (Number.isNaN(min) || Number.isNaN(max)) return null;
  return min <= max ? null : { salaryRange: true };
}

/** يتأكد أن هناك مهارة واحدة على الأقل باسم غير فارغ */
function atLeastOneSkillValidator(arr: AbstractControl): ValidationErrors | null {
  const fa = arr as FormArray;
  const hasOne = fa.controls.some(c => {
    const name = (c.get('name')?.value ?? '').toString().trim();
    return name.length > 0;
  });
  return hasOne ? null : { noSkill: true };
}

@Component({
  selector: 'app-company-add-job',
  standalone: true,
  imports: [SpinnerComponent, IconComponent, CustomSelectComponent,CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './company-add-job.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./company-add-job.component.scss'],
})
export class CompanyAddJobComponent implements OnInit {
  // ===== DI =====
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);
  private jobApi = inject(JobApiService);
  private skillApi = inject(SkillApiService);
  private categoryApi = inject(JobCategoryApiService);
  private notify = inject(NotificationService);

  // لتفعيل رسائل الأخطاء الحقلية عند الإرسال
  submitted = false;

  // ===== Form =====
  jobForm: FormGroup = this.fb.group({
    title: ['', Validators.required],
    salaryMin: ['', Validators.required],
    salaryMax: ['', Validators.required],
    jobDeadline: ['', Validators.required],          // YYYY-MM-DD
    languagesRequired: ['', Validators.required],
    locationCity: ['', Validators.required],
    locationState: ['', Validators.required],
    locationCountry: ['', Validators.required],

    isRemote: [false],                                // غير إلزامي
    experienceLevel: ['', Validators.required],
    benefits: [''],                                   // اختياري
    description: [''],                                // اختياري

    jobType: ['', Validators.required],
    jobStatus: ['مفتوحة', Validators.required],
    educationLevel: ['', Validators.required],

    // يبدأ بسطر واحد — مع Validator يفرض وجود مهارة واحدة على الأقل
    skills: new FormArray([ /* سيُستبدل في الـ ctor below */ ], { validators: atLeastOneSkillValidator }),
  }, { validators: salaryRangeValidator });

  // ===== بيانات القوائم =====
  countries = ['سوريا', 'تركيا', 'السعودية', 'الإمارات'];

  readonly SYRIA_GOVERNORATES = [
  'دمشق','ريف دمشق','حلب','حمص','حماة','اللاذقية','طرطوس',
  'إدلب','دير الزور','الحسكة','الرقة','درعا','السويداء','القنيطرة'
];


  jobTypes = Object.keys(mapJobType);
  jobStatuses = Object.keys(mapStatus);
  experienceLevels = Object.keys(mapExp);
  educationLevels = Object.keys(mapEdu);
  languages = ['الانجليزية', 'العربية', 'الفرنسية', 'التركية'];

  // ===== التصنيفات (chips) =====
  categoryInput = '';
  categoryNames: string[] = [];

  // ===== الحالة =====
  companyId = 0;
  submitting = false;
  statusMsg: string | null = null;
  errorMsg: string | null = null;

  // ===== Getters =====
  get skills(): FormArray { return this.jobForm.get('skills') as FormArray; }

  constructor() {
    // نضمن أن skills يبدأ بـ FormGroup (وليس FormControl نصي)
    this.skills.push(this.createSkillGroup());
  }

 ngOnInit(): void {
  const idFromParents = Number(getParamDeep(this.route, 'id') ?? 0);
  const saved = this.auth.getPrimaryCompanyId() ?? 0;
  this.companyId = idFromParents || saved || 0;

  // عند تغيير الدولة، صفّر المحافظة لتفادي بقاء قيمة قديمة غير مناسبة
  this.jobForm.get('locationCountry')?.valueChanges.subscribe(() => {
    this.jobForm.get('locationState')?.setValue('');
    // ممكن أيضًا غلق أي قوائم مفتوحة

  });
}

  // ===== Helpers UI =====
  addSkill(): void { this.skills.push(this.createSkillGroup()); }
  removeSkill(i: number): void {
    this.skills.removeAt(i);
    this.skills.updateValueAndValidity();
  }

get isSyria(): boolean {
  return (this.jobForm.get('locationCountry')?.value ?? '') === 'سوريا';
}

  addCategoryFromInput(): void {
    const name = (this.categoryInput || '').trim();
    if (!name) return;
    const exists = this.categoryNames.some(n => n.toLowerCase() === name.toLowerCase());
    if (!exists) this.categoryNames.push(name);
    this.categoryInput = '';
  }
  removeCategoryAt(i: number): void { this.categoryNames.splice(i, 1); }

  isInvalid(name: string): boolean {
    const c = this.jobForm.get(name);
    return !!c && c.invalid && (c.touched || this.submitted);
  }

  // ===== Helpers =====
  private toEn(lookup: Record<string, string>, ar: string): string {
    return lookup[ar] ?? ar;
  }
private navigateToJobs(): void {
  this.router.navigate(['/company', this.companyId, 'dashboard', 'jobs'], { replaceUrl: true });
}

  private createSkillGroup(name = '', proficiency = 60, mandatory = false) {
    return this.fb.group({
      name: [name, [Validators.required, Validators.minLength(2)]],
      requiredProficiency: [proficiency, [Validators.min(0), Validators.max(100)]],
      isMandatory: [mandatory],
    });
  }

  private buildPayload(skillIds: NamedId[], catIds: NamedId[]): CreateJobRequestDto {
    const v = this.jobForm.value;

    // نقرأ من الـ FormArray (FormGroup لكل صف)
    const skillRows = this.skills.controls.map(c => ({
      name: (c.get('name')?.value ?? '').toString().trim(),
      requiredProficiency: Number(c.get('requiredProficiency')?.value ?? 60),
      isMandatory: !!c.get('isMandatory')?.value,
    })).filter(r => r.name.length > 0);

    // خريطة اسم → id من ensure
    const idByName = new Map(skillIds.map(s => [s.name.toLowerCase(), s.id]));

    return {
      title: (v.title || '').trim(),
      salaryMin: v.salaryMin || null,
      salaryMax: v.salaryMax || null,
      JobDeadline: v.jobDeadline || null,
      languagesRequired: v.languagesRequired || null,
      locationCity: v.locationCity || null,
      locationState: v.locationState || null,
      locationCountry: v.locationCountry || null,
      isRemote: !!v.isRemote,
      experienceLevel: this.toEn(mapExp, v.experienceLevel as string),
      benefits: v.benefits || null,
      description: (v.description || '').trim(),
      jobType: this.toEn(mapJobType, v.jobType as string),
      jobStatus: this.toEn(mapStatus, v.jobStatus as string),
      educationLevel: this.toEn(mapEdu, v.educationLevel as string),

      // ← نستخدم قيم النموذج + IDs من ensure
      skills: skillRows.map(r => ({
        skillId: idByName.get(r.name.toLowerCase())!, // مضمون بعد ensure
        requiredProficiency: Number.isFinite(r.requiredProficiency) ? r.requiredProficiency : 60,
        isMandatory: r.isMandatory,
      }) as JobSkillInputDto),

      categoryId: (catIds || []).map(c => c.id),
    };
  }

  // (اختياري) زر إضافة سريعة للمزايا
  appendBenefit(text: string): void {
    const current = (this.jobForm.value.benefits || '').toString();
    const lines = current.split('\n').map((s: any) => s.trim()).filter(Boolean);
    if (!lines.includes(text)) lines.push(text);
    this.jobForm.patchValue({ benefits: lines.join('\n') });
  }

  // ===== Submit =====
  submitForm(): void {
    this.statusMsg = null;
    this.errorMsg = null;
    this.submitted = true;

    if (!this.companyId) {
      this.notify.error('لم يتم تحديد الشركة.');
      return;
    }

    // علّم النموذج أنه تم لمسه لتفعيل رسائل الأخطاء
    this.jobForm.markAllAsTouched();

    // تحقق التصنيفات: مطلوب واحد على الأقل
    const noCategories = this.categoryNames.length === 0;

    // تحققات عامة
    if (this.jobForm.invalid || noCategories) {
      if (this.jobForm.hasError('salaryRange')) {
        this.notify.error('قيمة الحد الأدنى يجب أن تكون أقل من أو تساوي الحد الأعلى.');
      } else {
        this.notify.error('يرجى تعبئة جميع الحقول الإلزامية.');
      }
      return;
    }

    this.submitting = true;

    // أسماء المهارات من الفورم (حاليًا FormGroup لكل صف)
    const rawSkillNames = this.skills.controls
      .map(c => (c.get('name')?.value ?? '').toString().trim())
      .filter(Boolean);

    const rawCategoryNames = this.categoryNames
      .map(c => (c || '').trim())
      .filter(Boolean);

    const cats$   = rawCategoryNames.length ? this.categoryApi.ensure(rawCategoryNames) : of<NamedId[]>([]);
    const skills$ = rawSkillNames.length    ? this.skillApi.ensure(rawSkillNames)     : of<NamedId[]>([]);

    forkJoin({ cats: cats$, skills: skills$ })
      .pipe(
        switchMap(({ cats, skills }) => {
          // لأن التصنيفات والمهارات مطلوبتان (على الأقل عنصر واحد)
          if (!cats?.length) throw new Error('تعذر حفظ التصنيفات. حاول مرة أخرى.');
          if (!skills?.length) throw new Error('تعذر حفظ المهارات. حاول مرة أخرى.');

          const payload = this.buildPayload(skills, cats);
          return this.jobApi.createJob(this.companyId, payload);
        }),
        catchError((err) => {
          const msg = err?.error?.message || err?.message || 'تعذر إنشاء الوظيفة.';
          this.errorMsg = msg;
          this.notify.error(msg);
          return of(null);
        }),
        finalize(() => (this.submitting = false))
      )
      .subscribe((res) => {
        if (!res) return;
        this.notify.success('تم إنشاء الوظيفة بنجاح.');
        this.navigateToJobs();
      });
  }

  // ===== Cancel =====
  onCancel(event?: Event): void {
    event?.preventDefault();
    this.navigateToJobs();
  }

  // --- ضعها داخل CompanyAddJobComponent ---






  get dwLocationCountryOptions() { return [{label:'اختر من القائمة',value:''}, ...this.countries.map(value=>({label:value,value}))]; }
  get dwLocationStateOptions() { return [{label:'اختر من القائمة',value:''}, ...this.SYRIA_GOVERNORATES.map(value=>({label:value,value}))]; }
  get dwJobTypeOptions() { return [{label:'اختر من القائمة',value:''}, ...this.jobTypes.map(value=>({label:value,value}))]; }
  get dwEducationLevelOptions() { return [{label:'اختر من القائمة',value:''}, ...this.educationLevels.map(value=>({label:value,value}))]; }
  get dwLanguagesRequiredOptions() { return [{label:'اختر من القائمة',value:''}, ...this.languages.map(value=>({label:value,value}))]; }
}
