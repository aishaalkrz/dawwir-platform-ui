import { assetUrl, setImageFallback } from 'src/environments/environment';
import { SecureResumeDirective } from 'src/app/directives/secure-resume.directive';
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-non-null-assertion */
/* eslint-disable @angular-eslint/use-lifecycle-interface */
import { CommonModule } from '@angular/common';
import { Component, HostListener, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { CompanyService } from '../../../../services/company.service';
import { AuthService } from 'libs/data-access/auth/auth.service';
import {
  CompanyDetailDto,
  CompanyRatingStatsDto,
  CompanyTeamMemberDto,
} from '../../../../models/company.models';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';
import { fileUrl } from 'src/environments/environment';
import { UserProfileDto } from 'src/app/models/user.model';
import { employmentStatusToAr, PagedResult } from 'src/app/models/shared.model';

type RoleOption = { id: number; name: string; scope: string };

@Component({
  selector: 'app-company-control-panel',
  standalone: true,
  imports: [SecureResumeDirective, CommonModule, FormsModule],
  templateUrl: './company-control-panel.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./company-control-panel.component.scss'],
})
export class CompanyControlPanelComponent {
  private route = inject(ActivatedRoute);
  private companyService = inject(CompanyService);
  private auth = inject(AuthService);
  private notify = inject(NotificationService);

  // ===== Context =====
  companyId = signal<number>(0);
  company = signal<CompanyDetailDto | null>(null);
  companyName = computed(() => this.company()?.companyName ?? '—');
  companyLogo = computed(() => {
    const url = this.company()?.logoUrl?.trim();
    return url && url.length > 0 ? url : assetUrl('icons/user.svg');
  });

  // ===== Cards =====
  employeesCount = signal<number>(0);
  ordersCount = signal<number>(0); 

  employmentStatusToAr = employmentStatusToAr;

  // ===== Table/paging =====
  loading = signal<boolean>(false);
  errorMsg = signal<string | null>(null);
  pageIndex = signal<number>(1);
  pageSize = signal<number>(8);
  search = signal<string>('');
  sortBy = signal<string>('JoinedAt');
  sortDir = signal<'asc' | 'desc'>('desc');

  selectedMember  = signal<CompanyTeamMemberDto | null>(null);

  teamPaged = signal<PagedResult<CompanyTeamMemberDto> | null>(null);
  teamItems = computed(() => this.teamPaged()?.items ?? []);
  totalCount = computed(() => this.teamPaged()?.totalCount ?? 0);
  pages = computed(() => {
    const total = this.totalCount();
    const size = this.pageSize();
    const count = Math.max(1, Math.ceil((total || 0) / (size || 1)));
    return Array.from({ length: count }, (_, i) => i + 1);
  });

  ratingStats = signal<CompanyRatingStatsDto | null>(null);
reviewsCount = computed(() => this.ratingStats()?.totalReviews ?? 0);
averageRating = computed(() => this.ratingStats()?.averageRating ?? 0);

// (اختياري) دالة لتلوين النجوم على أساس المتوسط
roundedAvg = computed(() => Math.round(this.averageRating() || 0));

  // ترجمة أسماء الأدوار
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
  fileUrl = fileUrl;
  currentUserId = computed(() => this.auth.getUserId());

  // ===== حذف =====
  deletingId = signal<number | null>(null);

  // ===== Drawer (بروفايل) =====
  profileOpen = signal<boolean>(false);
  loadingProfile = signal<boolean>(false);
  profile = signal<UserProfileDto | null>(null);

  // ===== Edit Role Modal =====
  editOpen = signal<boolean>(false);
  editLoading = signal<boolean>(false);
  editSaving = signal<boolean>(false);
  editError = signal<string | null>(null);
  editTarget = signal<CompanyTeamMemberDto | null>(null);
  roleOptions = signal<RoleOption[]>([]);
  editRoleId = signal<number | null>(null);

  // ===== Custom dropdown state/actions =====
  roleDdOpen = signal(false);

  selectedRoleLabel = computed(() => {
    const id = this.editRoleId();
    if (!id) return '— اختر الصلاحية —';
    const r = this.roleOptions().find(x => x.id === id);
    return this.toArRole(r?.name ?? '');
  });

  toggleRoleDd() { this.roleDdOpen.set(!this.roleDdOpen()); }
  chooseRole(id: number) {
    this.editRoleId.set(id);
    this.roleDdOpen.set(false);
  }

  @HostListener('document:click')
  closeRoleDdOnOutsideClick() {
    if (this.roleDdOpen()) this.roleDdOpen.set(false);
  }

  onDdKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      this.roleDdOpen.set(false);
      e.preventDefault();
    } else if (e.key === 'Enter' && this.roleDdOpen()) {
      this.roleDdOpen.set(false);
      e.preventDefault();
    } else if ((e.key === ' ' || e.key === 'Spacebar') && !this.roleDdOpen()) {
      this.roleDdOpen.set(true);
      e.preventDefault();
    }
  }

  // ===== init =====
  ngOnInit(): void {
    const id = Number(this.route.parent?.snapshot.paramMap.get('id') ?? 0);
    this.companyId.set(id);

    this.companyService.getCompanyDetails(id).subscribe({
      next: dto => this.company.set(dto!),
      error: () => this.company.set(null),
    });

    this.loadCards();
    this.loadTeam();
  }

 loadCards() {
  // جلب عدد الموظفين
  this.companyService.getCompanyTeamCount(this.companyId()).subscribe({
    next: count => this.employeesCount.set(count),
    error: () => this.employeesCount.set(0),
  });

  // جلب عدد الطلبات
  this.companyService.getCompanyApplicationsCount(this.companyId()).subscribe({
    next: count => this.ordersCount.set(count),
    error: () => this.ordersCount.set(0),
  });

    this.companyService.getCompanyRatingStats(this.companyId()).subscribe({
    next: stats => this.ratingStats.set(stats ?? null),
    error: () => this.ratingStats.set({ // fallback آمن
      averageRating: 0,
      totalReviews: 0,
      fiveStarsCount: 0,
      fourStarsCount: 0,
      threeStarsCount: 0,
      twoStarsCount: 0,
      oneStarCount: 0,
      fiveStarsPercentage: 0,
      fourStarsPercentage: 0,
      threeStarsPercentage: 0,
      twoStarsPercentage: 0,
      oneStarPercentage: 0,
    }),
  });
}
  avatarSrc(m: CompanyTeamMemberDto): string {
  const p = (m.profilePhoto ?? '').trim();
  return p ? this.fileUrl(p) : assetUrl('icons/user.svg');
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
        error: () => { this.loading.set(false); this.errorMsg.set('تعذر تحميل البيانات'); },
      });
  }

  // ===== Actions =====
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

  // Drawer: عرض البروفايل
  onView(m: CompanyTeamMemberDto) {
    this.profileOpen.set(true);
    this.loadingProfile.set(true);
    this.profile.set(null);

    this.companyService.getCompanyUserProfile(this.companyId(), m.userId).subscribe({
      next: (u) => {
        const normalized = {
          ...u,
          skills: (u?.skills ?? []).map((x: any) => ({ name: x?.name ?? x?.skillName ?? '' })),
        } as unknown as UserProfileDto;
        this.profile.set(normalized);
        this.loadingProfile.set(false);
      },
      error: () => {
        this.notify.error('تعذر تحميل بروفايل الموظف.');
        this.loadingProfile.set(false);
      },
    });
  }
  closeProfile() { this.profileOpen.set(false); this.profile.set(null); }

  // Modal: تعديل الصلاحية
  onEdit(m: CompanyTeamMemberDto) {
    this.editTarget.set(m);
    this.editOpen.set(true);
    this.editLoading.set(true);
    this.editError.set(null);
    this.editRoleId.set(m.roleId);

    this.companyService.getCompanyRoles(this.companyId()).subscribe({
      next: (arr) => {
        const filtered = (arr ?? []).filter(r => (r?.scope || '').toLowerCase() === 'company');
        this.roleOptions.set(filtered);
        this.editLoading.set(false);
      },
      error: () => {
        this.roleOptions.set([]);
        this.editLoading.set(false);
        this.editError.set('تعذر تحميل الأدوار.');
      }
    });
  }

  // صورة بروفايل المستخدم في الـ drawer
profileAvatar(u: UserProfileDto | null): string {
  const raw = (u?.profilePhoto ?? '').trim();
  if (!raw) return assetUrl('icons/user.svg');
  // اسمح بروابط كاملة أو data URI، وإلا لفّها بـ fileUrl
  if (/^https?:\/\//i.test(raw) || raw.startsWith('data:')) return raw;
  return this.fileUrl(raw);
}

// سقوط لطيف إذا فشلت الصورة
onProfileImgError(ev: Event) {
  setImageFallback(ev);
}

  closeEdit() {
    this.editOpen.set(false);
    this.editTarget.set(null);
    this.editRoleId.set(null);
    this.editError.set(null);
    this.roleDdOpen.set(false);
  }
getAvatar(m: any): string {
  const src = m?.profilePhoto ?? m?.avatarUrl ?? m?.photoUrl ?? null;
  return fileUrl(src);
}

// سقوط جميل لو فشل التحميل
onImgError(ev: Event) {
  setImageFallback(ev);
}
  saveEdit() {
    const target = this.editTarget();
    const rid = this.editRoleId();
    if (!target || !rid) {
      this.editError.set('يرجى اختيار صلاحية.');
      return;
    }
    this.editSaving.set(true);
    this.editError.set(null);

    this.companyService.updateCompanyMember(this.companyId(), target.companyUserId, { roleId: rid }).subscribe({
      next: () => {
        this.editSaving.set(false);
        this.notify.success('تم تحديث الصلاحية بنجاح.');
        this.closeEdit();
        this.loadTeam();
      },
      error: (err) => {
        this.editSaving.set(false);
        const msg = (err?.error?.message ?? err?.error ?? err?.message ?? 'تعذر حفظ التعديلات');
        this.editError.set(typeof msg === 'string' ? msg : 'تعذر حفظ التعديلات');
      }
    });
  }
  resumeHref(path?: string | null): string | null {
  const raw = (path ?? '').trim();
  if (!raw) return null;
  return this.fileUrl(raw);
}


  // ===== Helpers =====
  isOwnerRow = (m: CompanyTeamMemberDto) => (m.roleName || '').toLowerCase() === 'owner';
  isSelf = (m: CompanyTeamMemberDto) => m.userId === this.currentUserId();
  canRemove = (m: CompanyTeamMemberDto) => !this.isOwnerRow(m) && !this.isSelf(m);
  canEdit = (m: CompanyTeamMemberDto) => !this.isOwnerRow(m);
  trackByCompanyUserId = (_: number, item: CompanyTeamMemberDto) => item.companyUserId;

  goToPage(n: number) { if (n < 1) return; this.pageIndex.set(n); this.loadTeam(); }
  prevPage() { this.goToPage(this.pageIndex() - 1); }
  nextPage() { this.goToPage(this.pageIndex() + 1); }

  getSkillLabel(s: any): string { return (s?.name ?? s?.skillName ?? '').toString(); }
  toArGender(g?: string | null): string {
    const k = (g || '').toLowerCase();
    if (k === 'male') return 'ذكر';
    if (k === 'female') return 'أنثى';
    return g || 'غير محدد';
  }
  calcAge(dateIso?: string | null): number | null {
    if (!dateIso) return null;
    const d = new Date(dateIso);
    if (isNaN(+d)) return null;
    const t = new Date();
    let age = t.getFullYear() - d.getFullYear();
    const m = t.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && t.getDate() < d.getDate())) age--;
    return age;
  }
}
