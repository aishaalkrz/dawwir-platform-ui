/* admin-micro-charts.component.ts */
import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnDestroy, AfterViewInit, ViewChild, inject, signal } from '@angular/core';
import * as d3 from 'd3';
import { AdminService } from 'src/app/services/admin.service';
import {
  AdminUserListRequest, AdminJobListRequest, AdminOrderListRequest,
  DateRange, PagedResult,
  AdminUserListItemDto, AdminJobListItemDto, AdminOrderListItemDto
} from 'src/app/models/admin.models';
import { Subscription, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

type DayPoint = { date: Date; value: number };

@Component({
  selector: 'app-admin-micro-charts',
  standalone: true,
  imports: [CommonModule],
  template: `
  <section class="micro" dir="rtl" aria-label="مخططات مصغّرة (30 يوم)">
    <article class="micro__card">
      <header class="micro__head">
        <img src="/icons/employee.svg" alt="" />
        <div><div class="micro__title">مستخدمون جدد</div><div class="micro__meta">آخر 30 يوم</div></div>
        <strong class="micro__sum">{{ sum(usersSeries()) | number }}</strong>
      </header>
      <div #usersChart class="micro__chart"></div>
    </article>

    <article class="micro__card">
      <header class="micro__head">
        <img src="/icons/jobs.svg" alt="" />
        <div><div class="micro__title">وظائف منشورة</div><div class="micro__meta">آخر 30 يوم</div></div>
        <strong class="micro__sum">{{ sum(jobsSeries()) | number }}</strong>
      </header>
      <div #jobsChart class="micro__chart"></div>
    </article>

    <article class="micro__card">
      <header class="micro__head">
        <img src="/icons/invoice.svg" alt="" />
        <div><div class="micro__title">طلبات واردة</div><div class="micro__meta">آخر 30 يوم</div></div>
        <strong class="micro__sum">{{ sum(ordersSeries()) | number }}</strong>
      </header>
      <div #ordersChart class="micro__chart"></div>
    </article>
  </section>

  <div class="micro__hint" *ngIf="errMsg()">
    تعذر تحميل السلاسل: {{ errMsg() }}
  </div>
  `,
  styleUrls: ['./admin-micro-charts.component.scss']
})
export class AdminMicroChartsComponent implements AfterViewInit, OnDestroy {
  private api = inject(AdminService);
  private subs = new Subscription();
  private ro?: ResizeObserver;

  @ViewChild('usersChart', { static: true }) usersHost!: ElementRef<HTMLDivElement>;
  @ViewChild('jobsChart', { static: true }) jobsHost!: ElementRef<HTMLDivElement>;
  @ViewChild('ordersChart', { static: true }) ordersHost!: ElementRef<HTMLDivElement>;

  usersSeries = signal<DayPoint[]>([]);
  jobsSeries  = signal<DayPoint[]>([]);
  ordersSeries= signal<DayPoint[]>([]);
  errMsg = signal<string | null>(null);

  ngAfterViewInit(): void {
    this.loadAllFast();

    this.ro = new ResizeObserver(() => {
      this.drawSparkline(this.usersHost.nativeElement,  this.usersSeries());
      this.drawSparkline(this.jobsHost.nativeElement,   this.jobsSeries());
      this.drawSparkline(this.ordersHost.nativeElement, this.ordersSeries());
    });
    this.ro.observe(this.usersHost.nativeElement);
    this.ro.observe(this.jobsHost.nativeElement);
    this.ro.observe(this.ordersHost.nativeElement);
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    this.ro?.disconnect();
  }

  /** ==== التحميل السريع: 3 مكالمات فقط (Users/Jobs/Orders) ثم Bucketing محلي ==== */
  private loadAllFast() {
    const { fromIso, toIso, daysArr } = this.last30DaysUtc();

    const usersReq: AdminUserListRequest = {
      filter: { createdAt: { from: fromIso, to: toIso } as DateRange },
      pagination: { pageNumber: 1, pageSize: 2000 }, // نجلب كل آخر 30 يوم
      sort: { sortBy: 'CreatedAt', sortDir: 'desc' }
    };

    const jobsReq: AdminJobListRequest = {
      filter: { postedAt: { from: fromIso, to: toIso } as DateRange },
      pagination: { pageNumber: 1, pageSize: 2000 },
      sort: { sortBy: 'PostedAt', sortDir: 'desc' }
    } as any;

    const ordersReq: AdminOrderListRequest = {
      filter: { submittedAt: { from: fromIso, to: toIso } as DateRange },
      pagination: { pageNumber: 1, pageSize: 2000 },
      sort: { sortBy: 'SubmittedAt', sortDir: 'desc' }
    } as any;

    const req$ = forkJoin({
      users:  this.api.getUsersList(usersReq).pipe(catchError(() => of({ items: [], totalCount: 0, pageNumber:1,pageSize:2000 } as PagedResult<AdminUserListItemDto>))),
      jobs:   this.api.getJobsList(jobsReq).pipe(catchError(() => of({ items: [], totalCount: 0, pageNumber:1,pageSize:2000 } as PagedResult<AdminJobListItemDto>))),
      orders: this.api.getOrdersList(ordersReq).pipe(catchError(() => of({ items: [], totalCount: 0, pageNumber:1,pageSize:2000 } as PagedResult<AdminOrderListItemDto>))),
    });

    this.subs.add(req$.subscribe({
      next: ({ users, jobs, orders }) => {
        this.usersSeries.set(this.bucketByDay(daysArr, (users.items || []).map(u => this.toUtcDate(u.createdAt))));
        this.jobsSeries.set( this.bucketByDay(daysArr, (jobs.items  || []).map(j => this.toUtcDate(j.postedAt))));
        this.ordersSeries.set(this.bucketByDay(daysArr, (orders.items|| []).map(o => this.toUtcDate(o.submittedAt as any))));

        // رسم مرّة واحدة
        this.drawSparkline(this.usersHost.nativeElement,  this.usersSeries());
        this.drawSparkline(this.jobsHost.nativeElement,   this.jobsSeries());
        this.drawSparkline(this.ordersHost.nativeElement, this.ordersSeries());
      },
      error: (e) => this.errMsg.set(e?.message ?? 'خطأ غير معروف')
    }));
  }

  /** تقسيم حسب اليوم: نجهّز مصفوفة الأيام ونعدّ التواريخ الواردة لكل يوم */
  private bucketByDay(days: Date[], dates: Date[]): DayPoint[] {
    const toKey = (d: Date) => `${d.getUTCFullYear()}-${d.getUTCMonth()+1}-${d.getUTCDate()}`;
    const counts = new Map<string, number>();
    for (const dt of dates) {
      const k = toKey(new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate())));
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    return days.map(d => {
      const k = toKey(d);
      return { date: d, value: counts.get(k) || 0 };
    });
  }

  /** آخر 30 يوم UTC: from=00:00 لليوم-29، to=00:00 لليوم+1 (exclusive) */
  private last30DaysUtc() {
    const today = new Date();
    const endEx = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1, 0, 0, 0));
    const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 29, 0, 0, 0));

    const days: Date[] = [];
    for (let i = 0; i < 30; i++) {
      const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + i));
      days.push(d);
    }
    return { fromIso: start.toISOString(), toIso: endEx.toISOString(), daysArr: days };
  }

  private toUtcDate(iso: string | Date | undefined | null): Date {
    if (!iso) return new Date(NaN);
    const d = typeof iso === 'string' ? new Date(iso) : iso;
    // نعيده كـ UTC يوميًا
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  }

  sum(series: DayPoint[]) { return series.reduce((s, p) => s + (p?.value ?? 0), 0); }

  // ===== D3 رسم بسيط وسريع =====
  private drawSparkline(host: HTMLDivElement, data: DayPoint[]) {
    if (!host) return;
    host.innerHTML = '';

    const W = Math.max(160, host.clientWidth || 240);
    const H = 60;
    const M = { t: 4, r: 4, b: 18, l: 4 };

    const svg = d3.select(host).append('svg').attr('width', W).attr('height', H).attr('role', 'img');
    const innerW = W - M.l - M.r;
    const innerH = H - M.t - M.b;
    const g = svg.append('g').attr('transform', `translate(${M.l},${M.t})`);

    // محور سفلي رفيع كـ baseline
    g.append('line')
      .attr('x1', 0).attr('x2', innerW)
      .attr('y1', innerH).attr('y2', innerH)
      .attr('stroke', 'rgba(0,0,0,0.08)');

    if (!data || data.length === 0) return;

    const x = d3.scaleLinear().domain([0, Math.max(1, data.length - 1)]).range([0, innerW]);
    const maxY = d3.max(data, d => d.value) ?? 1;
    const y = d3.scaleLinear().domain([0, maxY || 1]).range([innerH, 0]).nice();

    const line = d3.line<DayPoint>().x((_, i) => x(i)).y(d => y(d.value)).curve(d3.curveMonotoneX);
    const area = d3.area<DayPoint>().x((_, i) => x(i)).y0(innerH).y1(d => y(d.value)).curve(d3.curveMonotoneX);

    g.append('path').datum(data).attr('d', area).attr('fill', 'rgba(99,102,241,0.12)');
    g.append('path').datum(data).attr('d', line).attr('fill', 'none').attr('stroke', '#6366f1').attr('stroke-width', 2);

    const last = data[data.length - 1];
    g.append('circle').attr('cx', x(data.length - 1)).attr('cy', y(last.value)).attr('r', 3)
      .attr('fill', '#6366f1').attr('stroke', '#fff').attr('stroke-width', 1.5);

    const fmt = d3.timeFormat('%m/%d');
    g.append('text').attr('x', 0).attr('y', H - M.b + 10).attr('fill', '#6b7280').attr('font-size', 10).text(fmt(data[0].date));
    g.append('text').attr('x', innerW).attr('y', H - M.b + 10).attr('text-anchor', 'end').attr('fill', '#6b7280').attr('font-size', 10).text(fmt(data[data.length - 1].date));

    svg.append('title').text(() => data.map(d => `${d3.timeFormat('%Y-%m-%d')(d.date)}: ${d.value}`).join('\n'));
  }
}
