/* eslint-disable @angular-eslint/prefer-inject */
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-register.component',
  imports: [],
  templateUrl: './register.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './register.component.scss'
})
export class RegisterComponent {
 
  constructor( private router: Router){}
  
  goToHome() {
    this.router.navigate(['']);
  }

   goToUserRegister() {
    this.router.navigate(['/user-register']);
  }
   goToCompanyRegister() {
    this.router.navigate(['/company-register']);
  }
}
