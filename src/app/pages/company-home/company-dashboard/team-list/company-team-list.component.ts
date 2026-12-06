import { DialogComponent } from 'libs/shared/ui/dialog/dialog.component';
import { PaginationComponent } from 'libs/shared/ui/pagination/pagination.component';
import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { FormsModule } from '@angular/forms';
import { CustomSelectComponent } from 'libs/shared/ui/drop-down/app-custom-select.component';
import { setImageFallback } from 'src/environments/environment';
import type { OnInit } from '@angular/core';
import { SecureResumeDirective } from 'src/app/directives/secure-resume.directive';
import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CompanyService } from '../../../../services/company.service';
import { NotificationService } from 'libs/shared/ui/notification/notification.service';
import { CompanyTeamMemberDto } from '../../../../models/company.models';
import { AuthService } from 'libs/data-access/auth/auth.service';
import { UserProfileDto } from 'src/app/models/user.model';
import { employmentStatusToAr, PagedResult } from 'src/app/models/shared.model';
import { fileUrl } from 'src/environments/environment';

function getParamDeep(route: ActivatedRoute, key: string): string | null {
  let r: ActivatedRoute | null = route;
  while (r) { const v = r.snapshot.paramMap.get(key); if (v) return v; r = r.parent; }
  return null;
}

@Component({
  selector: 'app-company-team-list',
  standalone: true,
  imports: [DialogComponent, PaginationComponent, FeedbackComponent, IconComponent, FormsModule, CustomSelectComponent,SecureResumeDirective, CommonModule, RouterLink ],
  templateUrl: './company-team-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./company-team-list.component.scss'],
})
export class CompanyTeamListComponent implements OnInit {
  private route  = inject(ActivatedRoute);
  private svc    = inject(CompanyService);
  private notify = inject(NotificationService);
  private auth   = inject(AuthService);

   fileUrl = fileUrl

profileOpen     = signal(false);
loadingProfile  = signal(false);
profile         = signal<UserProfileDto | null>(null);


selectedMember  = signal<CompanyTeamMemberDto | null>(null);


  employmentStatusToAr = employmentStatusToAr;
  companyId = signal<number>(Number(getParamDeep(this.route, 'id') ?? 0));

  loading = signal(false);
  errorMsg = signal<string | null>(null);

  pageIndex = signal(1);
  pageSize  = signal(12);
  search    = signal('');
  sortBy    = signal<'FullName' | 'JoinedAt' | 'RoleName'>('JoinedAt');
  sortDir   = signal<'asc' | 'desc'>('desc');

  paged = signal<PagedResult<CompanyTeamMemberDto> | null>(null);
  items = computed(() => this.paged()?.items ?? []);
  total = computed(() => this.paged()?.totalCount ?? 0);
  pages = computed(() => {
    const n = Math.max(1, Math.ceil(this.total() / this.pageSize()));
    return Array.from({ length: n }, (_, i) => i + 1);
  });

  deletingId = signal<number | null>(null);

  private roleAr: Record<string, string> = {
    Owner: 'مالك',
    HR: 'الموارد البشرية',
    Recruiter: 'مسؤول التوظيف',
    Employee: 'موظّف',
    Manager: 'مدير',
  };
  toArRole = (en?: string | null) => this.roleAr[(en ?? '').trim()] ?? (en ?? '');

  toArSortBy(v: 'FullName' | 'JoinedAt' | 'RoleName') {
    return ({ JoinedAt: 'تاريخ الانضمام', FullName: 'الاسم', RoleName: 'الصلاحية' })[v];
  }

  currentUserId = computed(() => this.auth.getUserId());

  isOwnerRow = (m: CompanyTeamMemberDto) => (m.roleName ?? '').toLowerCase() === 'owner';
  isSelf     = (m: CompanyTeamMemberDto) => (m.userId ?? 0) === (this.currentUserId() ?? -1);
  canRemove  = (m: CompanyTeamMemberDto) => !this.isOwnerRow(m) && !this.isSelf(m);

  // اعرض بطاقتك أولاً
  displayItems = computed(() => {
    const arr = [...this.items()];
    const me = this.currentUserId() ?? -1;
    return arr.sort((a, b) => (a.userId === me ? -1 : b.userId === me ? 1 : 0));
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.errorMsg.set(null);
    this.svc.getCompanyTeamPaged(
      this.companyId(), this.pageIndex(), this.pageSize(),
      this.search(), this.sortBy(), this.sortDir()
    ).subscribe({
      next: res => { this.paged.set(res); this.loading.set(false); },
      error: () => { this.errorMsg.set('تعذر تحميل البيانات'); this.loading.set(false); }
    });
  }

  onSearch(val: string) {
    this.search.set(val.trim());
    this.pageIndex.set(1);
    this.load();
  }


  onSortBy(v: 'FullName' | 'JoinedAt' | 'RoleName') {
    this.sortBy.set(v);
    this.pageIndex.set(1);
    this.load();
  }

  onSortDir(v: 'asc' | 'desc') {
    this.sortDir.set(v);
    this.pageIndex.set(1);
    this.load();
  }

  async onDelete(m: CompanyTeamMemberDto) {
    const ok = await this.notify.confirm('هل تريد حذف هذا العضو من الشركة؟', 'تأكيد الحذف', {variant:'danger', confirmLabel:'حذف العضو', entity:{name:m.fullName, details:[m.email, this.toArRole(m.roleName)], icon:'user'}, warning:'سيتم إزالة عضوية هذا الشخص في الشركة.'});
    if (!ok) return;

    this.deletingId.set(m.companyUserId);
    this.svc.removeCompanyMember(this.companyId(), m.companyUserId).subscribe({
      next: () => {
        this.deletingId.set(null);
        this.notify.success('تم حذف العضو بنجاح.');
        if (this.items().length === 1 && this.pageIndex() > 1) this.pageIndex.set(this.pageIndex() - 1);
        this.load();
      },
      error: () => {
        this.deletingId.set(null);
        this.notify.error('تعذر حذف العضو.');
      },
    });
  }
getAvatar(m: any): string {
  const src = m?.profilePhoto ?? m?.avatarUrl ?? m?.photoUrl ?? null;
  return fileUrl(src);
}

// سقوط جميل لو فشل التحميل
onImgError(ev: Event) {
  setImageFallback(ev);
}

  getJoinDate(m: CompanyTeamMemberDto): string | null {
    const anym = m as any;
    return anym.joinedAt || anym.assignedAt || anym.createdAt || null;
  }

  trackById = (_: number, m: CompanyTeamMemberDto) => m.companyUserId;

  // Pager
  goToPage(n: number) {
    const maxPage = Math.max(1, Math.ceil(this.total() / this.pageSize()));
    const target = Math.min(Math.max(1, n), maxPage);
    if (target === this.pageIndex()) return;
    this.pageIndex.set(target);
    this.load();
  }
  prevPage() { this.goToPage(this.pageIndex() - 1); }
  nextPage() {
    const maxPage = Math.max(1, Math.ceil(this.total() / this.pageSize()));
    if (this.pageIndex() < maxPage) this.goToPage(this.pageIndex() + 1);
  }

  hero = computed<CompanyTeamMemberDto | null>(() => {
    const meId = this.currentUserId() ?? -1;
    const arr  = this.items();
    const me   = arr.find(x => (x.userId ?? -999) === meId) ?? null;
    const own  = arr.find(x => this.isOwnerRow(x)) ?? null;
    return me ?? own ?? null;
  });

  others = computed<CompanyTeamMemberDto[]>(() => {
    const h = this.hero();
    if (!h) return this.items();
    return this.items().filter(x => x.companyUserId !== h.companyUserId);
  });



  getSkillLabel(s: any): string {
  return (s?.skillName ?? s?.name ?? '').toString();
}

// عرض الجنس بالعربي
toArGender(g?: string | null): string {
  const k = (g || '').toLowerCase();
  if (k === 'male') return 'ذكر';
  if (k === 'female') return 'أنثى';
  return g || 'غير محدد';
}

// لو حابب نحسب العمر من تاريخ الميلاد (اختياري)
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

onView(m: CompanyTeamMemberDto) {
  this.selectedMember.set(m);           // <-- مهم
  this.profileOpen.set(true);
  this.loadingProfile.set(true);
  this.svc.getCompanyUserProfile(this.companyId(), m.userId).subscribe({
    next: p => { this.profile.set(p); this.loadingProfile.set(false); },
    error: err => {
      this.loadingProfile.set(false);
      this.profileOpen.set(false);
      this.selectedMember.set(null);    // تنظيف عند الفشل
      this.notify.error(err?.error?.message || 'تعذر جلب البروفايل');
    }
  });
}

closeProfile() {
  this.profileOpen.set(false);
  this.profile.set(null);
  this.selectedMember.set(null);        // تنظيف عند الإغلاق
}
}
