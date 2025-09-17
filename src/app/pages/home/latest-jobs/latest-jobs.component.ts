/* eslint-disable @typescript-eslint/no-inferrable-types */
import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit } from '@angular/core';


interface JobSummaryDto {
  jobId: number;
  title: string;
  companyName: string;
  locationCity?: string;
  jobType: string;
  experienceLevel: string;
  jobStatus: string;
  postedAt: Date;
  salaryMin?: number;
  salaryMax?: number;
  isRemote: boolean;
}

@Component({
  selector: 'app-latest-jobs',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './latest-jobs.component.html',
  styleUrls: ['./latest-jobs.component.scss'],
})
export class LatestJobsComponent implements OnInit {
  jobs: JobSummaryDto[] = [];
  visibleJobsCount:number = 3; //عدد الكروت الظاهرة افتراضيا
  isSmallScreen: boolean = false;

  ngOnInit(): void {
    // محاكاة بيانات من الـ API
    this.jobs = [
      {
        jobId: 1,
        title: 'UI/UX Designer',
        companyName: 'Prootech Agency ',
        locationCity: 'سوريا',
        jobType: 'دوام كامل',
        experienceLevel: 'التصميم',
        jobStatus: 'متاح', 
        postedAt: new Date(),
        salaryMin: 1500,
        salaryMax: 600,
        isRemote: true
      },
     
      {
        jobId: 2,
        title: 'UI/UX Designer',
        companyName: 'Prootech Agency',
        locationCity: 'سوريا',
        jobType: 'دوام كامل',
        experienceLevel: 'التصميم',
        jobStatus: 'غير متاحة',
        postedAt: new Date(),
        salaryMin: 1500,
        salaryMax: 300,
        isRemote: false
      },
      {
        jobId: 3,
        title: 'UI/UX Designer',
        companyName: 'شركة ما',
        locationCity: 'سوريا',
        jobType: 'دوام كامل',
        experienceLevel: 'التصميم',
        jobStatus: 'غير متاحة',
        postedAt: new Date(),
        salaryMin: 1500,
        salaryMax: 1500,
        isRemote: false
      },
      {
        jobId: 4,
        title: 'UI/UX Designer',
        companyName: 'شركة ما',
        locationCity: 'سوريا',
        jobType: 'دوام كامل',
        experienceLevel: 'التصميم',
        jobStatus: 'غير متاحة',
        postedAt: new Date(),
        salaryMin: 1500,
        salaryMax: 1500,
        isRemote: true
      },
      {
        jobId: 5,
        title: 'UI/UX Designer',
        companyName: 'شركة ما',
        locationCity: 'سوريا',
        jobType: 'دوام كامل',
        experienceLevel: 'التصميم',
        jobStatus: 'غير متاحة',
        postedAt: new Date(),
        salaryMin: 1500,
        salaryMax: 1500,
        isRemote: false
      },
      {
        jobId: 6,
        title: 'UI/UX Designer',
        companyName: 'شركة ما',
        locationCity: 'سوريا',
        jobType: 'دوام كامل',
        experienceLevel: 'التصميم',
        jobStatus: 'غير متاحة',
        postedAt: new Date(),
        salaryMin: 1500,
        salaryMax: 1500,
        isRemote: false
      },
      {
        jobId: 7,
        title: 'UI/UX Designer',
        companyName: 'Prootech Agency',
        locationCity: 'سوريا',
        jobType: 'دوام كامل',
        experienceLevel: 'التصميم',
        jobStatus: 'غير متاحة',
        postedAt: new Date(),
        salaryMin: 1500,
        salaryMax: 300,
        isRemote: false
      },
      {
        jobId: 8,
        title: 'UI/UX Designer',
        companyName: 'Prootech Agency',
        locationCity: 'سوريا',
        jobType: 'دوام كامل',
        experienceLevel: 'التصميم',
        jobStatus: 'غير متاحة',
        postedAt: new Date(),
        salaryMin: 1500,
        salaryMax: 300,
        isRemote: false
      },
      {
        jobId: 9,
        title: 'UI/UX Designer',
        companyName: 'Prootech Agency',
        locationCity: 'سوريا',
        jobType: 'دوام كامل',
        experienceLevel: 'التصميم',
        jobStatus: 'غير متاحة',
        postedAt: new Date(),
        salaryMin: 1500,
        salaryMax: 300,
        isRemote: false
      },
    ];
    this.checkScreenSize();
  }

  @HostListener('window:resize', ['$event'])
  onResize(): void {
    this.checkScreenSize();
  }

  checkScreenSize() {
    this.isSmallScreen = window.innerWidth <= 768;
    if (this.isSmallScreen) {
      this.visibleJobsCount = 3; // عند الشاشات الصغيرة يظهر 3 كروت
    } else {
      this.visibleJobsCount = this.jobs.length; // على الشاشات الكبيرة تظهر كل الكروت
    }
  }


  get visibleJobs():JobSummaryDto[]{
    return this.jobs.slice(0,this.visibleJobsCount);
  }

  showMore():void{
    this.visibleJobsCount=this.jobs.length; //عرض كل الوظائف عند الضغط على زر المزيد
  }

}