import { SpinnerComponent } from 'libs/shared/ui/feedback/spinner.component';
import { CustomSelectComponent } from 'libs/shared/ui/drop-down/app-custom-select.component';
import type { OnInit } from '@angular/core';
import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CompanyService } from '../../../../services/company.service';
import { AddCompanyUserDto } from '../../../../models/company.models';
import { finalize } from 'rxjs';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';

function getParamDeep(route: ActivatedRoute, key: string): string | null {
  let r: ActivatedRoute | null = route;
  while (r) { const v = r.snapshot.paramMap.get(key); if (v) return v; r = r.parent; }
  return null;
}

type RoleOption = { id: number; nameEn: string; nameAr: string };

@Component({
  selector: 'app-company-add-member',
  standalone: true,
  imports: [SpinnerComponent, CustomSelectComponent,CommonModule, ReactiveFormsModule],
  templateUrl: './company-add-member.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./company-add-member.component.scss'],
})
export class CompanyAddMemberComponent implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private companyService = inject(CompanyService);
  private notify = inject(NotificationService);

  loading = signal(false);
  errorMsg = signal<string | null>(null);
  successMsg = signal<string | null>(null);

  rolesError = signal<string | null>(null);   // خطأ تحميل الأدوار
  companyRoles = signal<RoleOption[]>([]);

  companyId = signal<number>(Number(getParamDeep(this.route, 'id') ?? 0));

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    roleId: [null as number | null, [Validators.required, Validators.min(1)]],
  });

  // ترجمة أسماء الأدوار (عرض فقط)
  private roleNameArMap: Record<string, string> = {
    HR: 'الموارد البشرية',
    Recruiter: 'مسؤول التوظيف',
    Employee: 'موظّف',
    Manager: 'مدير',
  };
  private toArabicRoleName = (en: string) => this.roleNameArMap[en] ?? en;

  ngOnInit(): void { this.loadRoles(); }

  private loadRoles(): void {
    if (!this.companyId()) {
      this.rolesError.set('لم يتم تحديد الشركة.');
      return;
    }

    this.loading.set(true);
    this.rolesError.set(null);
    this.companyService.getCompanyRoles(this.companyId())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (list: { id: number; name: string }[]) => {
          const mapped = (list ?? []).map(r => ({
            id: r.id,
            nameEn: r.name,
            nameAr: this.toArabicRoleName(r.name),
          }));
          this.companyRoles.set(mapped);

          if (mapped.length === 0) {
            this.rolesError.set('لا توجد أدوار متاحة لهذه الشركة.');
          }
        },
        error: () => {
          this.rolesError.set('تعذر تحميل الأدوار. حاول مجددًا.');
          this.companyRoles.set([]);
        }
      });
  }

  trackByRoleId = (_: number, r: RoleOption) => r.id;

  private goBackToTeamList(): void {
    this.router.navigate(
      ['/company', this.companyId(), 'dashboard', 'team'],
      { replaceUrl: true, state: { refresh: true } }
    );
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }

    // لا تسمح بالإرسال إذا لم تُحمّل الأدوار أو فشل الجلب
    if (this.companyRoles().length === 0) {
      this.notify.error('لا يمكن الإضافة قبل تحميل الأدوار.');
      return;
    }

    if (!this.companyId()) {
      this.errorMsg.set('لم يتم تحديد الشركة.');
      this.notify.error('لم يتم تحديد الشركة.');
      return;
    }

    const roleId = this.form.controls.roleId.value;
    if (roleId == null) { this.form.markAllAsTouched(); return; }

    this.loading.set(true);
    this.errorMsg.set(null);
    this.successMsg.set(null);

    const payload: AddCompanyUserDto = {
      email: (this.form.value.email ?? '').trim().toLowerCase(),
      roleId,
    };

    this.companyService.addCompanyMember(this.companyId(), payload)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => {
          this.successMsg.set('تمت إضافة العضو بنجاح.');
          this.notify.success('تمت إضافة العضو بنجاح.');
          this.goBackToTeamList();
        },
        error: (err) => {
          const msg = err?.error?.message || err?.error?.errors?.[0] || 'تعذّر إضافة العضو.';
          this.errorMsg.set(msg);
          this.notify.error(msg);
        }
      });
  }

  cancel(): void { this.goBackToTeamList(); }

  get dwRoleOptions(){return this.companyRoles().map(role=>({label:role.nameAr,value:role.id}));}

}
