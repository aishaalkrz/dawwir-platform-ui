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
  constructor(private router: Router) {}

  // Navigate to the registration page
  goToRegister() {
    this.router.navigate(['/register']);
  }
}
