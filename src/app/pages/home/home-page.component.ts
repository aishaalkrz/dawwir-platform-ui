/* eslint-disable @angular-eslint/prefer-inject */
import { Component, DOCUMENT, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HomeHeroComponent } from './home-hero/home-hero.component';
import { HeaderComponent } from '../../../../libs/shared/ui/header/header.component';
import { Router } from '@angular/router';
import { SearchJobComponent } from './search-job/search-job.component';
import { LatestJobsComponent } from './latest-jobs/latest-jobs.component';
import { StatisticsComponent } from './statistics-platform/statistics-platform.component';
import { ContactUsComponent } from './contact-us/contact-us.component';
import { JobSearchDto } from 'libs/models/search-jobs.model';

@Component({
  selector: 'app-home-page',
  imports: [CommonModule , HomeHeroComponent , HeaderComponent , SearchJobComponent,LatestJobsComponent , StatisticsComponent,ContactUsComponent],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {


    private headerOffset = 80; 

  constructor(private router: Router , @Inject(DOCUMENT) private document: Document) {}

  goToLogin() {
    this.router.navigate(['/login']);
  }
  goToRegister() {
    this.router.navigate(['/register']);
  }
  goToLastedJob() {
    this.router.navigate(['/latest-jobs']);
  }

  goToSearchJob() {
    this.router.navigate(['/search-job']);
  }
   goToAboutPlatform() {
    this.router.navigate(['/statistics-platform']);
  }
    goToContactUs() {
    this.router.navigate(['/contact-us']);
  }
   scrollTo(id: string) {
    const el = this.document.getElementById(id);
    if (!el) return;

    // نحسب موضع القسم مع تعويض الهيدر
    const y = el.getBoundingClientRect().top + window.pageYOffset - this.headerOffset;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }

   currentCriteria?: JobSearchDto;

  onSearch(criteria: JobSearchDto) {
    this.currentCriteria = criteria;  // يمر للـ LatestJobs عبر @Input
    // ممكن أيضاً scroll إلى قسم النتائج:
    document.getElementById('latest-jobs-sec')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
}