import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import { Component, signal, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { AuthService } from 'libs/data-access/auth/auth.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [IconComponent, CommonModule, FormsModule, RouterOutlet,RouterLinkActive ,RouterLink],
  templateUrl: './admin-dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./admin-dashboard.component.scss']
})
export class AdminDashboardComponent {

  private auth = inject(AuthService);
  private router = inject(Router);

   private _state = signal<'expanded' | 'compact'>('expanded');
  state = computed(() => this._state());

  toggleSide() {
    this._state.set(this._state() === 'expanded' ? 'compact' : 'expanded');
  }

  toggleAriaLabel() {
    return this._state() === 'expanded' ? 'تصغير القائمة' : 'توسيع القائمة';
  }

  // بيانات العرض (بدّلها بما تشاء)
  adminName = 'مسؤول النظام';
  adminEmail = 'admin@platform.com';
  avatarUrl = '/images/Avatar.png';

  // اختياري: الذهاب للصفحة العامة
  goHome() { location.href = '/'; }


  logout() {
  this.auth.logout();
  this.router.navigateByUrl('/login');
}
}