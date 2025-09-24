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

// الغلاف
import { CompanyDashboardComponent } from './pages/company-home/company-dashboard/company-dashdoard.component';
// إضافة عضو (Standalone component)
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
      {
        path: 'home',
        canActivate: [authGuard],
        component: CompanyHomeComponent,
        title: 'Company Home',
      },

      {
        path: ':id',
        canActivate: [authGuard],
        children: [
          {
            path: 'dashboard',
            component: CompanyDashboardComponent,
            title: 'Company Dashboard',
            children: [
              { path: '', pathMatch: 'full', redirectTo: 'control-panel' },

              {
                path: 'control-panel',
                loadComponent: () =>
                  import(
                    './pages/company-home/company-dashboard/control-panel/company-control-panel.component'
                  ).then((m) => m.CompanyControlPanelComponent),
                title: 'Company Control Panel',
              },

              {
                path: 'team',
                loadComponent: () =>
                  import(
                    './pages/company-home/company-dashboard/team-list/company-team-list.component'
                  ).then((m) => m.CompanyTeamListComponent),
                title: 'Team',
              },

              {
                path: 'team/add',
                component: CompanyAddMemberComponent,
                title: 'Add Team Member',
              },

              // ==== Jobs (الترتيب مهم جداً) ====
              {
                path: 'jobs',
                loadComponent: () =>
                  import(
                    './pages/company-home/company-dashboard/jobs-list/company-jobs-list.component'
                  ).then((m) => m.CompanyJobsListComponent),
                title: 'Jobs',
              },

              {
                path: 'jobs/add',
                loadComponent: () =>
                  import(
                    './pages/company-home/company-dashboard/jobs-list/add-job/company-add-job.component'
                  ).then((m) => m.CompanyAddJobComponent),
                title: 'Add Job',
              },

              // قيّد الـ jobId بأرقام فقط
              {
                path: 'jobs/:jobId(\\d+)/edit',
                loadComponent: () =>
                  import(
                    './pages/company-home/company-dashboard/jobs-list/edit-job/company-edit-job.component'
                  ).then((m) => m.CompanyEditJobComponent),
                title: 'Edit Job',
              },

              {
                path: 'jobs/:jobId(\\d+)',
                loadComponent: () =>
                  import(
                    './pages/company-home/company-dashboard/jobs-list/job-details/company-job-details.component'
                  ).then((m) => m.CompanyJobDetailsComponent),
                title: 'Job Details',
              },

              // بقية الصفحات
              {
                path: 'orders',
                loadComponent: () =>
                  import(
                    './pages/company-home/company-dashboard/orders/company-orders.component'
                  ).then((m) => m.CompanyOrdersComponent),
                title: 'Orders',
              },

              {
                path: 'settings',
                loadComponent: () =>
                  import(
                    './pages/company-home/company-dashboard/settings/company-settings.component'
                  ).then((m) => m.CompanySettingsComponent),
                title: 'Settings',
              },

              {
                path: 'profile',
                loadComponent: () =>
                  import(
                    './pages/company-home/company-dashboard/company-profile/company-profile.component'
                  ).then((m) => m.CompanyProfileComponent),
                title: 'Company Profile',
              },
            ],
          },

          // /company/:id  →  /company/:id/dashboard
          { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
        ],
      },

      // /company → /company/home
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
