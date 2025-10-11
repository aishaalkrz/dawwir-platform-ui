/* eslint-disable @angular-eslint/prefer-inject */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, AfterViewInit, Input, OnInit, Inject, signal, computed } from '@angular/core';
import { Router, RouterModule } from '@angular/router';

import { HeaderComponent } from 'libs/shared/ui/header/header.component';
import { AccountSwitcherComponent } from 'libs/shared/ui/account-switcher/account-switcher.component';

import { AuthService } from 'libs/data-access/auth/auth.service';
import { CompanyService } from 'src/app/services/company.service';
import { ProfileApiService } from 'src/app/services/profile-api.service';

import { CompanyDetailDto } from 'src/app/models/company.models';
import { JobSearchDto } from 'src/app/models/jobs.model';
import { fileUrl } from 'src/environments/environment';

type CompanyRef = { id: number; name: string; logoUrl?: string | null };

@Component({
  selector: 'app-user-home',
  standalone: true,
  imports: [CommonModule, RouterModule, HeaderComponent, AccountSwitcherComponent],
  templateUrl: './user-home.component.html',
  styleUrls: ['./user-home.component.scss'],
})
export class UserHomeComponent implements OnInit, AfterViewInit {
  constructor(
    private router: Router,
    private auth: AuthService,
    private companySvc: CompanyService,
    private profileApi: ProfileApiService,
    @Inject(DOCUMENT) private document: Document
  ) {}

  @Input() criteria?: JobSearchDto;

  private headerOffset = 80;

  accountMode = signal<'personal' | 'company'>('personal');

  company = signal<CompanyDetailDto | null>(null);
  companyId = signal<number>(0);

  userId = signal<number>(0);

  companies = signal<CompanyRef[]>([]);
  manageableCompanies = signal<CompanyRef[]>([]);

  userAvatar = signal<string>('/icons/user.svg');
  userName = signal<string | null>(null);

  companyLogo = computed(() => {
    const raw = (this.company()?.logoUrl || '').trim();
    return raw ? fileUrl(raw) : '/icons/building.svg';
  });

  ngOnInit(): void {
    this.bootstrapHeaderData();
    this.userId.set(this.resolveUserId());

    this.profileApi.getMyProfile().subscribe({
      next: (p) => {
        this.userName.set(p.fullName || null);
        const raw = (p.profilePhoto || '').trim();
        this.userAvatar.set(raw ? fileUrl(raw) : '/icons/user.svg');
      },
      error: () => this.userAvatar.set('/icons/user.svg'),
    });
  }

  ngAfterViewInit() {
    const menuToggle = this.document.querySelector<HTMLElement>('.mobile-menu-toggle');
    const navLinks = this.document.querySelector<HTMLElement>('.nav-links');
    menuToggle?.addEventListener('click', () => navLinks?.classList.toggle('active'));
  }

  private bootstrapHeaderData() {
    const roles = this.auth.getRoles() || [];

    const all = new Map<number, CompanyRef>();
    const managed = new Map<number, CompanyRef>();

    for (const r of roles) {
      const scope = (r.roleScope || '').toLowerCase();
      if (scope !== 'company' || !r.companyId) continue;

      const ref: CompanyRef = {
        id: Number(r.companyId),
        name: (r as any).companyName || r.roleName || `Company #${r.companyId}`,
        logoUrl: (r as any).companyLogoUrl || (r as any).logoUrl || null,
      };
      all.set(ref.id, ref);

      // فقط الأدوار الإدارية تُعتبر قابلة للإدارة
      const roleName = (r.roleName || '').toLowerCase();
      const canManage = /(owner|admin|recruiter|manager)/.test(roleName);
      if (canManage) managed.set(ref.id, ref);
    }

    this.companies.set([...all.values()]);
    this.manageableCompanies.set([...managed.values()]);

    // لو لديك شركة مُختارة مسبقًا، فقط حمّل بياناتها (بدون أي navigate)
    const remembered = this.auth.getPrimaryCompanyId?.();
    if (remembered) {
      this.companyId.set(Number(remembered));
      this.loadCompanyHeader(Number(remembered));
    }
  }

  private loadCompanyHeader(id: number) {
    if (!id) return;
    this.companySvc.getCompanyDetails(id).subscribe({
      next: (dto) => this.company.set(dto || null),
      error: () => this.company.set(null),
    });
  }

  private resolveUserId(): number {
    return this.auth.getUserId() ?? 0;
  }

  // ===== مناداة من AccountSwitcher =====
  onModeChange(m: 'personal' | 'company') {
    // لو اختار "الشركة" ولا يملك أي شركة قابلة للإدارة → ابقه شخصي
    if (m === 'company' && this.manageableCompanies().length === 0) {
      this.accountMode.set('personal');
      return;
    }
    this.accountMode.set(m);
    // لا نعمل تنقّل هنا؛ التنقل فقط عند اختيار شركة صراحة (onSwitchCompany)
  }

  onSwitchCompany(id: number) {
    if (!id) return;

    // حارس: الشركة يجب أن تكون ضمن manageableCompanies
    if (!this.manageableCompanies().some(c => c.id === id)) return;

    this.auth.setPrimaryCompanyId(id);
    this.companyId.set(id);
    this.loadCompanyHeader(id);

    this.accountMode.set('company');
    this.router.navigate(['/company/home']);
  }

  onLogoClick() {
    if (this.accountMode() === 'personal') {
      this.router.navigate(['/user/home']);
      return;
    }

    const cid = this.companyId();
    if (!cid || !this.manageableCompanies().some(c => c.id === cid)) {
      this.accountMode.set('personal');
      this.router.navigate(['/user/home']);
      return;
    }

    this.router.navigate(['/company/home']);
  }

  onSettings() {
    if (this.accountMode() === 'company') {
      const cid = this.companyId() || Number(this.auth.getPrimaryCompanyId?.() || 0);
      if (cid && this.manageableCompanies().some(c => c.id === cid)) {
        this.router.navigate(['/company', cid, 'dashboard', 'settings']);
        return;
      }
      this.accountMode.set('personal');
    }

    const uid = this.userId();
    this.router.navigate(['/user', uid || 0, 'dashboard', 'settings']);
  }

  onLogout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  // ===== Helpers UI =====
  scrollTo(id: string) {
    const el = this.document.getElementById(id);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.pageYOffset - this.headerOffset;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }

  goToUserDashboard() {
    const uid = this.userId();
    if (uid) this.router.navigate(['/user', uid, 'dashboard']);
  }

  goToJobs() {
    this.router.navigate(['/user', 'home', 'jobs']);
  }
}
