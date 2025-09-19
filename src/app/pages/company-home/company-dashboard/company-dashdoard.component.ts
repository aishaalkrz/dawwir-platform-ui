import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

type Stat = { title: string; value: string; sub: string; tone: 'primary'|'success'|'warning'|'muted' };
type Row  = { id:number; name:string; email:string; role:string; tasks:number; status:'نشط'|'موقوف'|'قيد-المراجعة' };

@Component({
  selector: 'app-company-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './company-dashboard.component.html',
  styleUrls: ['./company-dashboard.component.scss'],
})
export class CompanyDashboardComponent {
  range = signal({ from: '2025-01-01', to: '2025-01-28' });

  stats: Stat[] = [
    { title:'الفواتير المدفوعة',  value:'+10,000$', sub:'200 فاتورة', tone:'success' },
    { title:'غير المدفوعة',       value:'+3,500$',  sub:'65 فاتورة',  tone:'warning' },
    { title:'المتكررة',           value:'+1,000$',  sub:'18 فاتورة',  tone:'primary' },
    { title:'عدد الموظفين',        value:'20+',      sub:'نشِطون',     tone:'muted' },
  ];

  rows = signal<Row[]>(Array.from({length:10}).map((_,i)=>({
    id:i+1, name:'أحمد الأحمد', email:'example@domain.com', role:'مسؤول',
    tasks: 6+i, status: (i%3===0)?'نشط':(i%3===1)?'قيد-المراجعة':'موقوف'
  })));

  sideOpen = signal(true);

  addJob(){ /* this.router.navigate(['/company/dashboard/jobs/new']) */ }
  addEmployee(){ /* open modal */ }
  goPage(p:number){ /* pagination hook */ }
}
