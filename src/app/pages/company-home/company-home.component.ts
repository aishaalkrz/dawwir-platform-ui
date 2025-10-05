/* eslint-disable @angular-eslint/prefer-inject */
import { Component, DOCUMENT, Inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { HeaderComponent } from 'libs/shared/ui/header/header.component';
import { AccountSwitcherComponent } from 'libs/shared/ui/account-switcher/account-switcher.component';

import { AuthService } from 'libs/data-access/auth/auth.service';
import { CompanyService } from 'src/app/services/company.service';
import { CompanyDetailDto } from 'src/app/pages/company-home/company.models';
import { fileUrl } from 'src/environments/environment';

type CompanyRef = { id: number; name: string; logoUrl?: string | null };

@Component({
  selector: 'app-company-home',
  standalone: true,
  imports: [CommonModule, HeaderComponent, AccountSwitcherComponent],
  templateUrl: './company-home.component.html',
  styleUrl: './company-home.component.scss',
})
export class CompanyHomeComponent implements OnInit {
  private headerOffset = 80;

  constructor(
    private router: Router,
    @Inject(DOCUMENT) private document: Document,
    private auth: AuthService,
    private companySvc: CompanyService
  ) {}

  accountMode = signal<'personal' | 'company'>('company');

  companyId  = signal<number>(0);
  companies  = signal<CompanyRef[]>([]);
  userAvatar = signal<string>('/icons/user.svg');
  userName   = signal<string | null>(null);

  company = signal<CompanyDetailDto | null>(null);
  companyLogo = computed(() => {
    const raw = (this.company()?.logoUrl || '').trim();
    return raw ? fileUrl(raw) : '/icons/building.svg';
  });

  // ========= إقلاع =========
  ngOnInit(): void {
    // 1) حددي الشركة النشطة
    const cid = this.resolveCompanyId();
    this.companyId.set(cid);
    if (cid) this.loadCompanyHeader(cid);

    // 2) ابنِ قائمة الشركات من الأدوار
    const roles = this.auth.getRoles() || [];
    const uniq = new Map<number, CompanyRef>();
    for (const r of roles) {
      if ((r.roleScope || '').toLowerCase() === 'company' && r.companyId) {
        uniq.set(Number(r.companyId), {
          id: Number(r.companyId),
          name: (r as any).companyName || r.roleName || `شركة #${r.companyId}`,
          logoUrl: (r as any).companyLogoUrl || (r as any).logoUrl || null,
        });
      }
    }
    this.companies.set([...uniq.values()]);

    // 3) اسم وأفتار المستخدم (إن كان عندك getters في AuthService؛ وإلا خلّي الافتراضيات)
    this.userName.set((this.auth as any)?.getUserName?.() ?? null);
    const avatar = (this.auth as any)?.getAvatarUrl?.();
    if (avatar) this.userAvatar.set(avatar);
  }

  private resolveCompanyId(): number {
    const roles = this.auth.getRoles() || [];
    const role  = roles.find(r => r.roleScope?.toLowerCase() === 'company' && !!r.companyId);
    const cid   = role?.companyId ?? (this.auth.getPrimaryCompanyId?.() as any) ?? 0;
    return Number(cid) || 0;
  }

  private loadCompanyHeader(id: number) {
    this.companySvc.getCompanyDetails(id).subscribe({
      next: dto => this.company.set(dto || null),
      error: () => this.company.set(null),
    });
  }

  // ========= أحداث AccountSwitcher =========
  onModeChange(m: 'personal' | 'company') {
    this.accountMode.set(m);
    if (m === 'personal') {
      this.router.navigate(['/user/home']);
    } else {
      const cid = this.companyId() || this.resolveCompanyId();
      if (cid) this.router.navigate(['/company', cid, 'dashboard']);
    }
  }

  onSwitchCompany(id: number) {
    if (!id) return;
    this.auth.setPrimaryCompanyId(id);
    this.companyId.set(id);
    this.loadCompanyHeader(id);
    this.router.navigate(['/company', id, 'dashboard']);
  }

  onSettings() {
    if (this.accountMode() === 'company') {
      const cid = this.companyId() || this.resolveCompanyId();
      if (cid) this.router.navigate(['/company', cid, 'dashboard', 'settings']);
    } else {
      // غيّري هذا لمسار إعدادات المستخدم عندك إن وُجد
      this.router.navigate(['/user/home']);
    }
  }

  onLogout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  // ========= أزرار الهيرو =========
  goToCompanyDashboard() {
    const cid = this.companyId() || this.resolveCompanyId();
    this.router.navigate(cid ? ['/company', cid, 'dashboard'] : ['/company/home']);
  }
goToJobs() {
  // حاول أخذ الـ id من السيجنال الحالية أو من الـ Auth كـ fallback
  const cid =
    this.companyId?.() ||
    (this as any).resolveCompanyId?.() ||
    (this.auth.getPrimaryCompanyId?.() ?? 0);

  if (!cid) {
    // اعرض تنبيه مناسب إذا لم توجد شركة فعّالة
    // مثال: this.toast.warn('لا توجد شركة فعّالة');
    return;
  }

  this.router.navigate(['/company', cid, 'jobs']);
}


 goToApplications() {
  const cid = this.companyId() || this.resolveCompanyId();
  if (cid) this.router.navigate(['/company', cid, 'dashboard', 'orders']);
}


  // ========= سكرول داخلي =========
  scrollTo(id: string) {
    const el = this.document.getElementById(id);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.pageYOffset - this.headerOffset;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }
}
