import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { assetUrl } from 'src/environments/environment';
/* eslint-disable @angular-eslint/use-lifecycle-interface */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { Router, RouterLinkActive, RouterModule } from '@angular/router';
import { AuthService } from 'libs/data-access/auth/auth.service';
import { ProfileApiService } from 'src/app/services/profile-api.service';
import { NotificationsComponent } from "../../notifications/notifications.component";
import { NotificationsHubService } from 'src/app/services/notifications.hub.service';

@Component({
  selector: 'app-user-dashboard',
  imports: [IconComponent, RouterModule, RouterLinkActive, NotificationsComponent],
  templateUrl: './user-dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './user-dashboard.component.scss',
})
export class UserDashboardComponent {


  private router = inject(Router);
  private auth   = inject(AuthService);
  private userSvc = inject(ProfileApiService);
  private hub    = inject(NotificationsHubService);

  // RTL sidebar state
  private _sideState = signal<'expanded' | 'compact'>('expanded');
  sideState = computed(() => this._sideState());

  userId = signal<number>(0);
  userName = signal<string | null>(null);
  userEmail = signal<string | null>(null);
  userAvatar = signal<string>(assetUrl('icons/user.svg'));

  async ngOnInit() {
    this.userId.set(this.auth.getUserId() ?? 0);
    this.loadUserHeader();

      await this.hub.connect();
  }

  toggleSide() {
    this._sideState.set(this._sideState() === 'expanded' ? 'compact' : 'expanded');
  }

    ngOnDestroy() {
    this.hub.disconnect();
  }

private loadUserHeader() {
  const uid = this.userId();
  if (!uid) return;

  this.userSvc.getProfile(uid).subscribe({
    next: (res: any) => {
      // تدعيم الحالتين: مع/بدون ApiResponse wrapper
      const p = res?.data ?? res;
      if (!p) return;

      this.userName.set(p.fullName ?? null);
      this.userEmail.set(p.email ?? null);

      // إن كان اسم الحقل ProfilePhoto:
      const raw = (p.profilePhoto || '').trim();
      // لو عندك fileUrl حوله، وإلا استخدمه كما هو:
      // const avatar = raw ? fileUrl(raw) : assetUrl('icons/user.svg');
      const avatar = raw || assetUrl('icons/user.svg');
      this.userAvatar.set(avatar);
    },
    error: () => {
      // ممكن تحط Toast هنا لو حابب
      this.userName.set(null);
      this.userEmail.set(null);
      this.userAvatar.set(assetUrl('icons/user.svg'));
    }
  });
}

    goUserHome(ev?: MouseEvent) {
    if (ev) ev.stopPropagation();
    this.router.navigate(['/user', 'home']);
  }

}
