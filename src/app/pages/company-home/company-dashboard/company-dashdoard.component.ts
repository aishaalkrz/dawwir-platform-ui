import { Component, computed, HostBinding, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CompanyDetailDto } from '../../../models/company.models';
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
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet, NotificationsComponent],
  templateUrl: './company-dashboard.component.html',
  styleUrls: ['./company-dashboard.component.scss'],
})
export class CompanyDashboardComponent {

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

  // ===== DI =====
  private route = inject(ActivatedRoute);
  private companyService = inject(CompanyService);
  private auth = inject(AuthService);

    fileUrl = fileUrl;
  // ===== Company header =====
  companyId = signal<number>(0);
  company = signal<CompanyDetailDto | null>(null);
  companyName = computed(() => this.company()?.companyName ?? '—');
  companyEmail = computed(() => this.company()?.email ?? '');
  companyLogo = computed(() => {
    const url = this.company()?.logoUrl?.trim();
    return url && url.length > 0 ? url : '/icons/user.svg';
  });

  ngOnInit(): void {
  const saved = localStorage.getItem('side-state') as SideState | null;
  if (saved === 'expanded' || saved === 'compact') this.state.set(saved);

  const idParam = this.route.snapshot.paramMap.get('id');
  const id = Number(idParam ?? 0);
  this.companyId.set(id);

  this.loadCompanyHeader();

  // 🔔 SignalR: اتصال + انضمام لجروب الشركة
  (async () => {
    try {
      await this.hub.connect();       // يتشارك نفس الاتصال مع <app-notifications>
      if (id) await this.hub.joinCompany(id);
    } catch (e) {
      console.error('Hub connect/join error', e);
    }
  })();
}
ngOnDestroy(): void {
  const cid = this.companyId();
  if (cid) this.hub.leaveCompany(cid).catch(() => { /* empty */ });
  this.destroy$.next();
  this.destroy$.complete();
}

  private loadCompanyHeader() {
    this.companyService.getCompanyDetails(this.companyId()).subscribe({
      next: dto => this.company.set(dto!),
      error: () => this.company.set(null),
    });
  }

    goCompanyHome(ev?: MouseEvent) {
    // حتى لا يضغط زر الحساب الأب بالخطأ
    if (ev) ev.stopPropagation();
    this.router.navigate(['/company', 'home']);
  }
}
