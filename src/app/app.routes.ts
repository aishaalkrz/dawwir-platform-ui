import { Route } from '@angular/router';
import { HomePageComponent } from './pages/home/home-page.component';
import { LoginFormComponent } from '../../libs/features/auth/login-form/login-form.component';
import { UserDashboardComponent } from './pages/user-dashboard/user-dashboard.component';
import { AdminDashboardComponent } from './pages/admin-dashboard/admin-dashboard.component';
import { CompanyDashboardComponent } from './pages/company-dashboard/company-dashboard.component';
import { RegisterComponent } from 'libs/features/auth/register/register.component';
import { CompanyRegisterFormComponent } from 'libs/features/auth/register/company-register/company-register-form.component';
import { UserRegisterFormComponent } from 'libs/features/auth/register/user-register/user-register-form.component';
import { ForgotPasswordComponent } from 'libs/features/auth/forget-password/forgot-password.component';
import { ResetPasswordComponent } from 'libs/features/auth/reset-password/reset-password.component';
import { AboutPlatformComponent } from './pages/home/about-platform/about-platform.component';
import { SearchJobComponent } from './pages/home/search-job/search-job.component';
import { LastedJobsComponent } from './pages/home/lasted-jobs/lasted-jobs.component';
import { ContactUsComponent } from './pages/home/contact-us/contact-us.component';

export const appRoutes: Route[] = [

      { path: '', component: HomePageComponent, title: 'Homepage' },
      { path: 'login', component: LoginFormComponent },
      { path: 'register', component: RegisterComponent },
      { path: 'user/dashboard', component: UserDashboardComponent },
      { path: 'admin/dashboard', component: AdminDashboardComponent },
      { path: 'company/dashboard', component: CompanyDashboardComponent },
      { path: 'user-register', component: UserRegisterFormComponent },
      { path: 'company-register', component: CompanyRegisterFormComponent },
      { path: 'forget-password', component: ForgotPasswordComponent },
      { path: 'reset-password', component: ResetPasswordComponent },
      { path: 'about-platform', component: AboutPlatformComponent },
      { path: 'search-job', component: SearchJobComponent },
      { path: 'lasted-jobs', component: LastedJobsComponent },
      { path: 'contact-us', component: ContactUsComponent },
      
];
