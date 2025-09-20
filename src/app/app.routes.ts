// app.routes.ts
import { Route } from '@angular/router';
import { HomePageComponent } from './pages/home/home-page.component';
import { LoginFormComponent } from '../../libs/features/auth/login-form/login-form.component';
import { UserDashboardComponent } from './pages/user-dashboard/user-dashboard.component';
import { AdminDashboardComponent } from './pages/admin-dashboard/admin-dashboard.component';
import { CompanyHomeComponent } from './pages/company-home/company-home.component';
import { RegisterComponent } from 'libs/features/auth/register/register.component';
import { CompanyRegisterFormComponent } from 'libs/features/auth/register/company-register/company-register-form.component';
import { UserRegisterFormComponent } from 'libs/features/auth/register/user-register/user-register-form.component';
import { ForgotPasswordComponent } from 'libs/features/auth/forget-password/forgot-password.component';
import { ResetPasswordComponent } from 'libs/features/auth/reset-password/reset-password.component';
import { StatisticsComponent } from './pages/home/statistics-platform/statistics-platform.component';
import { SearchJobComponent } from './pages/home/search-job/search-job.component';
import { LatestJobsComponent } from './pages/home/latest-jobs/latest-jobs.component';
import { ContactUsComponent } from './pages/home/contact-us/contact-us.component';
import { authGuard } from '../../libs/data-access/auth/auth.guard';
import { CompanyDashboardComponent } from './pages/company-home/company-dashboard/company-dashdoard.component';
import { CompanyAddMemberComponent } from './pages/company-home/company-dashboard/add-member/company-add-member.component';

export const appRoutes: Route[] = [
  { path: '', component: HomePageComponent, title: 'Homepage' },
  { path: 'login', component: LoginFormComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'user/dashboard', component: UserDashboardComponent },
  { path: 'admin/dashboard', component: AdminDashboardComponent },

  {
    path: 'company',
    children: [
      { canActivate: [authGuard] ,path: 'home', component: CompanyHomeComponent, title: 'Company Home' },

      // الداشبورد
      {
        canActivate: [authGuard],
        path: ':id/dashboard',
        component: CompanyDashboardComponent,
        title: 'Company Dashboard',
      },

      // صفحة إضافة موظّف
      {
        path: ':id/team/add',
      canActivate: [authGuard],
        component: CompanyAddMemberComponent,
        title: 'Add Team Member',
      },
      {
        path: ':id/jobs/add',
        canActivate: [authGuard],
        loadComponent: () =>
          import(
            './pages/company-home/company-dashboard/add-job/company-add-job.component'
          ).then((m) => m.CompanyAddJobComponent),
        title: 'Add Job',
      },
      {
      path: ':id/profile',
      canActivate: [authGuard],
      loadComponent: () =>
        import('./pages/company-home/company-dashboard/company-profile/company-profile.component')
          .then(m => m.CompanyProfileComponent)
    },


      { path: '', redirectTo: 'home', pathMatch: 'full' },
    ],
  },

  { path: 'user-register', component: UserRegisterFormComponent },
  { path: 'company-register', component: CompanyRegisterFormComponent },
  { path: 'forget-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'statistics-platform', component: StatisticsComponent },
  { path: 'search-job', component: SearchJobComponent },
  { path: 'latest-jobs', component: LatestJobsComponent },
  { path: 'contact-us', component: ContactUsComponent },
  { path: '**', redirectTo: '' },
];
