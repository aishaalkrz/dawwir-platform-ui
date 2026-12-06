import { IconComponent } from 'libs/shared/ui/icons/icon.component';
/* eslint-disable @angular-eslint/prefer-inject */
import { Component, DOCUMENT, Inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HomeHeroComponent } from './home-hero/home-hero.component';
import { HeaderComponent } from '../../../../libs/shared/ui/header/header.component';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { SearchJobComponent } from './search-job/search-job.component';
import { LatestJobsComponent } from './latest-jobs/latest-jobs.component';
import { JobSearchDto } from 'src/app/models/jobs.model';

@Component({
  selector: 'app-home-page',
  imports: [IconComponent, CommonModule, HomeHeroComponent, HeaderComponent, SearchJobComponent, LatestJobsComponent, RouterLink, RouterLinkActive],
  templateUrl: './home-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {


    activeHeaderSection = 'search-job-sec';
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
    this.activeHeaderSection = id;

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