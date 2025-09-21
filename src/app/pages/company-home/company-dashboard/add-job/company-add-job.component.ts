/* eslint-disable @typescript-eslint/no-inferrable-types */
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  FormBuilder, FormGroup, Validators, FormArray,
  ReactiveFormsModule, FormsModule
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
  JobSkillInputDto,
  mapEdu, mapExp, mapJobType, mapStatus,
  NamedId
} from './add-job.model';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';

// ✅ مساعد لالتقاط بارام من أي مستوى أب في شجرة الراوتر
function getParamDeep(route: ActivatedRoute, key: string): string | null {
  let r: ActivatedRoute | null = route;
  while (r) { const val = r.snapshot.paramMap.get(key); if (val) return val; r = r.parent; }
  return null;
}

@Component({
  selector: 'app-company-add-job',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './company-add-job.component.html',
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

  // ===== Form =====
  jobForm: FormGroup = this.fb.group({
    title: ['', Validators.required],
    salaryMin: [''],
    salaryMax: [''],
    jobDeadline: [''], // YYYY-MM-DD مناسب للـ .NET
    languagesRequired: [''],
    locationCity: [''],
    locationState: [''],
    locationCountry: [''],

    isRemote: [false],
    experienceLevel: ['أي'],       // عربي في الواجهة
    benefits: [''],
    description: ['', Validators.required],

    jobType: ['', Validators.required], // عربي
    jobStatus: ['مفتوحة'],              // عربي
    educationLevel: ['', Validators.required], // عربي

    // مهارات كـ نصوص (FormArray<string>) — نعمل لها ensure قبل الإرسال
    skills: this.fb.array<string>([]),
  });

  // ===== بيانات القوائم =====
  countries = ['سوريا', 'تركيا', 'السعودية', 'الإمارات'];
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

  ngOnInit(): void {
    // ✅ companyId من أي مستوى أب (لأننا داخل /company/:id/dashboard/jobs/add)
    const idFromParents = Number(getParamDeep(this.route, 'id') ?? 0);
    const saved = this.auth.getPrimaryCompanyId() ?? 0;
    this.companyId = idFromParents || saved || 0;

    // سطر مهارة ابتدائي
    this.addSkill();
  }

  // ===== Skills UI =====
  addSkill(): void { this.skills.push(this.fb.control('')); }
  removeSkill(i: number): void { this.skills.removeAt(i); }

  // ===== Categories UI =====
  addCategoryFromInput(): void {
    const name = (this.categoryInput || '').trim();
    if (!name) return;
    const exists = this.categoryNames.some(n => n.toLowerCase() === name.toLowerCase());
    if (!exists) this.categoryNames.push(name);
    this.categoryInput = '';
  }
  removeCategoryAt(i: number): void { this.categoryNames.splice(i, 1); }

  // ===== Helpers =====
  private toEn(lookup: Record<string, string>, ar: string): string {
    return lookup[ar] ?? ar;
  }
  private navigateToControlPanel(): void {
    this.router.navigate(['/company', this.companyId, 'dashboard', 'control-panel'], { replaceUrl: true });
  }

  private buildPayload(skillIds: NamedId[], catIds: NamedId[]): CreateJobRequestDto {
    const v = this.jobForm.value;
    return {
      title: (v.title || '').trim(),
      salaryMin: v.salaryMin || null,
      salaryMax: v.salaryMax || null,
      jobDeadline: v.jobDeadline || null, // "YYYY-MM-DD"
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
      skills: (skillIds || []).map(s => ({
        skillId: s.id,
        requiredProficiency: 60,
        isMandatory: false,
      } as JobSkillInputDto)),
      categoryId: (catIds || []).map(c => c.id),
    };
  }

  // ===== Submit =====
  submitForm(): void {
    this.statusMsg = null;
    this.errorMsg = null;

    if (!this.companyId) {
      this.errorMsg = 'لم يتم تحديد الشركة.';
      this.notify.error('لم يتم تحديد الشركة.');
      return;
    }
    if (this.jobForm.invalid) {
      this.jobForm.markAllAsTouched();
      this.errorMsg = 'تحقق من الحقول الإلزامية.';
      this.notify.error('تحقق من الحقول الإلزامية.');
      return;
    }

    this.submitting = true;

    // 1) جهّز أسماء المهارات والتصنيفات
    const rawSkillNames = (this.skills.value as string[])
      .map(s => (s || '').trim())
      .filter(Boolean);

    const rawCategoryNames = this.categoryNames
      .map(c => (c || '').trim())
      .filter(Boolean);

    // 2) نضمن IDs عبر الخدمات (ensure)
    const cats$   = rawCategoryNames.length ? this.categoryApi.ensure(rawCategoryNames) : of<NamedId[]>([]);
    const skills$ = rawSkillNames.length    ? this.skillApi.ensure(rawSkillNames)     : of<NamedId[]>([]);

    forkJoin({ cats: cats$, skills: skills$ })
      .pipe(
        // 3) ابنِ الـ payload ثم نادِ API
        switchMap(({ cats, skills }) => {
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

        // Toast + رجوع لـ control-panel داخل الداشبورد
        this.notify.success('تم إنشاء الوظيفة بنجاح.');
        this.statusMsg = 'تم إنشاء الوظيفة بنجاح.';
        this.navigateToControlPanel();
      });
  }

  // ===== Cancel =====
  onCancel(event?: Event): void {
    event?.preventDefault(); // منع reset افتراضي إن وجد
    this.navigateToControlPanel();
  }
}
