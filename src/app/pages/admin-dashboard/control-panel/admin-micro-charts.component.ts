import { IconComponent } from 'libs/shared/ui/icons/icon.component';
/* admin-micro-charts.component.ts */
import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnDestroy, AfterViewInit, ViewChild, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import * as d3 from 'd3';
import { AdminService } from 'src/app/services/admin.service';

type DayPoint = { date: Date; value: number };

@Component({
  selector: 'app-admin-micro-charts',
  standalone: true,
  imports: [IconComponent, CommonModule],
  template: `
  <section class="micro" dir="rtl" aria-label="مخططات مصغّرة (30 يوم)">
    <article class="micro__card">
      <header class="micro__head">
        <app-icon color="secondary" name="user"></app-icon>
        <div>
          <div class="micro__title">مستخدمون جدد</div>
          <div class="micro__meta">آخر 30 يوم</div>
        </div>
        <strong class="micro__sum">{{ sum(usersSeries()) | number }}</strong>
      </header>
      <div #usersChart class="micro__chart"></div>
    </article>

    <article class="micro__card">
      <header class="micro__head">
        <app-icon color="secondary" name="briefcase"></app-icon>
        <div>
          <div class="micro__title">وظائف منشورة</div>
          <div class="micro__meta">آخر 30 يوم</div>
        </div>
        <strong class="micro__sum">{{ sum(jobsSeries()) | number }}</strong>
      </header>
      <div #jobsChart class="micro__chart"></div>
    </article>

    <article class="micro__card">
      <header class="micro__head">
        <app-icon color="secondary" name="invoice"></app-icon>
        <div>
          <div class="micro__title">طلبات واردة</div>
          <div class="micro__meta">آخر 30 يوم</div>
        </div>
        <strong class="micro__sum">{{ sum(ordersSeries()) | number }}</strong>
      </header>
      <div #ordersChart class="micro__chart"></div>
    </article>
  </section>

  <div class="micro__hint" *ngIf="errMsg()">
    تعذر تحميل السلاسل: {{ errMsg() }}
  </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./admin-micro-charts.component.scss']
})
export class AdminMicroChartsComponent implements AfterViewInit, OnDestroy {
  private api = inject(AdminService);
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
    this.ro?.disconnect();
  }

  /** ==== تحميل سريع من Endpoint موحّد ==== */
  private loadAllFast() {
    this.api.getDashboardTimeSeries(30).subscribe({
      next: (res) => {
        const toDate = (s: string) => {
          const d = new Date(s);
          return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
        };
        this.usersSeries.set((res.users  || []).map(p => ({ date: toDate(p.date), value: p.count })));
        this.jobsSeries.set( (res.jobs   || []).map(p => ({ date: toDate(p.date),  value: p.count })));
        this.ordersSeries.set((res.orders|| []).map(p => ({ date: toDate(p.date), value: p.count })));

        this.drawSparkline(this.usersHost.nativeElement,  this.usersSeries());
        this.drawSparkline(this.jobsHost.nativeElement,   this.jobsSeries());
        this.drawSparkline(this.ordersHost.nativeElement, this.ordersSeries());
      },
      error: (e) => this.errMsg.set(e?.message ?? 'تعذر تحميل السلاسل')
    });
  }

  sum(series: DayPoint[]) { return series.reduce((s, p) => s + (p?.value ?? 0), 0); }

  /** ===== D3 Sparkline مُعزّز ===== */
private drawSparkline(host: HTMLDivElement, data: DayPoint[]) {
  if (!host) return;
  host.innerHTML = '';

  const W = Math.max(220, host.clientWidth || 260);
  const H = 84;                           // أطول قليلاً لراحة العين
  const M = { t: 8, r: 24, b: 28, l: 28 }; // مسافة يسار أكبر لعلامات Y

  const svg = d3.select(host)
    .append('svg')
    .attr('width', W)
    .attr('height', H)
    .attr('role', 'img');

  const innerW = W - M.l - M.r;
  const innerH = H - M.t - M.b;
  const g = svg.append('g').attr('transform', `translate(${M.l},${M.t})`);

  if (!data || data.length === 0) return;

  // scales
  const x = d3.scaleLinear()
    .domain([0, Math.max(1, data.length - 1)])
    .range([0, innerW]);

  const maxY = Math.max(1, d3.max(data, d => d.value) ?? 1);
  const y = d3.scaleLinear()
    .domain([0, maxY])
    .nice()
    .range([innerH, 0]);

  // ===== Y Grid (تحسين الوضوح)
  const yAxisTicks = y.ticks(3); // 3 خطوط كفاية
  g.append('g')
    .attr('class', 'ygrid')
    .selectAll('line')
    .data(yAxisTicks)
    .enter()
    .append('line')
    .attr('x1', 0).attr('x2', innerW)
    .attr('y1', d => y(d)).attr('y2', d => y(d))
    .attr('stroke', 'rgba(0,0,0,0.08)');

  // baseline صفر (بدون كلمة "صفر")
  g.append('line')
    .attr('x1', 0).attr('x2', innerW)
    .attr('y1', y(0)).attr('y2', y(0))
    .attr('stroke', 'rgba(0,0,0,0.12)');

  // ===== Area + Line
  const line = d3.line<DayPoint>()
    .x((_, i) => x(i))
    .y(d => y(d.value))
    .curve(d3.curveMonotoneX);

  const area = d3.area<DayPoint>()
    .x((_, i) => x(i))
    .y0(innerH)
    .y1(d => y(d.value))
    .curve(d3.curveMonotoneX);

  g.append('path')
    .datum(data)
    .attr('d', area)
    .attr('fill', 'rgba(99,102,241,0.10)'); // نفس البنفسجي لكن أفتح

  g.append('path')
    .datum(data)
    .attr('d', line)
    .attr('fill', 'none')
    .attr('stroke', '#6366f1')
    .attr('stroke-width', 2.25)
    .attr('stroke-linejoin', 'round');

  // ===== متوسط متحرك بسيط 7 أيام (خط متقطع للميل العام)
  const sma = (arr: DayPoint[], win = 7) => {
    const out: DayPoint[] = [];
    for (let i = 0; i < arr.length; i++) {
      const s = Math.max(0, i - win + 1);
      const slice = arr.slice(s, i + 1);
      const avg = d3.mean(slice, d => d.value) ?? 0;
      out.push({ date: arr[i].date, value: avg });
    }
    return out;
  };
  g.append('path')
    .datum(sma(data, 7))
    .attr('d', line)
    .attr('fill', 'none')
    .attr('stroke', '#6366f1')
    .attr('stroke-width', 1.5)
    .attr('stroke-dasharray', '4,4')
    .attr('opacity', 0.7);



  const last = data[data.length - 1];
  g.append('circle')
    .attr('cx', x(data.length - 1))
    .attr('cy', y(last.value))
    .attr('r', 3.6)
    .attr('fill', '#6366f1')
    .attr('stroke', '#fff')
    .attr('stroke-width', 1.5);

  // ===== ملصق للقيمة الأخيرة (يمين أعلى)
  const label = g.append('g').attr('class', 'last-label');
  const labelPad = 4;
  const labelText = `${last.value}`;
  const tx = x(data.length - 1);
  const ty = y(last.value) - 10;

  const t = label.append('text')
    .attr('x', tx)
    .attr('y', Math.max(12, ty))
    .attr('text-anchor', 'end')
    .attr('font-size', 11)
    .attr('fill', '#111827')
    .text(labelText);

  // خلفية لطيفة للنص (كبسولة)
  const bbox = (t.node() as SVGTextElement).getBBox();
  label.insert('rect', 'text')
    .attr('x', bbox.x - labelPad)
    .attr('y', bbox.y - labelPad)
    .attr('width', bbox.width + labelPad * 2)
    .attr('height', bbox.height + labelPad * 2)
    .attr('rx', 6).attr('ry', 6)
    .attr('fill', 'rgba(255,255,255,0.9)')
    .attr('stroke', 'rgba(0,0,0,0.06)');

  // ===== تاريخ البداية/النهاية أسفل الرسم
  const fmt = d3.timeFormat('%m/%d');
  g.append('text')
    .attr('x', 0)
    .attr('y', H - M.b + 16)
    .attr('fill', '#6b7280')
    .attr('font-size', 10)
    .text(fmt(data[0].date));

  g.append('text')
    .attr('x', innerW)
    .attr('y', H - M.b + 12)
    .attr('text-anchor', 'end')
    .attr('fill', '#6b7280')
    .attr('font-size', 10)
    .text(fmt(data[data.length - 1].date));

  // ===== Tooltip تفاعلي عربي
  const tip = d3.select(host)
    .append('div')
    .attr('class', 'micro__tooltip')
    .style('display', 'none');

  const fmtLong = d3.timeFormat('%Y/%m/%d');

  g.append('rect')
    .attr('class', 'overlay')
    .attr('x', 0).attr('y', 0)
    .attr('width', innerW).attr('height', innerH)
    .attr('fill', 'transparent')
    .on('mousemove', (event) => {
      const [mx] = d3.pointer(event);
      const i = Math.min(data.length - 1, Math.max(0, Math.round(x.invert(mx))));
      const d = data[i];
      const pageX = (event as MouseEvent).pageX;
      const pageY = (event as MouseEvent).pageY;

      tip.style('display', 'block')
        .style('left', `${pageX - 50}px`)
        .style('top', `${pageY - 36}px`)
        .style('font-size', '13px')
        .html(
          `<div class="t-date">${fmtLong(d.date)}</div>
           <div class="t-val"><b>${d.value}</b> قيمة</div>`
        );
    })
    .on('mouseleave', () => tip.style('display', 'none'));
}

}
