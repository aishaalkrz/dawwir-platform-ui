import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { assetUrl } from 'src/environments/environment';
import type { OnInit, OnDestroy } from '@angular/core';
/* eslint-disable @typescript-eslint/no-empty-function */
import { Component, computed, HostBinding, inject, DestroyRef, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CompanyDetailDto, CompanyRatingStatsDto } from '../../../models/company.models';
import { CompanyService } from '../../../services/company.service';
import { AuthService } from 'libs/data-access/auth/auth.service';
import { fileUrl } from 'src/environments/environment';
import { NotificationsComponent } from "../../notifications/notifications.component";
import { NotificationsHubService } from 'src/app/services/notifications.hub.service';
import { Subject } from 'rxjs';

type SideState = 'expanded' | 'compact';

@Component({
  selector: 'app-company-dashboard',
  standalone: true,
  imports: [IconComponent, CommonModule, RouterLink, RouterLinkActive, RouterOutlet, NotificationsComponent],
  templateUrl: './company-dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./company-dashboard.component.scss'],
})
export class CompanyDashboardComponent implements OnInit, OnDestroy {
  private hub = inject(NotificationsHubService);
  private destroy$ = new Subject<void>();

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

  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private companyService = inject(CompanyService);
  private auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  fileUrl = (path?: string | null) => fileUrl(path, 'icons/building.svg');

  // ===== Company header =====
  companyId = signal<number>(0);
  company   = signal<CompanyDetailDto | null>(null);
  companyName  = computed(() => this.company()?.companyName ?? '—');
  companyEmail = computed(() => this.company()?.email ?? '');
  companyLogo  = computed(() => {
    const url = this.company()?.logoUrl?.trim();
    return url && url.length > 0 ? url : assetUrl('icons/user.svg');
  });

  // ===== Ratings / Reviews =====
  ratingStats = signal<CompanyRatingStatsDto | null>(null);
  totalReviews = computed(() => this.ratingStats()?.totalReviews ?? 0);
  averageRating = computed(() => this.ratingStats()?.averageRating ?? 0);

  ngOnInit(): void {
    const saved = localStorage.getItem('side-state') as SideState | null;
    if (saved === 'expanded' || saved === 'compact') this.state.set(saved);

    const idParam = this.route.snapshot.paramMap.get('id');
    const id = Number(idParam ?? 0);
    this.companyId.set(id);

    this.loadCompanyHeader();
    this.loadRatingStats(); // ⬅️ نجلب احصائيات التقييمات

    // 🔔 SignalR
    (async () => {
      try {
        await this.hub.connect();
        if (id && !this.destroyRef.destroyed) await this.hub.joinCompany(id);
      } catch {
        console.error('Request failed');
      }
    })();
  }

  ngOnDestroy(): void {
    const cid = this.companyId();
    if (cid) this.hub.leaveCompany(cid).catch(() => {});
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadCompanyHeader() {
    this.companyService.getCompanyDetails(this.companyId()).subscribe({
      next: dto => this.company.set(dto ?? null),
      error: () => this.company.set(null),
    });
  }

  private loadRatingStats() {
    const id = this.companyId();
    if (!id) return;
    this.companyService.getCompanyRatingStats(id).subscribe({
      next: stats => this.ratingStats.set(stats ?? null),
      error: () => this.ratingStats.set(null),
    });
  }

  goCompanyHome(ev?: MouseEvent) {
    if (ev) ev.stopPropagation();
    this.router.navigate(['/company', 'home']);
  }
}
