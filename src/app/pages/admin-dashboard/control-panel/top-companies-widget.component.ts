// src/app/pages/admin-dashboard/control-panel/top-companies-widget.component.ts
import { CommonModule } from '@angular/common';
import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { AdminTopCompanyDto } from 'src/app/models/admin.models';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-top-companies-widget',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <article class="topCard" dir="rtl">
    <header class="head">
      <div class="title">اول 5 شركات</div>
      <div class="sub">الملاك / الموظفون / الوظائف المفتوحة</div>
    </header>

    <div class="tableWrap" *ngIf="data?.length; else empty">
      <table class="tbl">
        <thead>
          <tr>
            <th>الشركة</th>
            <th>المالك</th>
            <th>الموظفون</th>
            <th>وظائف مفتوحة</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let c of data; trackBy:track">
            <td>
              <a class="link">{{ c.companyName }}</a>
            </td>
            <td>
              <ng-container *ngIf="c.owners?.length; else noOwner">
                {{ c.owners.slice(0,2).join('، ') }}<span *ngIf="c.owners.length>2"> (+{{c.owners.length-2}})</span>
              </ng-container>
              <ng-template #noOwner><span class="muted">—</span></ng-template>
            </td>
            <td>{{ c.employeesCount | number }}</td>
            <td><b>{{ c.openJobsCount | number }}</b></td>
          </tr>
        </tbody>
      </table>
    </div>

    <ng-template #empty>
      <div class="empty">لا توجد بيانات للعرض.</div>
    </ng-template>
  </article>
  `,
  styles: [`
    .topCard{background:#fff;border:1px solid rgba(0,0,0,.06);border-radius:14px;padding:12px;display:grid;gap:10px}
    .head{display:flex;align-items:center;justify-content:space-between}
    .title{font-weight:800}
    .sub{font-size:12px;color:#64748b}
    .tableWrap{overflow:auto}
    .tbl{width:100%;border-collapse:separate;border-spacing:0}
    th,td{padding:10px 12px;border-bottom:1px solid rgba(0,0,0,.06);text-align:right;white-space:nowrap}
    thead th{background:#f8fafc;font-weight:800}
    tbody tr:last-child td{border-bottom:0}
    .link{color:#2563eb;text-decoration:none;font-weight:700}
    .link:hover{text-decoration:underline}
    .muted{color:#94a3b8}
    .empty{padding:18px;text-align:center;color:#94a3b8;font-weight:700}
  `]
})
export class TopCompaniesWidgetComponent {
  @Input() data: AdminTopCompanyDto[] | null = null;
  track = (_: number, it: AdminTopCompanyDto) => it.companyId;
}
