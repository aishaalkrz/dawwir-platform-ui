/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @angular-eslint/prefer-inject */
/* eslint-disable @typescript-eslint/no-inferrable-types */

import { CommonModule } from '@angular/common';
import { Component, AfterViewInit, Input, OnChanges, OnInit, SimpleChanges, HostListener, signal, computed, Inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { DOCUMENT } from '@angular/common';
import { AuthService } from 'libs/data-access/auth/auth.service';
import { AccountSwitcherComponent } from 'libs/shared/ui/account-switcher/account-switcher.component';
import { HeaderComponent } from 'libs/shared/ui/header/header.component';
import { CompanyService } from 'src/app/services/company.service';
import { JobsService } from 'src/app/services/latest-jobs.service';
import { CompanyDetailDto } from '../../models/company.models';
import { fileUrl } from 'src/environments/environment';
import { JobSearchDto, JobSummaryDto } from 'src/app/models/jobs.model';

type CompanyRef = { id: number; name: string; logoUrl?: string | null };

@Component({
  selector: 'app-user-home',
  standalone: true,
  imports: [CommonModule, RouterModule, HeaderComponent, AccountSwitcherComponent],
  templateUrl: './user-home.component.html',
  styleUrls: ['./user-home.component.scss']
})
export class UserHomeComponent implements OnInit, AfterViewInit {

  constructor(
    private router: Router,
    private auth: AuthService,
    private companySvc: CompanyService,
    @Inject(DOCUMENT) private document: Document
  ) {}

  @Input() criteria?: JobSearchDto;

    private headerOffset = 80;

  // ===== حساب/شركة للهيدر =====
  accountMode = signal<'personal' | 'company'>('personal');
  company   = signal<CompanyDetailDto | null>(null);
  companyId = signal<number>(0);
  userId = signal<number>(0);
  companies = signal<CompanyRef[]>([]);
  userAvatar = signal<string>('/icons/user.svg');
  userName   = signal<string | null>(null);

  companyLogo = computed(() => {
    const raw = (this.company()?.logoUrl || '').trim();
    return raw ? fileUrl(raw) : '/icons/building.svg';
  });

  // ===== وظائف القسم =====
  visibleJobsCount: number = 3;
  isSmallScreen: boolean = false;
  loading = false;
  error?: string;

  ngAfterViewInit() {
    const menuToggle = this.document.querySelector<HTMLElement>('.mobile-menu-toggle');
    const navLinks   = this.document.querySelector<HTMLElement>('.nav-links');
    menuToggle?.addEventListener('click', () => navLinks?.classList.toggle('active'));
  }

  ngOnInit(): void {
    this.bootstrapHeaderData();
  this.userId.set(this.resolveUserId());
  
  }



  // ========= Header helpers =========
  private bootstrapHeaderData() {
    // شركات من الأدوار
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

    // اختر شركة فعّالة (لما ينتقل لوضع company)
    const cid = this.resolveCompanyId();
    if (cid) {
      this.companyId.set(cid);
      this.loadCompanyHeader(cid);
    }

    // بيانات المستخدم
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

private resolveUserId(): number {
  return this.auth.getUserId() ?? 0;  
}

  private loadCompanyHeader(id: number) {
    this.companySvc.getCompanyDetails(id).subscribe({
      next: dto => this.company.set(dto || null),
      error: () => this.company.set(null),
    });
  }

  // ========= AccountSwitcher events =========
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
    this.accountMode.set('company');
    this.router.navigate(['/company', id, 'dashboard']);
  }
onSettings() {
  if (this.accountMode() === 'company') {
    const cid = this.companyId() || this.resolveCompanyId();
    if (cid) this.router.navigate(['/company', cid, 'dashboard', 'settings']);
  } else {
    this.router.navigate(['/user/dashboard/settings']); 
  }
}


  onLogout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  onLogoClick() {
    if (this.accountMode() === 'personal') {
      this.router.navigate(['/user/home']); 
    } else {
      const cid = this.companyId() || this.resolveCompanyId();
      this.router.navigate(cid ? ['/company', cid, 'dashboard'] : ['/company/home']);
    }
  }

  // ========= Jobs fetching =========
  private isEmptyCriteria(c?: JobSearchDto): boolean {
    if (!c) return true;
    return !c.keyword && !c.city && !c.jobType && c.minSalary == null && c.isRemote == null;
  }

 
  trackByJobId = (_: number, item: JobSummaryDto) => item.jobId;


    // ========= سكرول داخلي =========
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
