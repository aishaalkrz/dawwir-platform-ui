/* eslint-disable @angular-eslint/prefer-inject */
import { Component, DOCUMENT, Inject } from '@angular/core';
import { Router } from '@angular/router';
import { HeaderComponent } from 'libs/shared/ui/header/header.component';

@Component({
  selector: 'app-company-home',
  imports: [HeaderComponent],
  templateUrl: './company-home.component.html',
  styleUrl: './company-home.component.scss',
})
export class CompanyHomeComponent {
    private headerOffset = 80; 
   constructor(private router : Router, @Inject(DOCUMENT) private document: Document){}

goToCompanyDashboard() {
  this.router.navigate(['/company/dashboard']);
}

  logout() {
    // نادِ خدمة المصادقة لمسح التوكن ثم وجّه لصفحة الدخول
    // this.auth.logout();
    this.router.navigate(['/login']);
  }

     scrollTo(id: string) {
    const el = this.document.getElementById(id);
    if (!el) return;

    // نحسب موضع القسم مع تعويض الهيدر
    const y = el.getBoundingClientRect().top + window.pageYOffset - this.headerOffset;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }
}
