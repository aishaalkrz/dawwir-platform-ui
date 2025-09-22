import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CompanyService } from '../../../../services/company.service';
import { AuthService } from 'libs/data-access/auth/auth.service';
import { CompanyDetailDto, CompanyTeamMemberDto, PagedResult } from '../../company.models';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';

@Component({
  selector: 'app-company-control-panel',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './company-control-panel.component.html',
  styleUrls: ['./company-control-panel.component.scss'],
})
export class CompanyControlPanelComponent {
  private route = inject(ActivatedRoute);
  private companyService = inject(CompanyService);
  private auth = inject(AuthService);
  private notify = inject(NotificationService);

  // Context
  companyId = signal<number>(0);
  company = signal<CompanyDetailDto | null>(null);
  companyName = computed(() => this.company()?.companyName ?? '—');
  companyLogo = computed(() => {
    const url = this.company()?.logoUrl?.trim();
    return url && url.length > 0 ? url : '/icons/user.svg';
  });

  // Cards
  employeesCount = signal<number>(0);

  // Table/paging state
  loading = signal<boolean>(false);
  errorMsg = signal<string | null>(null);

  pageIndex = signal<number>(1);
  pageSize = signal<number>(8);
  search = signal<string>('');
  sortBy = signal<string>('JoinedAt');
  sortDir = signal<'asc' | 'desc'>('desc');

  teamPaged = signal<PagedResult<CompanyTeamMemberDto> | null>(null);
  teamItems = computed(() => this.teamPaged()?.items ?? []);
  totalCount = computed(() => this.teamPaged()?.totalCount ?? 0);
  pages = computed(() => {
    const total = this.totalCount();
    const size = this.pageSize();
    const count = Math.max(1, Math.ceil((total || 0) / (size || 1)));
    return Array.from({ length: count }, (_, i) => i + 1);
  });


    private readonly roleNameArMap: Record<string, string> = {
    Owner: 'مالك',
    HR: 'الموارد البشرية',
    Recruiter: 'مسؤول التوظيف',
    Employee: 'موظّف',
    Manager: 'مدير',
  };

  toArRole = (en?: string | null) => {
    const key = (en ?? '').trim();
    return this.roleNameArMap[key] ?? key;
  };

  currentUserId = computed(() => this.auth.getUserId());

  // حالة حذف صف معيّن
  deletingId = signal<number | null>(null);

  ngOnInit(): void {
    const id = Number(this.route.parent?.snapshot.paramMap.get('id') ?? 0);
    this.companyId.set(id);

    // header bits
    this.companyService.getCompanyDetails(id).subscribe({
      next: dto => this.company.set(dto!),
      error: () => this.company.set(null),
    });

    this.loadCards();
    this.loadTeam();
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
        next: res => { this.teamPaged.set(res); this.loading.set(false); },
        error: () => {this.loading.set(false); },
      });
  }

  // Actions
  async onDeleteMember(m: CompanyTeamMemberDto) {
    const ok = await this.notify.confirm('هل تريد حذف هذا العضو من الشركة؟', 'تأكيد الحذف');
    if (!ok) return;

    this.deletingId.set(m.companyUserId);
    this.companyService.removeCompanyMember(this.companyId(), m.companyUserId).subscribe({
      next: () => {
        this.deletingId.set(null);
        this.notify.success('تم حذف العضو بنجاح.');
        this.loadCards();
        this.loadTeam();
      },
      error: () => {
        this.deletingId.set(null);
        this.notify.error('تعذر حذف العضو.');
      },
    });
  }

  // Helpers
  isOwnerRow = (m: CompanyTeamMemberDto) => (m.roleName || '').toLowerCase() === 'owner';
  isSelf = (m: CompanyTeamMemberDto) => m.userId === this.currentUserId();
  canRemove = (m: CompanyTeamMemberDto) => !this.isOwnerRow(m) && !this.isSelf(m);
  canEdit = (m: CompanyTeamMemberDto) => !this.isOwnerRow(m);
  trackByCompanyUserId = (_: number, item: CompanyTeamMemberDto) => item.companyUserId;

  // Pager
  goToPage(n: number) { if (n < 1) return; this.pageIndex.set(n); this.loadTeam(); }
  prevPage() { this.goToPage(this.pageIndex() - 1); }
  nextPage() { this.goToPage(this.pageIndex() + 1); }
}
