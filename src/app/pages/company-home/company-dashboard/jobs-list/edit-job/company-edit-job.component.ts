import { SpinnerComponent } from 'libs/shared/ui/feedback/spinner.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { CustomSelectComponent } from 'libs/shared/ui/drop-down/app-custom-select.component';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import {
  FormBuilder, FormGroup, Validators, FormArray,
  ReactiveFormsModule, FormsModule, AbstractControl, ValidationErrors
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { of, forkJoin } from 'rxjs';
import { catchError, finalize, switchMap, tap } from 'rxjs/operators';

import { AuthService } from 'libs/data-access/auth/auth.service';
import { JobApiService } from 'src/app/services/job-api.service';
import { SkillApiService } from 'src/app/services/skill-api.service';
import { JobCategoryApiService } from 'src/app/services/job-category-api.service';
import { JobSkillInputDto, JobDetailDto, UpdateJobFullDto } from '../../../../../models/jobs.model';

import { NotificationService } from 'libs/shared/ui/notification/notification.service';
import { mapEdu, mapExp, mapJobType, mapStatus, NamedId } from 'src/app/models/shared.model';

function getParamDeep(route: ActivatedRoute, key: string): string | null {
  let r: ActivatedRoute | null = route;
  while (r) { const v = r.snapshot.paramMap.get(key); if (v) return v; r = r.parent; }
  return null;
}

// ===== Validators =====
function salaryRangeValidator(group: AbstractControl): ValidationErrors | null {
  const minRaw = group.get('salaryMin')?.value;
  const maxRaw = group.get('salaryMax')?.value;
  if (minRaw === '' || maxRaw === '' || minRaw == null || maxRaw == null) return null;
  const min = Number(minRaw);
  const max = Number(maxRaw);
  if (Number.isNaN(min) || Number.isNaN(max)) return null;
  return min <= max ? null : { salaryRange: true };
}
function atLeastOneSkillValidator(arr: AbstractControl): ValidationErrors | null {
  const fa = arr as FormArray;
  const hasOne = fa.controls.some(c => ((c.get('name')?.value ?? '') + '').trim().length > 0);
  return hasOne ? null : { noSkill: true };
}
function invert(obj: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(obj).map(([ar, en]) => [en, ar]));
}

@Component({
  selector: 'app-company-edit-job',
  standalone: true,
  imports: [SpinnerComponent, IconComponent, CustomSelectComponent,CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './company-edit-job.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./company-edit-job.component.scss'],
})
export class CompanyEditJobComponent implements OnInit {
  // ===== DI =====
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);
  private jobApi = inject(JobApiService);
  private skillApi = inject(SkillApiService);          // ⬅️ مستخدمة الآن
  private categoryApi = inject(JobCategoryApiService); // ⬅️ مستخدمة الآن
  private notify = inject(NotificationService);


  readonly SYRIA_GOVERNORATES: string[] = [
  'دمشق','ريف دمشق','حلب','حمص','حماة','اللاذقية','طرطوس',
  'إدلب','دير الزور','الحسكة','الرقة','درعا','السويداء','القنيطرة'
];

// NEW: مشتق يحدد إن كانت الدولة المختارة هي "سوريا"
get isSyria(): boolean {
  return (this.jobForm.get('locationCountry')?.value ?? '') === 'سوريا';
}
  // ===== State =====
  submitted = false;
  loading = true;
  submitting = false;

  companyId = 0;
  jobId = 0;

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

    isRemote: [false],
    experienceLevel: ['', Validators.required],
    benefits: [''],
    description: [''],

    jobType: ['', Validators.required],
    jobStatus: ['مفتوحة', Validators.required],
    educationLevel: ['', Validators.required],

    // الآن سنرسل المهارات فعلاً في الـ PUT
    skills: new FormArray([], { validators: atLeastOneSkillValidator }),
  }, { validators: salaryRangeValidator });

  // ===== Lists =====
  countries = ['سوريا', 'تركيا', 'السعودية', 'الإمارات'];
  jobTypes = Object.keys(mapJobType);
  jobStatuses = Object.keys(mapStatus);
  experienceLevels = Object.keys(mapExp);
  educationLevels = Object.keys(mapEdu);
  languages = ['الانجليزية', 'العربية', 'الفرنسية', 'التركية'];

  // ===== Categories =====
  categoryInput = '';
  categoryNames: string[] = [];

  // ===== Messages =====
  statusMsg: string | null = null;
  errorMsg: string | null = null;

  // ===== Getters =====
  get skills(): FormArray { return this.jobForm.get('skills') as FormArray; }

  // EN -> AR maps for patching
  private rev = {
    jobType: invert(mapJobType),
    status: invert(mapStatus),
    exp: invert(mapExp),
    edu: Object.fromEntries(Object.entries(mapEdu).map(([ar, en]) => [en, ar])),
  };

  ngOnInit(): void {
    const idFromParents = Number(getParamDeep(this.route, 'id') ?? 0);
    const saved = this.auth.getPrimaryCompanyId() ?? 0;
    this.companyId = idFromParents || saved || 0;

    this.jobId = Number(getParamDeep(this.route, 'jobId') ?? getParamDeep(this.route, 'jid') ?? 0);

    if (!this.companyId || !this.jobId) {
      this.loading = false;
      this.errorMsg = 'لم يتم تحديد الشركة أو الوظيفة.';
      this.notify.error(this.errorMsg);
      return;
    }

    this.loadJob();

  }

  // ===== UI helpers =====
  addSkill(): void { this.skills.push(this.createSkillGroup()); }
  removeSkill(i: number): void { this.skills.removeAt(i); this.skills.updateValueAndValidity(); }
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
  private toEn(lookup: Record<string, string>, ar: string): string { return lookup[ar] ?? ar; }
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

  // ===== Patch form from API =====
  private patchFormFromDetail(d: JobDetailDto) {
const jobTypeAR = this.rev.jobType[d.jobType] ?? d.jobType;
  const statusAR  = this.rev.status[d.jobStatus] ?? d.jobStatus;
  const expAR     = this.rev.exp[d.experienceLevel] ?? d.experienceLevel;
  const eduAR     = this.rev.edu[d.educationLevel] ?? d.educationLevel;

  const rawDeadline = (d as any).JobDeadline ?? (d as any).jobDeadline ?? '';
  const dateOnly = this.toDateInput(rawDeadline); // 👈

  this.jobForm.patchValue({
    title: d.title ?? '',
    salaryMin: d.salaryMin ?? '',
    salaryMax: d.salaryMax ?? '',
    jobDeadline: dateOnly,                          // 👈 صار yyyy-MM-dd
    languagesRequired: d.languagesRequired ?? '',
    locationCity: d.locationCity ?? '',
    locationState: d.locationState ?? '',
    locationCountry: d.locationCountry ?? '',
    isRemote: !!d.isRemote,
    experienceLevel: expAR ?? '',
    benefits: d.benefits ?? '',
    description: d.description ?? '',
    jobType: jobTypeAR ?? '',
    jobStatus: statusAR ?? '',
    educationLevel: eduAR ?? '',
  });

    // Categories
    this.categoryNames = [...(d.categories ?? [])];

    // Skills
    this.skills.clear();
    const skillNames = (d.skills ?? []);
    if (skillNames.length) skillNames.forEach(n => this.skills.push(this.createSkillGroup(n, 60, false)));
    else this.skills.push(this.createSkillGroup());

    this.jobForm.markAsPristine();
    this.jobForm.markAsUntouched();
    this.submitted = false;
  }

  // ===== Load job =====
  private loadJob() {
    this.loading = true;
    this.errorMsg = null;

    this.jobApi.getJobById(this.jobId)
      .pipe(
        tap((res) => this.patchFormFromDetail(res)),
        catchError(err => {
          const msg = err?.error?.message || err?.message || 'تعذر تحميل بيانات الوظيفة.';
          this.notify.error(msg);
          this.errorMsg = msg;
          return of(null);
        }),
        finalize(() => this.loading = false)
      )
      .subscribe();
  }

  // ===== Build FULL Update payload (with skills & categories) =====
  private buildUpdatePayload(skillIds: NamedId[], catIds: NamedId[]): UpdateJobFullDto {
    const v = this.jobForm.value;

    // من الـ FormArray (FormGroup لكل صف)
    const skillRows = this.skills.controls.map(c => ({
      name: (c.get('name')?.value ?? '').toString().trim(),
      requiredProficiency: Number(c.get('requiredProficiency')?.value ?? 60),
      isMandatory: !!c.get('isMandatory')?.value,
    })).filter(r => r.name.length > 0);

    // map: name -> id
    const idByName = new Map(skillIds.map(s => [s.name.toLowerCase(), s.id]));

    const payload: UpdateJobFullDto = {
      jobId: this.jobId,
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

      // علاقات
      skills: skillRows.map(r => ({
        skillId: idByName.get(r.name.toLowerCase())!, // مضمون بعد ensure
        requiredProficiency: Number.isFinite(r.requiredProficiency) ? r.requiredProficiency : 60,
        isMandatory: r.isMandatory,
      }) as JobSkillInputDto),
      categoryId: (catIds || []).map(c => c.id),
    };

    return payload;
  }

  // ===== Submit =====
  submitForm(): void {
    this.statusMsg = null;
    this.errorMsg = null;
    this.submitted = true;

    if (!this.companyId || !this.jobId) {
      this.notify.error('لم يتم تحديد الشركة أو الوظيفة.');
      return;
    }

    this.jobForm.markAllAsTouched();

    // الآن نلزم وجود تصنيف واحد على الأقل
    const noCategories = this.categoryNames.length === 0;

    if (this.jobForm.invalid || noCategories) {
      if (this.jobForm.hasError('salaryRange')) {
        this.notify.error('قيمة الحد الأدنى يجب أن تكون أقل من أو تساوي الحد الأعلى.');
      } else if (noCategories) {
        this.notify.error('أضف تصنيفًا واحدًا على الأقل.');
      } else {
        this.notify.error('يرجى تعبئة جميع الحقول الإلزامية.');
      }
      return;
    }

    this.submitting = true;

    // أسماء من النموذج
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
          if (!cats?.length) throw new Error('تعذر حفظ التصنيفات. حاول مرة أخرى.');
          if (!skills?.length) throw new Error('تعذر حفظ المهارات. حاول مرة مرة أخرى.');

          const payload = this.buildUpdatePayload(skills, cats);
          return this.jobApi.updateJob(this.jobId, payload);
        }),
        catchError((err) => {
          const msg = err?.error?.message || err?.message || 'تعذر تحديث الوظيفة.';
          this.errorMsg = msg;
          this.notify.error(msg);
          return of(null);
        }),
        finalize(() => (this.submitting = false))
      )
      .subscribe((res) => {
        if (res === null) return;
        this.notify.success('تم حفظ التعديلات بنجاح.');
        this.navigateToJobs();
      });
  }

  // ===== Cancel =====
  onCancel(event?: Event): void {
    event?.preventDefault();
    this.navigateToJobs();
  }

  // ===== Dropdown helpers =====


  private toDateInput(raw: any): string {
  if (!raw) return '';
  const s = String(raw).trim();

  // جاهزة أصلاً
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  // ISO أو "yyyy-MM-dd HH:mm:ss" → خذ الجزء الأول فقط
  const t = s.indexOf('T');
  if (t > 0) return s.slice(0, t);
  if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(s)) return s.slice(0, 10);

  // محاولة أخيرة عبر كائن Date (ننتبه للـ timezone)
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  return '';
}


  get dwLocationCountryOptions() { return [{label:'اختر من القائمة',value:''}, ...this.countries.map(value=>({label:value,value}))]; }
  get dwLocationStateOptions() { return [{label:'اختر من القائمة',value:''}, ...this.SYRIA_GOVERNORATES.map(value=>({label:value,value}))]; }
  get dwJobTypeOptions() { return [{label:'اختر من القائمة',value:''}, ...this.jobTypes.map(value=>({label:value,value}))]; }
  get dwEducationLevelOptions() { return [{label:'اختر من القائمة',value:''}, ...this.educationLevels.map(value=>({label:value,value}))]; }
  get dwLanguagesRequiredOptions() { return [{label:'اختر من القائمة',value:''}, ...this.languages.map(value=>({label:value,value}))]; }
}
