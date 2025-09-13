/* eslint-disable @typescript-eslint/no-inferrable-types */
/* eslint-disable @angular-eslint/prefer-inject */
import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-user-register-form',
  imports: [],
  templateUrl: './user-register-form.component.html',
  styleUrl: './user-register-form.component.scss',
})
export class UserRegisterFormComponent {

  showPassword: boolean = false;
  showConfirmPassword: boolean = false;

  constructor(private router: Router) {}

  // Navigate to the registration page
  goToRegister() {
    this.router.navigate(['/register']);
  }

  


togglePasswordVisibility() {
  this.showPassword = !this.showPassword;
}

toggleConfirmPasswordVisibility() {
  this.showConfirmPassword = !this.showConfirmPassword;
}
}
