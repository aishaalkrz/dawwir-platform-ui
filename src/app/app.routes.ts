/* eslint-disable @typescript-eslint/no-unused-vars */
import { Route } from '@angular/router';
import { HomePageComponent } from './pages/home/home-page.component';
import { LoginFormComponent } from '../../libs/features/auth/login-form/login-form.component';
import { CompanyHomeComponent } from './pages/company-home/company-home.component';
import { RegisterComponent } from 'libs/features/auth/register/register.component';
import { CompanyRegisterFormComponent } from 'libs/features/auth/register/company-register/company-register-form.component';
import { UserRegisterFormComponent } from 'libs/features/auth/register/user-register/user-register-form.component';
import { ForgotPasswordComponent } from 'libs/features/auth/forget-password/forgot-password.component';
import { ResetPasswordComponent } from 'libs/features/auth/reset-password/reset-password.component';
import { AboutPlatformComponent } from './pages/home/about-platform/about-platform.component';
import { SearchJobComponent } from './pages/home/search-job/search-job.component';
import { LatestJobsComponent } from './pages/home/latest-jobs/latest-jobs.component';
import { ContactUsComponent } from './pages/home/contact-us/contact-us.component';

import { authGuard   } from '../../libs/data-access/auth/auth.guard';
import {  AdminGuard  } from '../../libs/data-access/auth/admin.guard';

// import { roleGuard } from '../../libs/data-access/auth/role.guard'; // لم نعد نحتاجه هنا
import { CompanyDashboardComponent } from './pages/company-home/company-dashboard/company-dashdoard.component';
import { CompanyAddMemberComponent } from './pages/company-home/company-dashboard/add-member/company-add-member.component';
import { UserHomeComponent } from './pages/user-home/user-home.component';
import { AdminDashboardComponent } from './pages/admin-dashboard/admin-dashboard.component';

// ★ الحارس الجديد
import { CompanyManageGuard } from 'libs/data-access/auth/company-manage.guard';

export const appRoutes: Route[] = [
  { path: '', component: HomePageComponent, title: 'Homepage' },
  { path: 'login', component: LoginFormComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'user-register', component: UserRegisterFormComponent },
  { path: 'company-register', component: CompanyRegisterFormComponent },
  { path: 'forget-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'about-platform', component: AboutPlatformComponent },
  { path: 'search-job', component: SearchJobComponent },
  { path: 'latest-jobs', component: LatestJobsComponent },
  { path: 'contact-us', component: ContactUsComponent },

  {
  path: 'admin',
  title: 'Admin Dashboard',
  canActivate: [AdminGuard],
  loadComponent: () =>
        import('./pages/admin-dashboard/admin-dashboard.component')
          .then(m => m.AdminDashboardComponent),
      
      children: [
        { path: '', pathMatch: 'full', redirectTo: 'control-panel' }, 
        {
          path: 'control-panel',
          title: 'لوحة التحكم',
          loadComponent: () =>
            import('./pages/admin-dashboard/control-panel/admin-control-panel.component')
              .then(m => m.AdminControlPanelComponent),
        },
        {
          path: 'users',
          title: 'إدارة المستخدمين',
          loadComponent: () =>
            import('./pages/admin-dashboard/control-panel/list-users/list-users.component')
              .then(m => m.ListUsersComponent),
        },
        {
          path: 'companies',
          title: 'الشركات',
          loadComponent: () =>
            import('./pages/admin-dashboard/control-panel/list-companies/list-companies.component')
              .then(m => m.ListCompaniesComponent),
        },

         {
          path: 'companies/:companyId',
          title: 'تفاصيل الشركة',
          loadComponent: () =>
            import('./pages/admin-dashboard/control-panel/list-companies/company-detail/admin-company-detail-page.component')
              .then(m => m.AdminCompanyDetailPageComponent),
        },
        {
          path: 'settings',
          title: 'الإعدادات',
          loadComponent: () =>
            import('./pages/admin-dashboard/control-panel/settings/admin-settings.component')
              .then(m => m.AdminSettingsComponent),
        },
        // {
        //   path: 'orders',
        //   title: 'الطلبات',
        //   loadComponent: () =>
        //     import('./pages/admin/orders/admin-orders.component')
        //       .then(m => m.AdminOrdersComponent),
        // },
        // {
        //   path: 'reviews',
        //   title: 'التقييمات',
        //   loadComponent: () =>
        //     import('./pages/admin/reviews/admin-reviews.component')
        //       .then(m => m.AdminReviewsComponent),
        // },
        // // settings… إلخ
      ],
    },


  // ================= المستخدم =================
  {
    path: 'user',
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      { path: 'home', component: UserHomeComponent, title: 'User Home' },

      {
        path: 'jobs',
        title: 'Jobs',
        loadComponent: () =>
          import('./pages/user-home/user-dashboard/jobs/user-jobs.component').then(m => m.UserJobsComponent),
      },
      {
        path: 'companies',
        title: 'Companies',
        loadComponent: () =>
          import('./pages/user-home/user-dashboard/companies/list-copmany.component').then(m => m.ListCompanyComponent),
      },
      {
        path: 'companies/:companyId',
        title: 'Company Details',
        loadComponent: () =>
          import('./pages/user-home/user-dashboard/companies/company-detail/user-company-detail.component')
            .then(m => m.UserCompanyDetailComponent),
      },

      {
        path: 'jobs/:jobId',
        title: 'Job Details',
        loadComponent: () =>
          import('./pages/user-home/user-dashboard/jobs/job-detail/user-job-detail.component')
            .then(m => m.UserJobDetailComponent),
      },
      {
        path: ':id',
        children: [
          {
            path: 'dashboard',
            title: 'User Dashboard',
            loadComponent: () =>
              import('./pages/user-home/user-dashboard/user-dashboard.component').then(m => m.UserDashboardComponent),
            children: [
              {
                path: 'profile',
                title: 'My Profile',
                loadComponent: () =>
                  import('./pages/user-home/user-dashboard/user-profile/user-profile.component')
                    .then(m => m.UserProfileComponent),
              },
              {
                path: 'settings',
                title: 'User Settings',
                loadComponent: () =>
                  import('./pages/user-home/user-dashboard/settings/user-settings.component')
                    .then(m => m.UserSettingsComponent),
              },
              {
                path: 'control-panel',
                title: 'User Control Panel',
                loadComponent: () =>
                  import('./pages/user-home/user-dashboard/control-panel/user-control-panel.component')
                    .then(m => m.UserControlPanelComponent),
              },
              {
                path: 'jobs-saved',
                title: 'User Jobs Saved',
                loadComponent: () =>
                  import('./pages/user-home/user-dashboard/jobs-saved/user-saved-jobs.component')
                    .then(m => m.UserSavedJobsComponent),
              },
              { path: '', redirectTo: 'control-panel', pathMatch: 'full' },
            ],
          },
        ],
      },
    ],
  },

  // ================= الشركة =================
  {
    path: 'company',
    canActivate: [CompanyManageGuard],       // ★ بدل roleGuard(['company:'])
    canActivateChild: [CompanyManageGuard],  // ★ حماية الأبناء أيضًا
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },

      // لا يوجد :id هنا → الحارس يسمح فقط لو عنده أي شركة يُديرها (Owner/Admin/Recruiter/Manager)
      { path: 'home', component: CompanyHomeComponent, title: 'Company Home' },

      // مع :id → الحارس سيتأكد أن المستخدم يملك إدارة هذه الشركة بالتحديد
      {
        path: ':id/jobs',
        title: 'Company Jobs',
        loadComponent: () =>
          import('./pages/company-home/company-jobs/company-jobs.component').then(m => m.CompanyJobsComponent),
      },
      {
        path: ':id',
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
                  import('./pages/company-home/company-dashboard/control-panel/company-control-panel.component')
                    .then(m => m.CompanyControlPanelComponent),
                title: 'Company Control Panel',
              },
              {
                path: 'team',
                loadComponent: () =>
                  import('./pages/company-home/company-dashboard/team-list/company-team-list.component')
                    .then(m => m.CompanyTeamListComponent),
                title: 'Team',
              },
              {
                path: 'team/add',
                component: CompanyAddMemberComponent,
                title: 'Add Team Member',
              },
              {
                path: 'jobs',
                loadComponent: () =>
                  import('./pages/company-home/company-dashboard/jobs-list/company-jobs-list.component')
                    .then(m => m.CompanyJobsListComponent),
                title: 'Jobs',
              },
              {
                path: 'jobs/add',
                loadComponent: () =>
                  import('./pages/company-home/company-dashboard/jobs-list/add-job/company-add-job.component')
                    .then(m => m.CompanyAddJobComponent),
                title: 'Add Job',
              },
              {
                path: 'jobs/:jobId/edit',
                loadComponent: () =>
                  import('./pages/company-home/company-dashboard/jobs-list/edit-job/company-edit-job.component')
                    .then(m => m.CompanyEditJobComponent),
                title: 'Edit Job',
              },
              {
                path: 'jobs/:jobId',
                loadComponent: () =>
                  import('./pages/company-home/company-dashboard/jobs-list/job-details/company-job-details.component')
                    .then(m => m.CompanyJobDetailsComponent),
                title: 'Job Details',
              },
              {
                path: 'orders',
                loadComponent: () =>
                  import('./pages/company-home/company-dashboard/orders/company-orders.component')
                    .then(m => m.CompanyOrdersComponent),
                title: 'Orders',
              },
              {
                path: 'settings',
                loadComponent: () =>
                  import('./pages/company-home/company-dashboard/settings/company-settings.component')
                    .then(m => m.CompanySettingsComponent),
                title: 'Settings',
              },
              {
                path: 'profile',
                loadComponent: () =>
                  import('./pages/company-home/company-dashboard/company-profile/company-profile.component')
                    .then(m => m.CompanyProfileComponent),
                title: 'Company Profile',
              },
            ],
          },
          { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
        ],
      },
    ],
  },

  { path: '**', redirectTo: '' },
];