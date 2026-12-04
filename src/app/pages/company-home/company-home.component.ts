import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { assetUrl } from 'src/environments/environment';
/* eslint-disable @angular-eslint/prefer-inject */
import { Component, DOCUMENT, Inject, signal, OnInit, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { HeaderComponent } from 'libs/shared/ui/header/header.component';
import { AccountSwitcherComponent } from 'libs/shared/ui/account-switcher/account-switcher.component';

import { AuthService } from 'libs/data-access/auth/auth.service';
import { CompanyService } from 'src/app/services/company.service';
import { ProfileApiService } from 'src/app/services/profile-api.service';
import { CompanyDetailDto } from 'src/app/models/company.models';
import { fileUrl } from 'src/environments/environment';

type CompanyRef = { id: number; name: string; logoUrl?: string | null };

@Component({
  selector: 'app-company-home',
  standalone: true,
  imports: [IconComponent, CommonModule, HeaderComponent, AccountSwitcherComponent],
  templateUrl: './company-home.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./company-home.component.scss'],
})
export class CompanyHomeComponent implements OnInit {
  private headerOffset = 80;

  constructor(
    private router: Router,
    @Inject(DOCUMENT) private document: Document,
    private auth: AuthService,
    private companySvc: CompanyService,
    private profileApi: ProfileApiService,
  ) {}

  // ===== حالة الهيدر / السويتشر =====
  accountMode = signal<'personal' | 'company'>('company');

  companyId  = signal<number>(0);
  companies  = signal<CompanyRef[]>([]);
  manageableCompanies = signal<CompanyRef[]>([]);   // ★ مهم: الشركات القابلة للإدارة فقط
  userAvatar = signal<string>(assetUrl('icons/user.svg'));
  userName   = signal<string | null>(null);

  company = signal<CompanyDetailDto | null>(null);
  companyLogo = computed(() => {
    const raw = (this.company()?.logoUrl || '').trim();
    return raw ? this.toResolvedUrl(raw, assetUrl('icons/building.svg')) : assetUrl('icons/building.svg');
  });

  // ===== Helpers =====
  private isAbs(u: string) { return /^(https?:)?\/\//i.test(u) || u.startsWith('data:'); }
  private toResolvedUrl(raw: string | null | undefined, fallback: string): string {
    const r = (raw || '').trim();
    if (!r) return fallback;
    return this.isAbs(r) ? r : fileUrl(r);
  }

  // ===== إقلاع =====
  ngOnInit(): void {
    const roles = this.auth.getRoles() || [];
    const uniqAll = new Map<number, CompanyRef>();
    const manageableNames = new Set(['owner','recruiter','hr','manager','admin']);

    // 1) بناء قوائم الشركات (كل الشركات + القابلة للإدارة)
    const allCompanies: CompanyRef[] = [];
    const mngCompanies: CompanyRef[] = [];

    for (const r of roles) {
      if ((r.roleScope || '').toLowerCase() !== 'company' || !r.companyId) continue;

      const companyId = Number(r.companyId);
      const companyRole = r as typeof r & { companyLogoUrl?: string | null; logoUrl?: string | null; companyName?: string | null };
      const logoRaw = companyRole.companyLogoUrl || companyRole.logoUrl || null;
      const item: CompanyRef = {
        id: companyId,
        name: companyRole.companyName || r.roleName || `شركة #${companyId}`,
        logoUrl: logoRaw ? this.toResolvedUrl(logoRaw, assetUrl('icons/building.svg')) : null,
      };

      if (!uniqAll.has(companyId)) {
        uniqAll.set(companyId, item);
        allCompanies.push(item);
      }

      if (manageableNames.has((r.roleName || '').toLowerCase())) {
        // تجنّب التكرار أيضاً
        if (!mngCompanies.some(c => c.id === companyId)) mngCompanies.push(item);
      }
    }

    this.companies.set(allCompanies);
    this.manageableCompanies.set(mngCompanies);

    // 2) تحديد الشركة الفعّالة:
    //    - المفضّلة من التخزين (auth.getPrimaryCompanyId)
    //    - وإلا أول شركة قابلة للإدارة
    //    - وإلا أول شركة عامة
    const preferredId = this.auth.getPrimaryCompanyId?.() ?? null;
    const chosenId =
      (preferredId && (mngCompanies.concat(allCompanies)).some(c => c.id === preferredId) && preferredId) ||
      (mngCompanies[0]?.id ?? allCompanies[0]?.id ?? 0);

    if (chosenId) {
      this.companyId.set(chosenId);
      // خزّنها كأولوية للاستخدام التالي
      this.auth.setPrimaryCompanyId(chosenId);
      this.loadCompanyHeader(chosenId);
    }

    // 3) وضع العرض
    this.accountMode.set('company');

    // 4) اسم وصورة المستخدم
    this.profileApi.getMyProfile().subscribe({
      next: p => {
        this.userName.set(p.fullName || null);
        this.userAvatar.set(this.toResolvedUrl(p.profilePhoto, assetUrl('icons/user.svg')));
      },
      error: () => this.userAvatar.set(assetUrl('icons/user.svg')),
    });
  }

  private loadCompanyHeader(id: number) {
    this.companySvc.getCompanyDetails(id).subscribe({
      next: dto => this.company.set(dto || null),
      error: () => this.company.set(null),
    });
  }

  // ===== أحداث AccountSwitcher =====
  onModeChange(m: 'personal' | 'company') {
    this.accountMode.set(m);
    if (m === 'personal') {
      this.router.navigate(['/user/home']);
    } else {
      const cid = this.companyId() || this.auth.getPrimaryCompanyId?.() || 0;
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
      const cid = this.companyId() || this.auth.getPrimaryCompanyId?.() || 0;
      if (cid) this.router.navigate(['/company', cid, 'dashboard', 'settings']);
    } else {
      this.router.navigate(['/user/home']); // غيّر لمسار إعدادات المستخدم إن أردت
    }
  }

  onLogout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  // ===== أزرار الهيرو =====
  goToCompanyDashboard() {
    const cid = this.companyId() || this.auth.getPrimaryCompanyId?.() || 0;
    this.router.navigate(cid ? ['/company', cid, 'dashboard'] : ['/company/home']);
  }

  goToJobs() {
    const cid = this.companyId() || this.auth.getPrimaryCompanyId?.() || 0;
    if (!cid) return;
    this.router.navigate(['/company', cid, 'jobs']);
  }

  goToApplications() {
    const cid = this.companyId() || this.auth.getPrimaryCompanyId?.() || 0;
    if (cid) this.router.navigate(['/company', cid, 'dashboard', 'orders']);
  }

  // ===== سكرول داخلي =====
  scrollTo(id: string) {
    const el = this.document.getElementById(id);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.pageYOffset - this.headerOffset;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }
}
