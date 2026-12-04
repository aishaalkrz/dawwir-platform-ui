import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { assetUrl, setImageFallback } from 'src/environments/environment';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { fileUrl } from 'src/environments/environment';

export type CompanyRef = { id: number; name: string; logoUrl?: string | null };

@Component({
  selector: 'app-account-switcher',
  standalone: true,
  imports: [IconComponent, CommonModule],
  templateUrl: './account-switcher.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./account-switcher.component.scss'],
})
export class AccountSwitcherComponent {
  @Input() mode: 'personal' | 'company' = 'personal';

  // بيانات المستخدم
  @Input() avatarUrl: string | null = null;
  @Input() userName?: string | null = null;

  // كل الشركات التي ينتمي إليها المستخدم (قد يكون مجرد Employee في بعضها)
  @Input() companies: CompanyRef[] = [];

  // الشركات القابلة للإدارة فقط (Owner/Admin/Recruiter/Manager...)
  @Input() manageableCompanies: CompanyRef[] = [];

  // الشركة النشطة
  @Input() activeId?: number;
  @Input() activeCompanyLogo?: string | null = null;

  // أحداث
  @Output() modeChange = new EventEmitter<'personal' | 'company'>();
  @Output() selectCompany = new EventEmitter<number>();
  @Output() settings = new EventEmitter<void>();
  @Output() logout = new EventEmitter<void>();

  // ===== مشتقات =====
  get hasCompanies(): boolean {
    return (this.companies?.length || 0) > 0;
  }
  get hasManageable(): boolean {
    return (this.manageableCompanies?.length || 0) > 0;
  }
  get multipleManageable(): boolean {
    return (this.manageableCompanies?.length || 0) > 1;
  }

  get activeCompanyName(): string | null {
    const src = this.hasManageable ? this.manageableCompanies : this.companies;
    return src.find(x => x.id === this.activeId)?.name ?? null;
  }

  // شعار الشركة الحالية (يفضل من قائمة manageable، ثم العامة)
  get resolvedCompanyLogo(): string {
    const raw =
      (this.activeCompanyLogo ||
        this.manageableCompanies.find(x => x.id === this.activeId)?.logoUrl ||
        this.companies.find(x => x.id === this.activeId)?.logoUrl ||
        '') + '';
    return this.toLogo(raw);
  }

  // صورة الحساب
  get resolvedAvatar(): string {
    return this.toAvatar(this.avatarUrl);
  }

  logoOf(c: CompanyRef): string {
    return this.toLogo(c.logoUrl || '');
  }

  private toLogo(raw: string): string {
    if (!raw) return assetUrl('icons/building.svg');
    const abs = /^(https?:)?\/\//i.test(raw) || raw.startsWith('data:');
    return abs ? raw : fileUrl(raw);
  }

  private toAvatar(raw: string | null | undefined): string {
    const r = (raw || '').trim();
    if (!r) return assetUrl('icons/user.svg');
    const abs = /^(https?:)?\/\//i.test(r) || r.startsWith('data:');
    return abs ? r : fileUrl(r);
  }

  onAvatarError(e: Event) {
    setImageFallback(e);
  }

  // ===== تبديل الأوضاع =====
  toPersonal(): void {
    if (this.mode !== 'personal') {
      this.mode = 'personal';
      this.modeChange.emit('personal');
    }
    this.closeDetails();
  }

  toCompany(c?: CompanyRef): void {
    const targetId = c?.id ?? this.activeId;
    if (!targetId) { this.closeDetails(); return; }

    // حارس: اسمح فقط إن كانت الشركة ضمن manageableCompanies
    const allowed = this.manageableCompanies.some(x => x.id === targetId);
    if (!allowed) { this.closeDetails(); return; }

    this.mode = 'company';
    this.modeChange.emit('company');
    this.selectCompany.emit(targetId);
    this.closeDetails();
  }

  onSettings() { this.settings.emit(); this.closeDetails(); }
  onLogout()   { this.logout.emit();   this.closeDetails(); }

  private closeDetails(): void {
    const el = document.querySelector<HTMLDetailsElement>('details.ctx-dd[open]');
    if (el) el.open = false;
  }
}
