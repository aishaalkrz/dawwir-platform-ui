/* eslint-disable @angular-eslint/prefer-inject */
// user-home.component.ts
import { CommonModule, DOCUMENT } from '@angular/common';
import {
  Component,
  AfterViewInit,
  Input,
  OnInit,
  Inject,
  signal,
  computed,
} from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from 'libs/data-access/auth/auth.service';
import { AccountSwitcherComponent } from 'libs/shared/ui/account-switcher/account-switcher.component';
import { HeaderComponent } from 'libs/shared/ui/header/header.component';
import { CompanyService } from 'src/app/services/company.service';
import { ProfileApiService } from 'src/app/services/profile-api.service';
import { CompanyDetailDto } from '../../models/company.models';
import { fileUrl } from 'src/environments/environment';
import { JobSearchDto, JobSummaryDto } from 'src/app/models/jobs.model';

type CompanyRef = { id: number; name: string; logoUrl?: string | null };

@Component({
  selector: 'app-user-home',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    HeaderComponent,
    AccountSwitcherComponent,
  ],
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
  userAvatar = signal<string>('/icons/user.svg');
  userName = signal<string | null>(null);

  companyLogo = computed(() => {
    const raw = (this.company()?.logoUrl || '').trim();
    return raw ? fileUrl(raw) : '/icons/building.svg';
  });

  ngAfterViewInit() {
    const menuToggle = this.document.querySelector<HTMLElement>(
      '.mobile-menu-toggle'
    );
    const navLinks = this.document.querySelector<HTMLElement>('.nav-links');
    menuToggle?.addEventListener('click', () =>
      navLinks?.classList.toggle('active')
    );
  }

  ngOnInit(): void {
    this.bootstrapHeaderData();
    this.userId.set(this.resolveUserId());

    // جلب صورة واسم المستخدم من صفحة البروفايل
    this.profileApi.getMyProfile().subscribe({
      next: (p) => {
        this.userName.set(p.fullName || null);
        const raw = (p.profilePhoto || '').trim();
        this.userAvatar.set(raw ? fileUrl(raw) : '/icons/user.svg');
      },
      error: () => {
        this.userAvatar.set('/icons/user.svg');
      },
    });
  }

  private bootstrapHeaderData() {
    const roles = this.auth.getRoles() || [];
    const uniq = new Map<number, CompanyRef>();
    for (const r of roles) {
      if ((r.roleScope || '').toLowerCase() === 'company' && r.companyId) {
        uniq.set(Number(r.companyId), {
          id: Number(r.companyId),
          name:
            (r as any).companyName || r.roleName || `Company #${r.companyId}`,
          logoUrl: (r as any).companyLogoUrl || (r as any).logoUrl || null,
        });
      }
    }
    this.companies.set([...uniq.values()]);

    const cid = this.resolveCompanyId();
    if (cid) {
      this.companyId.set(cid);
      this.loadCompanyHeader(cid);
    }
  }

  private resolveCompanyId(): number {
    const roles = this.auth.getRoles() || [];
    const role = roles.find(
      (r) => r.roleScope?.toLowerCase() === 'company' && !!r.companyId
    );
    const cid =
      role?.companyId ?? (this.auth.getPrimaryCompanyId?.() as any) ?? 0;
    return Number(cid) || 0;
  }

  private resolveUserId(): number {
    return this.auth.getUserId() ?? 0;
  }

  private loadCompanyHeader(id: number) {
    this.companySvc.getCompanyDetails(id).subscribe({
      next: (dto) => this.company.set(dto || null),
      error: () => this.company.set(null),
    });
  }

  // داخل UserHomeComponent

  onModeChange(m: 'personal' | 'company') {
    this.accountMode.set(m);
    if (m === 'personal') {
      this.router.navigate(['/user/home']);
    } else {
      // ✅ إلى صفحة Company Home
      this.router.navigate(['/company/home']);
    }
  }

  onSwitchCompany(id: number) {
    if (!id) return;
    this.auth.setPrimaryCompanyId(id);
    this.companyId.set(id);
    this.loadCompanyHeader(id);
    this.accountMode.set('company');
    // ✅ إلى صفحة Company Home
    this.router.navigate(['/company/home']);
  }

  onLogoClick() {
    if (this.accountMode() === 'personal') {
      this.router.navigate(['/user/home']);
    } else {
      // ✅ إلى صفحة Company Home
      this.router.navigate(['/company/home']);
    }
  }

  // ✅ وجه إعدادات الحساب إلى صفحة إعدادات اليوزر مع :id
  onSettings() {
    if (this.accountMode() === 'company') {
      const cid = this.companyId() || this.resolveCompanyId();
      if (cid) this.router.navigate(['/company', cid, 'dashboard', 'settings']);
    } else {
      const uid = this.userId();
      this.router.navigate(['/user', uid || 0, 'dashboard', 'settings']);
    }
  }

  onLogout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  scrollTo(id: string) {
    const el = this.document.getElementById(id);
    if (!el) return;
    const y =
      el.getBoundingClientRect().top + window.pageYOffset - this.headerOffset;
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
