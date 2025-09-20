import { Component, computed, HostBinding, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AddCompanyUserDto, CompanyTeamMemberDto, PagedResult, CompanyDetailDto } from '../company.models';
import { CompanyService } from '../../../../../libs/data-access/services/company.service';
import { AuthService } from 'libs/data-access/auth/auth.service';

type SideState = 'expanded' | 'compact';

@Component({
  selector: 'app-company-dashboard',
  standalone: true,
  imports: [CommonModule , RouterLink],
  templateUrl: './company-dashboard.component.html',
  styleUrls: ['./company-dashboard.component.scss'],
})
export class CompanyDashboardComponent {
  // ===== Layout / Sidebar =====
  readonly state = signal<SideState>('expanded');
  @HostBinding('attr.dir') dir = 'rtl';
  readonly toggleAriaLabel = computed(() =>
    this.state() === 'expanded' ? 'طي اللوحة' : 'فتح اللوحة'
  );
  toggleSide(): void {
    const next: SideState = this.state() === 'expanded' ? 'compact' : 'expanded';
    this.state.set(next);
    localStorage.setItem('side-state', next);
  }

  // ===== DI =====
  private route = inject(ActivatedRoute);
  private companyService = inject(CompanyService);
  private auth = inject(AuthService);


  currentUserId = computed(() => this.auth.getUserId());

  // ===== Query/Paging =====
  companyId = signal<number>(0);
  pageIndex = signal<number>(1);
  pageSize = signal<number>(8);
  search = signal<string>('');
  sortBy = signal<string>('JoinedAt');
  sortDir = signal<'asc' | 'desc'>('desc');

  // ===== Data =====
  teamPaged = signal<PagedResult<CompanyTeamMemberDto> | null>(null);
  teamItems = computed(() => this.teamPaged()?.items ?? []);
  totalCount = computed(() => this.teamPaged()?.totalCount ?? 0);
  pages = computed(() => {
    const total = this.totalCount();
    const size = this.pageSize();
    const count = Math.max(1, Math.ceil((total || 0) / (size || 1)));
    return Array.from({ length: count }, (_, i) => i + 1);
  });

  // ===== Company header (name/email/logo) =====
  company = signal<CompanyDetailDto | null>(null);
  companyName = computed(() => this.company()?.companyName ?? '—');
  companyEmail = computed(() => this.company()?.email ?? '');
  companyLogo = computed(() => {
    const url = this.company()?.logoUrl?.trim();
    return url && url.length > 0 ? url : '/icons/user.svg';
  });

  // Cards
  employeesCount = signal<number>(0);

  loading = signal<boolean>(false);
  errorMsg = signal<string | null>(null);

  ngOnInit(): void {
    const saved = localStorage.getItem('side-state') as SideState | null;
    if (saved === 'expanded' || saved === 'compact') this.state.set(saved);

    const idParam = this.route.snapshot.paramMap.get('id');
    const id = Number(idParam ?? 0);
    this.companyId.set(id);

    this.loadCompanyHeader(); // <— جديد
    this.loadCards();
    this.loadTeam();
  }

  // ===== Loads =====
  loadCompanyHeader() {
    this.companyService.getCompanyDetails(this.companyId()).subscribe({
      next: dto => this.company.set(dto!),
      error: err => {
        console.error(err);
        this.company.set(null);
      }
    });
  }

  loadCards() {
    this.companyService.getCompanyTeamCount(this.companyId()).subscribe({
      next: count => this.employeesCount.set(count),
      error: () => this.employeesCount.set(0),
    });
  }

  loadTeam() {
    this.loading.set(true);
    this.errorMsg.set(null);

    this.companyService
      .getCompanyTeamPaged(
        this.companyId(),
        this.pageIndex(),
        this.pageSize(),
        this.search(),
        this.sortBy(),
        this.sortDir(),
      )
      .subscribe({
        next: res => {
          this.teamPaged.set(res);
          this.loading.set(false);
        },
        error: err => {
          console.error(err);
          this.loading.set(false);
        },
      });
  }

  // ===== Actions =====
  onAddMember() {
    const payload: AddCompanyUserDto = { userId: 123, roleId: 2 };
    this.companyService.addCompanyMember(this.companyId(), payload).subscribe({
      next: () => { this.loadCards(); this.loadTeam(); },
      error: err => { console.error(err); this.errorMsg.set('تعذّر إضافة العضو'); }
    });
  }

  onDeleteMember(member: CompanyTeamMemberDto) {
    this.companyService.removeCompanyMember(this.companyId(), member.companyUserId).subscribe({
      next: () => { this.loadCards(); this.loadTeam(); },
      error: err => { console.error(err); this.errorMsg.set('تعذّر حذف العضو'); }
    });
  }

  // ===== Pager =====
  goToPage(n: number) { if (n < 1) return; this.pageIndex.set(n); this.loadTeam(); }
  prevPage() { this.goToPage(this.pageIndex() - 1); }
  nextPage() { this.goToPage(this.pageIndex() + 1); }
  setPageSize(size: number) { this.pageSize.set(size); this.pageIndex.set(1); this.loadTeam(); }

  trackByCompanyUserId = (_: number, item: CompanyTeamMemberDto) => item.companyUserId;
isOwnerRow = (m: CompanyTeamMemberDto) =>
  (m.roleName || '').toLowerCase() === 'owner';

isSelf = (m: CompanyTeamMemberDto) =>
  m.userId === this.currentUserId();

canRemove = (m: CompanyTeamMemberDto) =>
  !this.isOwnerRow(m) && !this.isSelf(m);

canEdit = (m: CompanyTeamMemberDto) =>
  !this.isOwnerRow(m);

canCreateJob = computed(() => {
  const cid = this.companyId();
  const roles = this.auth.getRoles?.() ?? [];
  return roles.some(r =>
    r.roleScope === 'Company' &&
    Number(r.companyId) === cid &&
    (r.roleName === 'Owner' || r.roleName === 'HR')
  );
});

}
