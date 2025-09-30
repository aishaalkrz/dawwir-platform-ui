/* eslint-disable @angular-eslint/prefer-inject */
import { Component, DOCUMENT, Inject, signal, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'libs/data-access/auth/auth.service';
import { HeaderComponent } from 'libs/shared/ui/header/header.component';

@Component({
  selector: 'app-company-home',
  imports: [HeaderComponent],
  templateUrl: './company-home.component.html',
  styleUrl: './company-home.component.scss',
})
export class CompanyHomeComponent implements OnInit {
  private headerOffset = 80; 
  constructor(
    private router: Router,
    @Inject(DOCUMENT) private document: Document,
    private auth: AuthService
  ) {}

  companyId = signal<number>(0);

  // ✅ دالة موحّدة لاستخراج CompanyId
  private resolveCompanyId(): number {
    const roles = this.auth.getRoles() || [];
    const role  = roles.find(r => r.roleScope?.toLowerCase() === 'company' && !!r.companyId);
    const cid   = role?.companyId ?? (this.auth.getPrimaryCompanyId?.() as any) ?? 0;
    return Number(cid) || 0;
  }

  // ✅ عمّري السيجنال عند تحميل الصفحة
  ngOnInit(): void {
    this.companyId.set(this.resolveCompanyId());
  }

  goToCompanyDashboard() {
    const cid = this.resolveCompanyId();
    if (cid) {
      this.router.navigate(['/company', cid, 'dashboard']);
    } else {
      this.router.navigate(['/company/home']);
    }
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  goToJobs() {
    // ✅ لا تعتمد فقط على قيمة السيجنال، أعيدي الحساب كاحتياط
    const cid = this.companyId() || this.resolveCompanyId();
    if (cid) {
      this.router.navigate(['/company', cid, 'jobs']);
    } else {
      this.router.navigate(['/company/home']);
    }
  }

  goToApplications() {
    const cid = this.companyId() || this.resolveCompanyId();
    if (cid) {
      this.router.navigate(['/company', cid, 'applications']);
    } else {
      this.router.navigate(['/company/home']);
    }
  }

  // سكرول للأقسام الداخلية فقط (عن المنصة / تواصل معنا)
  scrollTo(id: string) {
    const el = this.document.getElementById(id);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.pageYOffset - this.headerOffset;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }
}
