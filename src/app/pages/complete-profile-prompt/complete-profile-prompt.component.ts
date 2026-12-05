import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
/* eslint-disable @angular-eslint/no-output-native */
import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'libs/data-access/auth/auth.service';
import { trigger, transition, style, animate } from '@angular/animations';

export type PromptMode = 'blocking' | 'inline' | 'floating';

@Component({
  selector: 'app-complete-profile-prompt',
  standalone: true,
  imports: [FeedbackComponent, CommonModule],
  templateUrl: './complete-profile-prompt.component.html',
  styleUrls: ['./complete-profile-prompt.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  animations: [
    trigger('slideUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(8px)' }),
        animate('180ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
      transition(':leave', [
        animate('140ms ease-in', style({ opacity: 0, transform: 'translateY(8px)' })),
      ]),
    ]),
  ],
})
export class CompleteProfilePromptComponent {
  @Input() percent = 0;
  @Input() missing: string[] = [];
  @Input() mode: PromptMode = 'inline';
  @Input() error: string | null = null;
  @Input() loading = false;

  @Input() allowSkip = true;
  @Output() skip = new EventEmitter<void>();
  @Output() refresh = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();

  private router = inject(Router);
  private auth = inject(AuthService);

  goProfile() {
    const uid = this.auth.getUserId?.();
    if (!uid) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    this.router.navigate(['/user', uid, 'dashboard', 'profile']);
  }

  missingLabel(key: string): string {
    const map: Record<string, string> = {
      profile_not_created: 'إنشاء الملف الشخصي',
      address: 'العنوان',
      resume: 'السيرة الذاتية',
      education: 'التعليم',
      skills_min_3: '2 مهارات على الأقل',
      languages_min_1: 'لغة واحدة على الأقل',
    };
    return map[key] ?? key;
  }
}
