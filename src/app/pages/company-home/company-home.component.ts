/* eslint-disable @angular-eslint/prefer-inject */
import { Component, DOCUMENT, Inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'libs/data-access/auth/auth.service';
import { HeaderComponent } from 'libs/shared/ui/header/header.component';

@Component({
  selector: 'app-company-home',
  imports: [HeaderComponent],
  templateUrl: './company-home.component.html',
  styleUrl: './company-home.component.scss',
})
export class CompanyHomeComponent {
    private headerOffset = 80; 
   constructor(private router : Router, @Inject(DOCUMENT) private document: Document, private auth: AuthService){}

    companyId = signal<number>(0);
 goToCompanyDashboard() {
    
    const roles = this.auth.getRoles() || [];
    const companyRole = roles.find(r => r.roleScope?.toLowerCase() === 'company' && !!r.companyId);

    if (companyRole?.companyId) {
      this.router.navigate(['/company', companyRole.companyId, 'dashboard']);
    } else {
      // ما عنده شركة مرتبطة: وجّهه لصفحة Home أو تسجيل شركة
      this.router.navigate(['/company/home']);
    }
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  goToJobs() {
    this.router.navigate(['/company', this.companyId, 'jobs']);
  }

  goToApplications() {
    this.router.navigate(['/company', this.companyId, 'applications']);
  }

  // سكرول للأقسام الداخلية فقط (عن المنصة / تواصل معنا)
  scrollTo(id: string) {
    const el = this.document.getElementById(id);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.pageYOffset - this.headerOffset;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }

}
