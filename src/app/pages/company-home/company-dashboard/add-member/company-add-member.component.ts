// src/app/pages/company-home/company-dashboard/add-member/company-add-member.component.ts
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CompanyService } from '../../../../services/company.service';
import { AddCompanyUserDto } from '../../company.models';
import { finalize } from 'rxjs';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';

// helper: يلتقط :id من أي مستوى أب
function getParamDeep(route: ActivatedRoute, key: string): string | null {
  let r: ActivatedRoute | null = route;
  while (r) { const v = r.snapshot.paramMap.get(key); if (v) return v; r = r.parent; }
  return null;
}

@Component({
  selector: 'app-company-add-member',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './company-add-member.component.html',
  styleUrls: ['./company-add-member.component.scss'],
})
export class CompanyAddMemberComponent {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private companyService = inject(CompanyService);
  private notify = inject(NotificationService);

  // ✅ Signals لعرض الرسائل في القالب
  loading = signal(false);
  errorMsg = signal<string | null>(null);
  successMsg = signal<string | null>(null);

  // ✅ خذ :id من الآباء (لأن المسار: /company/:id/dashboard/team/add)
  companyId = signal<number>(Number(getParamDeep(this.route, 'id') ?? 0));

  // الفورم
  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    roleId: [null as number | null, [Validators.required, Validators.min(1)]],
  });

  // أدوار شركة (تأكد IDs متوافقة مع الـBackend)
  companyRoles = [
    { id: 5, name: 'HR' },
    { id: 6, name: 'Recruiter' },
    { id: 7, name: 'Employee' },
  ];

  private goBackToControlPanel(): void {
    this.router.navigate(
      ['/company', this.companyId(), 'dashboard', 'control-panel'],
      { replaceUrl: true, state: { refresh: true } }
    );
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    if (!this.companyId()) {
      this.errorMsg.set('لم يتم تحديد الشركة (id=0). تأكد من المسار.');
      this.notify?.error?.('لم يتم تحديد الشركة.');
      return;
    }

    this.loading.set(true);
    this.errorMsg.set(null);
    this.successMsg.set(null);

    const payload: AddCompanyUserDto = {
      email: (this.form.value.email ?? '').trim().toLowerCase(),
      roleId: this.form.value.roleId!,
    };

    this.companyService.addCompanyMember(this.companyId(), payload)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => {
          this.successMsg.set('تمت إضافة العضو بنجاح.');
          this.notify?.success?.('تمت إضافة العضو بنجاح.');
          // ارجع إلى لوحة التحكم داخل الداشبورد
          this.goBackToControlPanel();
        },
        error: (err) => {
          const msg =
            err?.error?.message ||
            err?.error?.errors?.[0] ||
            'تعذّر إضافة العضو.';
          this.errorMsg.set(msg);
          this.notify?.error?.(msg);
        }
      });
  }

  cancel(): void {
    this.goBackToControlPanel();
  }
}
