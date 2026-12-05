import { SpinnerComponent } from 'libs/shared/ui/feedback/spinner.component';
import { SkeletonComponent } from 'libs/shared/ui/feedback/skeleton.component';
import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { CustomSelectComponent } from 'libs/shared/ui/drop-down/app-custom-select.component';
import { SecureResumeDirective } from 'src/app/directives/secure-resume.directive';
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @angular-eslint/use-lifecycle-interface */
import { CommonModule } from '@angular/common';
import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProfileApiService, UserProfileDto, UpdateUserProfileDto } from 'src/app/services/profile-api.service';
import { NotificationService } from 'libs/shared/ui/notification';
import { fileUrl } from 'src/environments/environment';
import { firstValueFrom, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { SkillApiService } from 'src/app/services/skill-api.service';
import { EMPLOYMENT_STATUS_OPTIONS, EmploymentStatus, employmentStatusToAr } from 'src/app/models/shared.model';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [SpinnerComponent, SkeletonComponent, FeedbackComponent, IconComponent, CustomSelectComponent,SecureResumeDirective, CommonModule, FormsModule],
  templateUrl: './user-profile.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./user-profile.component.scss']
})
export class UserProfileComponent {

  employmentStatusOptions = EMPLOYMENT_STATUS_OPTIONS;

  private api = inject(ProfileApiService);
  private notify = inject(NotificationService);
  private route  = inject(ActivatedRoute);
  private apiskill = inject(SkillApiService);
  private router = inject(Router);

  toFileUrl = fileUrl;
  loading = signal(false);
  saving  = signal(false);
  isEdit  = signal(false);


  userId = Number(
    this.route.parent?.snapshot.paramMap.get('id')
    ?? this.route.snapshot.paramMap.get('id')
    ?? 0
  );
  profile = signal<UserProfileDto | null>(null);
  error   = signal<string | null>(null);

  form: UpdateUserProfileDto = {};

  // لغات
  langInput = '';

  // مهارات
  skillNameInput = '';
  skillProfInput: number | null = null;
  skillYearsInput: number | null = null;

  ngOnInit() { this.load(); }

  private patchFormFromProfile(p: UserProfileDto) {
    this.form = {
      gender: p.gender ?? null,
      dateOfBirth: p.dateOfBirth ?? null, // "YYYY-MM-DD"
      bio: p.bio ?? null,
      linkedInUrl: p.linkedInUrl ?? null,
      gitHubUrl: p.gitHubUrl ?? null,
      addressCity: p.addressCity ?? null,
      addressState: p.addressState ?? null,
      addressCountry: p.addressCountry ?? null,
       employmentStatus: (p?.employmentStatus as EmploymentStatus) ?? 'Not Set',
      educationLevel: p.educationLevel ?? null,
      educationField: p.educationField ?? null,
      salaryMin: p.salaryMin ?? null
    };
  }

  toArEmploymentStatus(v?: string | null) {
    return employmentStatusToAr(v);
  }

  load() {
    this.loading.set(true);
    this.error.set(null);
    this.api.getMyProfile().subscribe({
      next: p => {
        this.profile.set(p);
        this.patchFormFromProfile(p);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('تعذر تحميل الملف الشخصي');
        this.loading.set(false);
      }
    });
  }

  // وضع التعديل
  enableEdit() {
    const p = this.profile();
    if (!p) return;
    this.patchFormFromProfile(p);
    this.isEdit.set(true);

  }

  cancelEdit() {
    const p = this.profile();
    if (p) this.patchFormFromProfile(p);
    this.isEdit.set(false);
  }

  // حفظ
  save() {
    const p = this.profile();
    if (!p) { this.notify.error('الملف الشخصي غير محمّل بعد'); return; }
    this.saving.set(true);

    if (this.form.dateOfBirth instanceof Date) {
      const d = this.form.dateOfBirth as unknown as Date;
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      (this.form as any).dateOfBirth = `${yyyy}-${mm}-${dd}`;
    }

    this.api.updateMyProfile(this.form).subscribe({
      next: () => {
        this.notify.success('تم حفظ التعديلات');
        this.saving.set(false);
        this.isEdit.set(false);
        this.load();
      },
      error: () => {
        this.notify.error('تعذر حفظ التعديلات');
        this.saving.set(false);
      }
    });
  }

  // ===== رفع السيرة =====
  onResumeChange(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0] || null;
    if (!file) return;

    const p = this.profile();
    if (!p) { this.notify.error('الملف الشخصي غير محمّل بعد'); return; }

    this.api.uploadResume(p.userId, file).subscribe({
      next: (relativePath) => {
        this.notify.success('تم تحديث السيرة الذاتية');
        const cur = this.profile();
        if (cur) this.profile.set({ ...cur, resumePath: fileUrl(relativePath) });
      },
      error: () => this.notify.error('تعذر رفع السيرة الذاتية')
    });
  }

  // ===== رفع الصورة =====
  onPhotoChange(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0] || null;
    if (!file) return;

    const p = this.profile();
    if (!p) { this.notify.error('الملف الشخصي غير محمّل بعد'); return; }

    this.api.uploadPhoto(p.userId, file).subscribe({
      next: (relativePath) => {
        this.notify.success('تم رفع صورة الملف');
        const cur = this.profile();
        if (cur) this.profile.set({ ...cur, profilePhoto: fileUrl(relativePath) });
      },
      error: () => this.notify.error('تعذر رفع الصورة')
    });
  }

  // ===== لغات =====
  addLanguage() {
    const name = (this.langInput || '').trim();
    if (!name) return;
    this.api.addMyLanguage(name).subscribe({
      next: () => {
        const p = this.profile();
        if (p) this.profile.set({ ...p, languages: [...(p.languages || []), name] });
        this.langInput = '';
      },
      error: () => this.notify.error('تعذر إضافة اللغة')
    });
  }

  removeLanguage(language: string) {
    this.api.removeMyLanguage(language).subscribe({
      next: () => {
        const p = this.profile();
        if (p) this.profile.set({ ...p, languages: (p.languages || []).filter(l => l !== language) });
      },
      error: () => this.notify.error('تعذر حذف اللغة')
    });
  }

  // ===== مهارات =====
  trimSkillName() { this.skillNameInput = (this.skillNameInput || '').trim(); }

  private async resolveSkillIdByName(name: string): Promise<number | null> {
    // يعتمد على endpoint اختياري: ensure-names
    try {
      const list = await firstValueFrom(
        this.apiskill.ensure([name]).pipe(
          catchError(() => of([]))
        )
      );
      const first = (list && list.length) ? list[0] : null;
      return first?.id ?? null;
    } catch {
      return null;
    }
  }

  addSkill() {
    const name = (this.skillNameInput || '').trim();
    const prof = this.skillProfInput ?? 0;
    const years = this.skillYearsInput ?? 0;
    if (!name) { this.notify.error('اكتب اسم المهارة'); return; }
    if (prof < 0 || prof > 100) { this.notify.error('نسبة الإتقان بين 0 و 100'); return; }
    if (years < 0 || years > 50) { this.notify.error('سنوات الخبرة رقم معقول'); return; }

    this.resolveSkillIdByName(name).then(skillId => {
      if (!skillId) { this.notify.error('تعذر إيجاد SkillId لهذه المهارة'); return; }
      this.api.addMySkill({ skillId, proficiency: prof, yearsExperience: years }).subscribe({
        next: () => {
          const p = this.profile();
          if (p) this.profile.set({
            ...p,
            skills: [...(p.skills || []), { skillId, skillName: name, proficiency: prof, yearsExperience: years }]
          });
          this.skillNameInput = '';
          this.skillProfInput = null;
          this.skillYearsInput = null;
        },
        error: () => this.notify.error('تعذر إضافة المهارة')
      });
    });
  }

  removeSkill(skillId: number) {
    this.api.removeMySkill(skillId).subscribe({
      next: () => {
        const p = this.profile();
        if (p) this.profile.set({ ...p, skills: (p.skills || []).filter(s => s.skillId !== skillId) });
      },
      error: () => this.notify.error('تعذر حذف المهارة')
    });
  }

  selectStatus(val: EmploymentStatus) { this.form.employmentStatus = val; }

  // إغلاق عند الضغط Esc على مستوى الصفحة


    back() {
    this.router.navigate(['/user',this.userId ,'dashboard', 'settings']);
  }
}


