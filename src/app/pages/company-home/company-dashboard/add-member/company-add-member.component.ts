// src/app/pages/company-home/company-add-member/company-add-member.component.ts
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CompanyService } from '../../../../../../libs/data-access/services/company.service';
import { AddCompanyUserDto } from '../../company.models';
import { finalize } from 'rxjs';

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

  companyId = signal<number>(Number(this.route.snapshot.paramMap.get('id') ?? 0));
  loading = signal(false);
  errorMsg = signal<string | null>(null);
  successMsg = signal<string | null>(null);

  // ✅ نعتمد الإيميل + roleId
  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    roleId: [null as number | null, [Validators.required, Validators.min(1)]],
  });

  // IDs والدور لازم تتأكد أنها متوافقة مع جدول Roles عندك
// company-add-member.component.ts
companyRoles = [
  { id: 5, name: 'HR' },
  { id: 6, name: 'Recruiter' },
  { id: 7, name: 'Employee' },
 
];


submit() {
  if (this.form.invalid) { this.form.markAllAsTouched(); return; }

  this.loading.set(true);
  this.errorMsg.set(null);

  const payload: AddCompanyUserDto = {
    email: (this.form.value.email ?? '').trim().toLowerCase(),
    roleId: this.form.value.roleId!,
  };

 this.companyService.addCompanyMember(this.companyId(), payload).subscribe({
  next: () => this.router.navigate(
    ['/company', this.companyId(), 'dashboard'],
    { replaceUrl: true, state: { refresh: true } }
  ),
  error: (err) => {
    this.errorMsg.set(
      err?.error?.message ||
      err?.error?.errors?.[0] ||
      'تعذّر إضافة العضو.'
    );
  }
});

}
  cancel() {
    this.router.navigate(['/company', this.companyId(), 'dashboard']);
  }
}
