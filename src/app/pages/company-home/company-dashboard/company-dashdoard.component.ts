import { Component, computed, HostBinding, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

type SideState = 'expanded' | 'compact'; 

@Component({
  selector: 'app-company-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './company-dashboard.component.html',
  styleUrls: ['./company-dashboard.component.scss'],
})
export class CompanyDashboardComponent {
   // حالة اللوحة باستخدام Signals
  readonly state = signal<SideState>('expanded');

  // اتجاه RTL على مستوى الكومبوننت
  @HostBinding('attr.dir') dir = 'rtl';

  // label مناسب للوصولية يتحدّث تلقائياً مع تغيّر الحالة
  readonly toggleAriaLabel = computed(() =>
    this.state() === 'expanded' ? 'طي اللوحة' : 'فتح اللوحة'
  );

  ngOnInit(): void {
    const saved = localStorage.getItem('side-state') as SideState | null;
    if (saved === 'expanded' || saved === 'compact') this.state.set(saved);
  }

  toggleSide(): void {
    const next: SideState = this.state() === 'expanded' ? 'compact' : 'expanded';
    this.state.set(next);
    localStorage.setItem('side-state', next);
  }
}
