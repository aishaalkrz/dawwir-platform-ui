
import { CommonModule } from '@angular/common';
import { Component,AfterViewInit  } from '@angular/core';
import { RouterModule } from '@angular/router';

interface Job {
  jobId: number;
  title: string;
  company: string;
  location: string;
  type: string;
  salary: string;
  jobStatus: string;
  logo:string;
  isRemote: boolean;
  experienceLevel: string;
  postedAt: Date;
}

@Component({
  selector: 'app-user-home',
  imports:[CommonModule,RouterModule],
  templateUrl: './user-home.component.html',
  styleUrls: ['./user-home.component.scss']
})
export class UserHomeComponent implements AfterViewInit{

  // أمثلة بيانات للعرض — بدلها ببيانات حقيقية من API لاحقًا
  promos = [
    { title: 'الباقة الأساسية', price: 'مجّاناً', desc: 'مناسب للمستخدمين الجدد', badge: 'الأكثر شيوعاً' },
    { title: 'باقة برو', price: '$6/شهر', desc: 'ميزات إضافية وإحصائيات', badge: 'شائع' },
    { title: 'باقة بريميوم', price: '$12/شهر', desc: 'مزايا كاملة ودعم مميز', badge: 'الأفضل' }
  ];


    // كل الوظائف سواء الموصى بها أو أحدث
   jobs: Job[] = [
    { jobId: 1, title: 'مهندس برمجيات', company: 'شركة التقنية العربية', location: 'عمّان', type: 'دوام كامل', salary: '800–1200 $', logo: '/svgs/Vector.svg', jobStatus: 'متاح', isRemote: true, experienceLevel: 'متوسط', postedAt: new Date('2025-09-30') },
    { jobId: 2, title: 'مصمم UI/UX', company: 'ستارت أب ديزاين', location: 'الرياض', type: 'دوام جزئي', salary: '500–800 $', logo: '/svgs/Vector.svg', jobStatus: 'متاح', isRemote: false, experienceLevel: 'مبتدئ', postedAt: new Date('2025-09-28') },
    { jobId: 3, title: 'محلل بيانات', company: 'حلول البيانات', location: 'دبي', type: 'دوام كامل', salary: '900–1300 $', logo: '/svgs/Vector.svg', jobStatus: 'متاح', isRemote: true, experienceLevel: 'متقدم', postedAt: new Date('2025-09-25') },
    { jobId: 4, title: 'مدير مشروع', company: 'شركة الريادة', location: 'الدوحة', type: 'دوام كامل', salary: '1000–1500 $', logo: '/svgs/Vector.svg', jobStatus: 'متاح', isRemote: false, experienceLevel: 'متقدم', postedAt: new Date('2025-09-20') }
  ];

  

  showAllJobs = false;

  trackByJobId(index: number, job: Job) {
    return job.jobId;
  }

  get recommendedJobs() {
  return this.showAllJobs ? this.jobs : this.jobs.slice(0, 2);
}

showMore() {
  this.showAllJobs = true;
}

  ngAfterViewInit() {
  const menuToggle = document.querySelector<HTMLElement>('.mobile-menu-toggle');
  const navLinks = document.querySelector<HTMLElement>('.nav-links');

  menuToggle?.addEventListener('click', () => {
    navLinks?.classList.toggle('active');
  });
}


}

