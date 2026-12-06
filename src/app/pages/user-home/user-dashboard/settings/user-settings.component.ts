import { DialogComponent } from 'libs/shared/ui/dialog/dialog.component';
import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import type { OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from 'libs/data-access/auth/auth.service';
import { NotificationService } from 'libs/shared/ui/notification';

@Component({
  selector: 'app-user-settings',
  imports: [DialogComponent, FeedbackComponent, IconComponent, RouterLink, FormsModule, CommonModule],
  templateUrl: './user-settings.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./user-settings.component.scss'],
})
export class UserSettingsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private auth  = inject(AuthService);
  private router  = inject(Router);
  private notify  = inject(NotificationService);

  userId = signal<number>(0);

  ngOnInit(): void {
    let r: ActivatedRoute | null = this.route;
    while (r) {
      const val = r.snapshot.paramMap.get('id');
      if (val) { this.userId.set(+val); return; }
      r = r.parent as ActivatedRoute | null;
    }
    this.userId.set(this.auth.getUserId() ?? 0);
  }

  // ==== حالات وإجراءات المودال ====
  dangerOpen = false;
  dangerBusy = false;
  dangerChoice: 'deactivate' | 'delete' = 'deactivate';

  deactivateReason = '';
  deleteConfirmText = '';
  deleteAcknowledge = false;
  dangerError: string | null = null;

  openDangerDialog() {
    this.resetDangerState();
    this.dangerOpen = true;
  }
  closeDangerDialog() {
    if (this.dangerBusy) return;
    this.dangerOpen = false;
  }
  private resetDangerState() {
    this.dangerBusy = false;
    this.dangerChoice = 'deactivate';
    this.deactivateReason = '';
    this.deleteConfirmText = '';
    this.deleteAcknowledge = false;
    this.dangerError = null;
  }

  submitDeactivate() {
    if (this.dangerBusy) return;

    this.dangerBusy = true;
    this.auth.deactivateAccount(this.deactivateReason || 'تعطيل مؤقت').subscribe({
      next: () => {
        this.notify.success('تم تعطيل الحساب.');
        this.auth.logout();
        this.router.navigate(['/']);
      },
      error: (err) => {
        this.dangerError = err?.error?.message || 'تعذر التعطيل';
        this.dangerBusy = false;
      }
    });
  }

  submitDelete() {
    if (this.dangerBusy) return;
    if (this.deleteConfirmText.trim() !== 'أوافق' || !this.deleteAcknowledge) return;

    this.dangerBusy = true;
    this.auth.deleteAccount('طلب المستخدم حذف الحساب').subscribe({
      next: () => {
        this.notify.success('تم حذف الحساب نهائيًا.');
        this.auth.logout();
        this.router.navigate(['/']);
      },
      error: (err) => {
        const msg = err?.error?.message || err?.error?.data || 'تعذر حذف الحساب';
        this.dangerError = msg;
        this.dangerBusy = false;
      }
    });
  }

  onDangerClick(ev: MouseEvent) {
  ev.preventDefault();
  ev.stopPropagation();
  console.log('[settings] danger tile clicked'); // لازم تشوف هذا
  this.openDangerDialog();
}

}
