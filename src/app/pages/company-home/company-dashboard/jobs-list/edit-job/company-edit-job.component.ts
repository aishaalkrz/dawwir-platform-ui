import { Component, inject } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';
import { JobApiService } from 'src/app/services/job-api.service';
import { JobDetailDto, JobSkillInputDto, UpdateJobRequestDto } from '../job-list.model';
import { CommonModule, DecimalPipe } from '@angular/common';
function getParamDeep(route: ActivatedRoute, key: string): string | null {
  let r: ActivatedRoute | null = route;
  while (r) { const v = r.snapshot.paramMap.get(key); if (v) return v; r = r.parent; }
  return null;
}
@Component({
  selector: 'app-company-edit-job.component',
  imports: [DecimalPipe ,CommonModule ,ReactiveFormsModule],
  templateUrl: './company-edit-job.component.html',
  styleUrl: './company-edit-job.component.scss',
})
export class CompanyEditJobComponent { 
  
  private fb     = inject(FormBuilder);
  private route  = inject(ActivatedRoute);
  private router = inject(Router);
  private api    = inject(JobApiService);
  private notify = inject(NotificationService);

  // ids
  companyId = Number(getParamDeep(this.route, 'id') ?? 0);
  jobId     = Number(this.route.snapshot.paramMap.get('jobId') ?? 0);

  // رسائل الحالة
  errorMsg = '';
  statusMsg = '';

  // حالة إرسال
  submitting = false;
  submitted  = false;

  // نفس نموذج الإضافة بالضبط
jobForm = this.fb.group({
  title:             this.fb.control<string>('', { validators: Validators.required }),
  salaryMin:         this.fb.control<number | null>(null, { validators: Validators.required }),
  salaryMax:         this.fb.control<number | null>(null, { validators: Validators.required }),
  jobDeadline:       this.fb.control<string | null>(null, { validators: Validators.required }),
  languagesRequired: this.fb.control<string>('', { validators: Validators.required }),
  locationCity:      this.fb.control<string>('', { validators: Validators.required }),
  locationState:     this.fb.control<string>('', { validators: Validators.required }),
  locationCountry:   this.fb.control<string>('', { validators: Validators.required }),
  isRemote:          this.fb.control<boolean>(false),
  experienceLevel:   this.fb.control<string>('Any', { validators: Validators.required }),
  jobType:           this.fb.control<string>('Full-Time', { validators: Validators.required }),
  jobStatus:         this.fb.control<string>('Open', { validators: Validators.required }),
  educationLevel:    this.fb.control<string>('', { validators: Validators.required }),
  description:       this.fb.control<string>(''),
  benefits:          this.fb.control<string>(''),

  skills: this.fb.array([]),
  categoryNames: this.fb.control<string[]>([]),
}, { validators: [salaryRangeValidator] });


  get skills(): FormArray { return this.jobForm.get('skills') as FormArray; }
  addSkill() {
    this.skills.push(this.fb.group({
      name: [''],
      requiredProficiency: [60],
      isMandatory: [false],
    }));
  }
  removeSkill(i: number) { this.skills.removeAt(i); }

  // ============ تحميل البيانات ============
  ngOnInit(): void { this.load(); }

  private toFormDate(d: string | null | undefined): string {
    // يقبل ISO أو "YYYY-MM-DD" ويعيد "YYYY-MM-DD" لعنصر <input type="date">
    if (!d) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
    const dd = new Date(d);
    const y = dd.getFullYear();
    const m = String(dd.getMonth()+1).padStart(2,'0');
    const day = String(dd.getDate()).padStart(2,'0');
    return `${y}-${m}-${day}`;
  }

  private toApiDate(d: string | null | undefined): string | null {
    return d ? d : null; // input=date يرسل "YYYY-MM-DD" كافية للـ .NET
  }

  load() {
    this.errorMsg = '';
    this.api.getJobById(this.jobId).subscribe({
      next: (dto: JobDetailDto) => {
        // تعبئة الفورم
        this.jobForm.patchValue({
          title: dto.title,
          salaryMin: dto.salaryMin ?? null,
          salaryMax: dto.salaryMax ?? null,
          jobDeadline: this.toFormDate((dto as any).JobDeadline ?? (dto as any).jobDeadline ?? null),
          languagesRequired: dto.languagesRequired ?? '',
          locationCity: dto.locationCity ?? '',
          locationState: dto.locationState ?? '',
          locationCountry: dto.locationCountry ?? '',
          isRemote: !!dto.isRemote,
          experienceLevel: dto.experienceLevel,
          jobType: dto.jobType,
          jobStatus: dto.jobStatus,
          educationLevel: dto.educationLevel,
          description: dto.description ?? '',
          benefits: dto.benefits ?? '',
          // categoryNames: لو عندك أسماء، عبئها هنا
        });

        // المهارات (إن أردت عرضها للتحرير بالأسماء فقط)
        this.skills.clear();
        (dto.skills ?? []).forEach(name => {
          this.skills.push(this.fb.group({
            name: [name],
            requiredProficiency: [60],
            isMandatory: [false],
          }));
        });
      },
      error: err => {
        this.errorMsg = err?.error?.message || 'تعذر تحميل تفاصيل الوظيفة';
      }
    });
  }

  // ============ حفظ التعديلات ============
  async submitForm() {
    this.submitted = true;
    this.errorMsg = '';
    if (this.jobForm.invalid) {
      this.jobForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    try {
      // إن كان لديك ensure للمهارات/التصنيفات، نفّذه قبل البناء
      const skillsControls = (this.skills.value ?? []) as Array<{name:string;requiredProficiency:number;isMandatory:boolean}>;
      const skills: JobSkillInputDto[] = skillsControls
        .filter(s => (s.name || '').trim())
        .map(s => ({
          skillId: 0, // ضع IDs الحقيقية لو عندك ensure
          requiredProficiency: s.requiredProficiency ?? 60,
          isMandatory: !!s.isMandatory
        }));

      const payload: UpdateJobRequestDto = {
        jobId: this.jobId,
        title: this.jobForm.value.title!,
        salaryMin: this.jobForm.value.salaryMin ?? null,
        salaryMax: this.jobForm.value.salaryMax ?? null,
        // 👈 مهم: PascalCase كما يتوقع الـ .NET
        JobDeadline: this.toApiDate(this.jobForm.value.jobDeadline) as any,
        languagesRequired: this.jobForm.value.languagesRequired ?? null,
        locationCity: this.jobForm.value.locationCity ?? null,
        locationState: this.jobForm.value.locationState ?? null,
        locationCountry: this.jobForm.value.locationCountry ?? null,
        isRemote: !!this.jobForm.value.isRemote,
        experienceLevel: this.jobForm.value.experienceLevel!,
        benefits: this.jobForm.value.benefits ?? null,
        description: this.jobForm.value.description ?? null,
        jobType: this.jobForm.value.jobType!,
        jobStatus: this.jobForm.value.jobStatus!,
        educationLevel: this.jobForm.value.educationLevel!,
        // categoryId/skills لو أردت إرسالها
        // skills,
      };

      await this.api.updateJob(this.jobId, payload).toPromise();
      this.notify.success('تم حفظ التعديلات ✅');
      // رجوع لقائمة الوظائف
      this.router.navigate(['/company', this.companyId, 'dashboard', 'jobs']);
    } catch (e: any) {
      this.errorMsg = e?.error?.message || e?.message || 'تعذر حفظ التعديلات';
      this.notify.error(this.errorMsg);
    } finally {
      this.submitting = false;
    }
  }

  onCancel(ev: Event) {
    ev.preventDefault();
    this.router.navigate(['/company', this.companyId, 'dashboard', 'jobs']);
  }

  // ========= نفس فالييديتور تبع الإضافة =========
  isInvalid(ctrl: string) {
    const c = this.jobForm.get(ctrl);
    return !!c && c.invalid && (c.touched || this.submitted);
  }
}

function salaryRangeValidator(group: AbstractControl) {
  const min = group.get('salaryMin')?.value ?? null;
  const max = group.get('salaryMax')?.value ?? null;
  if (min != null && max != null && Number(min) > Number(max)) {
    return { salaryRange: true };
  }
  return null;
}