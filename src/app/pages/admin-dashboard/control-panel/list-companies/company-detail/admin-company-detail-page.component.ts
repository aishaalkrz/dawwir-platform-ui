import { TableComponent } from 'libs/shared/ui/table/table.component';
import { FeedbackComponent } from 'libs/shared/ui/feedback/feedback.component';
import { IconComponent } from 'libs/shared/ui/icons/icon.component';
import type { OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AdminCompanyDetailDto } from 'src/app/models/admin.models';
import { AdminService } from 'src/app/services/admin.service';
import { fileUrl } from 'src/environments/environment';

@Component({
  selector: 'app-admin-company-detail',
  standalone: true,
  imports: [TableComponent, FeedbackComponent, IconComponent, CommonModule],
  templateUrl: './admin-company-detail-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./admin-company-detail-page.component.scss'],
})
export class AdminCompanyDetailPageComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(AdminService);

  fileUrl = (path?: string | null) => fileUrl(path, 'icons/building.svg');

  loading = signal(true);
  errorMsg = signal<string | null>(null);
  data = signal<AdminCompanyDetailDto | null>(null);

  companyId = computed(
    () => Number(this.route.snapshot.paramMap.get('companyId')) || 0
  );

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.errorMsg.set(null);

    const id = this.companyId();
    if (!id) {
      this.errorMsg.set('شركة غير معروفة');
      this.loading.set(false);
      return;
    }

    this.api.getCompanyDetail(id).subscribe({
      next: (dto) => {
        this.data.set(dto);
        this.loading.set(false);
      },
      error: () => {
        this.errorMsg.set('تعذر تحميل تفاصيل الشركة');
        this.loading.set(false);
      },
    });
  }

  back() {
    this.router.navigate(['/admin/companies']);
  }

  // استبدال (error)="$event.target['style'].display='none'"
  onLogoError(ev: Event) {
    const img = ev.target as HTMLImageElement;
    if (img) img.style.display = 'none';
  }

  // بديل عن [d.city, d.state, d.country].filter(x=>!!x).join(', ')
  locationText(d: AdminCompanyDetailDto | null): string {
    if (!d) return '—';
    const parts = [d.city, d.state, d.country].filter(
      (v): v is string => !!v && v.trim().length > 0
    );
    return parts.length ? parts.join(', ') : '—';
  }

  statusBadge(status?: string | null) {
    const s = status || '';
    return {
      label:
        s === 'Approved'
          ? 'نشطة'
          : s === 'Suspended'
          ? 'معلقة'
          : s === 'Pending'
          ? 'قيد المراجعة'
          : s,
      cls:
        s === 'Approved'
          ? 'badge--active'
          : s === 'Suspended'
          ? 'badge--suspended'
          : s === 'Pending'
          ? 'badge--pending'
          : '',
    };
  }

  formatPhoneSyria(phone: string): string {
    if (!phone) return '';

    // إزالة أي رموز غير رقمية
    const cleaned = phone.replace(/\D/g, '');

    // تنسيق الرقم السوري: +963 XX XXX XXXX
    if (cleaned.startsWith('963')) {
      return `+963 ${cleaned.slice(3, 5)} ${cleaned.slice(5, 8)} ${cleaned.slice(8)}`;
    }
    // إذا كان الرقم يبدأ بـ 0
    else if (cleaned.startsWith('0')) {
      return `+963 ${cleaned.slice(1, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6)}`;
    }

    return phone; // إرجاع الرقم كما هو إذا لم يتطابق مع الصيغة
  }

  /**
   * ترجمة اسم الدور من الإنجليزية إلى العربية
   * @param roleName اسم الدور بالإنجليزية
   * @returns اسم الدور بالعربية
   */
  translateRole(roleName?: string | null): string {
    if (!roleName) return 'غير محدد';

    const roleMap: { [key: string]: string } = {
      'Company': 'شركة',
      'User': 'مستخدم',
      'Admin': 'مدير نظام',
      'Owner': 'مالك',
      'HR': 'موارد بشرية',
      'Recruiter': 'موظف توظيف',
      'Employee': 'موظف'
    };

    return roleMap[roleName] || roleName;
  }

  /**
   * الحصول على نوع الدور (نظام أو شركة) بالعربية
   * @param roleType نوع الدور بالإنجليزية
   * @returns نوع الدور بالعربية
   */
  getRoleType(roleType?: string | null): string {
    if (!roleType) return '';

    const typeMap: { [key: string]: string } = {
      'System': 'نظام',
      'Company': 'شركة'
    };

    return typeMap[roleType] || roleType;
  }

  /**
   * الحصول على badge class حسب نوع الدور
   * @param roleName اسم الدور
   * @returns اسم الـ CSS class
   */
  getRoleBadgeClass(roleName?: string | null): string {
    if (!roleName) return '';

    const roleClasses: { [key: string]: string } = {
      'Owner': 'role-badge--owner',
      'Admin': 'role-badge--admin',
      'HR': 'role-badge--hr',
      'Recruiter': 'role-badge--recruiter',
      'Employee': 'role-badge--employee',
      'User': 'role-badge--user',
      'Company': 'role-badge--company'
    };

    return roleClasses[roleName] || 'role-badge--default';
  }
}
