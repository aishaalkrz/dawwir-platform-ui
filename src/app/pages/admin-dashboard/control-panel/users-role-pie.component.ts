/* eslint-disable @angular-eslint/prefer-inject */
import { CommonModule } from '@angular/common';
import {
  Component, ElementRef, Input, OnChanges, SimpleChanges, ViewChild,
  AfterViewInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef
} from '@angular/core';
import * as d3 from 'd3';
import { RolesBreakdownDto } from 'src/app/models/admin.models';

@Component({
  selector: 'app-users-role-pie',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <article class="pieCard">
    <header class="pieCard__head">
      <img style="width:16px; height:16px;" src="/icons/bie.svg" alt=""/>
      <div>
        <div class="pieCard__title">توزيع المستخدمين</div>
        <div class="pieCard__meta">حسب الدور</div>
      </div>
    </header>

    <div #host class="pieCard__chart">
      <div class="pieCard__empty" *ngIf="!dataHasValues">لا توجد بيانات للعرض</div>
      <div class="pieTooltip" #tooltip></div>
    </div>

    <ul class="pieCard__legend" *ngIf="dataHasValues">
      <li><span class="dot dot--admin"></span> مدير النظام: {{data?.systemAdmins||0}}</li>
      <li><span class="dot dot--owner"></span> مالكو الشركات: {{data?.companyOwners||0}}</li>
      <li><span class="dot dot--emp"></span> موظفو الشركات: {{data?.companyEmployees||0}}</li>
      <li><span class="dot dot--user"></span> مستخدمو النظام: {{data?.systemUsers||0}}</li>
    </ul>
  </article>
  `,
  styles: [`
    .pieCard{background:#fff;border:1px solid rgba(0,0,0,.06);border-radius:14px;padding:12px;display:grid;gap:8px}
    .pieCard__head{display:flex;align-items:center;gap:10px}
    .pieCard__title{font-weight:800}
    .pieCard__meta{font-size:12px;color:#64748b}
    .pieCard__chart{width:100%;height:200px;position:relative}
    .pieCard__empty{position:absolute;inset:0;display:grid;place-items:center;color:#94a3b8;font-weight:700}
    .pieCard__legend{display:flex;gap:12px;flex-wrap:wrap;margin:0;padding:0;list-style:none;font-weight:700}
    .dot{display:inline-block;width:10px;height:10px;border-radius:999px;margin-inline-end:6px}
    .dot--admin{background:#0ea5e9}
    .dot--owner{background:#f59e0b}
    .dot--emp{background:#10b981}
    .dot--user{background:#6366f1}
    .pieTooltip{
      position:absolute;pointer-events:none;opacity:0;transform:translate(-50%,-120%);
      background:#111827;color:#fff;padding:6px 8px;border-radius:8px;font-size:12px;font-weight:700;white-space:nowrap;
      box-shadow:0 6px 20px rgba(0,0,0,.18);transition:opacity .12s ease;
    }
    .pieCard__chart svg{display:block;margin:auto;}
  `]
})
export class UsersRolePieComponent implements OnChanges, AfterViewInit, OnDestroy {
  @Input() data?: RolesBreakdownDto | null;
  @ViewChild('host', { static: true }) host!: ElementRef<HTMLDivElement>;
  @ViewChild('tooltip', { static: true }) tooltipRef!: ElementRef<HTMLDivElement>;

  dataHasValues = false;
  private viewReady = false;
  private ro?: ResizeObserver;

  constructor(private cdr: ChangeDetectorRef) {}

  ngOnChanges(_: SimpleChanges): void {
    this.updateFlag();
    if (this.viewReady) setTimeout(() => { this.draw(); this.cdr.markForCheck(); }, 0);
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.ro = new ResizeObserver(() => this.draw());
    this.ro.observe(this.host.nativeElement);
    this.updateFlag();
    setTimeout(() => { this.draw(); this.cdr.markForCheck(); }, 0);
  }

  ngOnDestroy(): void { this.ro?.disconnect(); }

  private updateFlag() {
    const d = this.data;
    const total = (d?.systemAdmins||0) + (d?.systemUsers||0) + (d?.companyOwners||0) + (d?.companyEmployees||0);
    this.dataHasValues = total > 0;
  }

  private draw() {
    const el = this.host?.nativeElement; if (!el) return;
    el.innerHTML = ''; // يمسح أية رسومات سابقة
    const tooltip = this.tooltipRef?.nativeElement;
    if (tooltip) { tooltip.style.opacity = '0'; tooltip.textContent = ''; }

    if (!this.dataHasValues) return;

    const box = el.getBoundingClientRect();
    const W = box.width > 0 ? box.width : 240;
    const H = box.height > 0 ? box.height : 200;
    const R = Math.min(W, H) / 2 - 8;

    const totals = {
      admins: this.data!.systemAdmins || 0,
      owners: this.data!.companyOwners || 0,
      emps:   this.data!.companyEmployees || 0,
      users:  this.data!.systemUsers || 0
    };
    const totalAll = Object.values(totals).reduce((s, v) => s + v, 0) || 1;

    const vals = [
      { k:'مدير النظام', v: totals.admins, c:'#0ea5e9' },
      { k:'مالكو الشركات', v: totals.owners, c:'#f59e0b' },
      { k:'موظفو الشركات', v: totals.emps,   c:'#10b981' },
      { k:'مستخدمو النظام', v: totals.users,  c:'#6366f1' },
    ].filter(x => x.v > 0); // إخفاء القطع الصفرية

    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H);
    const g = svg.append('g').attr('transform', `translate(${W/2},${H/2})`);

    const pie = d3.pie<any>().sort(null).value(d => d.v)(vals);
    const arc = d3.arc<any>().innerRadius(R * 0.55).outerRadius(R);

    const fmtPct = (v: number) => Math.round((v / totalAll) * 100);

    const paths = g.selectAll('path').data(pie).enter().append('path')
      .attr('d', arc)
      .attr('fill', d => d.data.c)
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .style('cursor', 'pointer');

    // Tooltip (mousemove / leave)
    const showTip = (evt: MouseEvent, d: any) => {
      if (!tooltip) return;
      tooltip.textContent = `${d.data.k}: ${d.data.v} (${fmtPct(d.data.v)}%)`;
      tooltip.style.left = `${evt.offsetX}px`;
      tooltip.style.top = `${evt.offsetY}px`;
      tooltip.style.opacity = '1';
    };
    const hideTip = () => { if (tooltip) tooltip.style.opacity = '0'; };

    paths.on('mousemove', function (evt, d) { showTip(evt as MouseEvent, d); })
         .on('mouseleave', hideTip)
         .append('title') // fallback title
         .text(d => `${d.data.k}: ${d.data.v} (${fmtPct(d.data.v)}%)`);
  }
}
