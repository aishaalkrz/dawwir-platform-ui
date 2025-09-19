/* eslint-disable @angular-eslint/prefer-inject */
import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-company-home',
  imports: [],
  templateUrl: './company-home.component.html',
  styleUrl: './company-home.component.scss',
})
export class CompanyHomeComponent {

   constructor(private router : Router){}

goToCompanyDashboard() {
  this.router.navigate(['/company/dashboard']);
}

}
