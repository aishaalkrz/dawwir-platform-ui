// libs/shared/ui/account-switcher/account-switcher.component.ts
import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { fileUrl } from 'src/environments/environment';

export type CompanyRef = { id: number; name: string; logoUrl?: string | null };

@Component({
  selector: 'app-account-switcher',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './account-switcher.component.html',
  styleUrls: ['./account-switcher.component.scss'],
})
export class AccountSwitcherComponent {
  @Input() mode: 'personal' | 'company' = 'personal';

  // بيانات المستخدم
  @Input() avatarUrl: string | null = null;
  @Input() userName?: string | null = null;

  // بيانات الشركات
  @Input() companies: CompanyRef[] = [];
  @Input() activeId?: number;
  @Input() activeCompanyLogo?: string | null = null;

  // أحداث
  @Output() modeChange = new EventEmitter<'personal' | 'company'>();
  @Output() selectCompany = new EventEmitter<number>();
  @Output() settings = new EventEmitter<void>();
  @Output() logout = new EventEmitter<void>();

  get hasCompanies(): boolean {
    return (this.companies?.length || 0) > 0;
  }
  get multipleCompanies(): boolean {
    return (this.companies?.length || 0) > 1;
  }

  get activeCompanyName(): string | null {
    return this.companies.find(x => x.id === this.activeId)?.name ?? null;
  }

  // === الشعار للشركة (قائم سابقاً)
  get resolvedCompanyLogo(): string {
    const raw =
      (this.activeCompanyLogo ||
        this.companies.find(x => x.id === this.activeId)?.logoUrl ||
        '') + '';
    return this.toLogo(raw);
  }

  // === الصورة للحساب (الجديد)
  get resolvedAvatar(): string {
    return this.toAvatar(this.avatarUrl);
  }

  logoOf(c: CompanyRef): string {
    return this.toLogo(c.logoUrl || '');
  }

  private toLogo(raw: string): string {
    if (!raw) return '/icons/building.svg';
    const abs = /^(https?:)?\/\//i.test(raw) || raw.startsWith('data:');
    return abs ? raw : fileUrl(raw);
  }

  private toAvatar(raw: string | null | undefined): string {
    const r = (raw || '').trim();
    if (!r) return '/icons/user.svg';
    const abs = /^(https?:)?\/\//i.test(r) || r.startsWith('data:');
    return abs ? r : fileUrl(r);
  }

  onAvatarError(e: Event) {
    (e.target as HTMLImageElement).src = '/icons/user.svg';
  }

  toPersonal(): void {
    if (this.mode !== 'personal') {
      this.mode = 'personal';
      this.modeChange.emit('personal');
    }
    this.closeDetails();
  }

  toCompany(c?: CompanyRef): void {
    const id = c?.id ?? this.activeId;
    if (!id) return;
    this.mode = 'company';
    this.modeChange.emit('company');
    this.selectCompany.emit(id);
    this.closeDetails();
  }

  onSettings() { this.settings.emit(); this.closeDetails(); }
  onLogout()   { this.logout.emit();   this.closeDetails(); }

  private closeDetails(): void {
    const el = document.querySelector<HTMLDetailsElement>('details.ctx-dd[open]');
    if (el) el.open = false;
  }
}
