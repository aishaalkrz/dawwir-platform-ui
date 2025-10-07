/* eslint-disable @angular-eslint/prefer-inject */
import { Component, DOCUMENT, Inject, signal, OnInit, computed } from '@angular/core';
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
  imports: [CommonModule, HeaderComponent, AccountSwitcherComponent],
  templateUrl: './company-home.component.html',
  styleUrls: ['./company-home.component.scss'],
})
export class CompanyHomeComponent implements OnInit {
  private headerOffset = 80;

  constructor(
    private router: Router,
    @Inject(DOCUMENT) private document: Document,
    private auth: AuthService,
    private companySvc: CompanyService,
    private profileApi: ProfileApiService, // ✅ مثل user-home
  ) {}

  // ===== حالة الهيدر / السويتشر =====
  accountMode = signal<'personal' | 'company'>('company');

  companyId  = signal<number>(0);
  companies  = signal<CompanyRef[]>([]);
  userAvatar = signal<string>('/icons/user.svg');
  userName   = signal<string | null>(null);

  company = signal<CompanyDetailDto | null>(null);
  companyLogo = computed(() => {
    const raw = (this.company()?.logoUrl || '').trim();
    return raw ? this.toResolvedUrl(raw, '/icons/building.svg') : '/icons/building.svg';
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
    // 1) الشركة النشطة + تفاصيلها
    const cid = this.resolveCompanyId();
    this.companyId.set(cid);
    if (cid) this.loadCompanyHeader(cid);

    // 2) بناء قائمة الشركات من أدوار المستخدم
    const roles = this.auth.getRoles() || [];
    const uniq = new Map<number, CompanyRef>();
    for (const r of roles) {
      if ((r.roleScope || '').toLowerCase() === 'company' && r.companyId) {
        const logoRaw = (r as any).companyLogoUrl || (r as any).logoUrl || null;
        uniq.set(Number(r.companyId), {
          id: Number(r.companyId),
          name: (r as any).companyName || r.roleName || `شركة #${r.companyId}`,
          logoUrl: logoRaw ? this.toResolvedUrl(logoRaw, '/icons/building.svg') : null,
        });
      }
    }
    this.companies.set([...uniq.values()]);

    // 3) جلب اسم وصورة المستخدم من الـ ProfileApi (نفس user-home)
    this.profileApi.getMyProfile().subscribe({
      next: p => {
        this.userName.set(p.fullName || null);
        this.userAvatar.set(this.toResolvedUrl(p.profilePhoto, '/icons/user.svg'));
      },
      error: () => {
        this.userAvatar.set('/icons/user.svg');
      }
    });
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

  // ===== أحداث AccountSwitcher =====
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
      this.router.navigate(['/user/home']); // بدّلي لمسار إعدادات المستخدم إن أردتِ
    }
  }

  onLogout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  // ===== أزرار الهيرو =====
  goToCompanyDashboard() {
    const cid = this.companyId() || this.resolveCompanyId();
    this.router.navigate(cid ? ['/company', cid, 'dashboard'] : ['/company/home']);
  }

  goToJobs() {
    const cid =
      this.companyId?.() ||
      (this as any).resolveCompanyId?.() ||
      (this.auth.getPrimaryCompanyId?.() ?? 0);
    if (!cid) return;
    this.router.navigate(['/company', cid, 'jobs']);
  }

  goToApplications() {
    const cid = this.companyId() || this.resolveCompanyId();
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
