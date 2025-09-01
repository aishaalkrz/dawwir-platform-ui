import { Route } from '@angular/router';
import { HomePageComponent } from './pages/home/home-page.component';
import { LoginFormComponent } from '../../libs/features/auth/login-form/login-form.component';
import { UserDashboardComponent } from './pages/user-dashboard/user-dashboard.component';
import { AdminDashboardComponent } from './pages/admin-dashboard/admin-dashboard.component';
import { CompanyDashboardComponent } from './pages/company-dashboard/company-dashboard.component';


export const appRoutes: Route[] = [

      { path: '', component: HomePageComponent, title: 'Homepage' },
      { path: 'login', component: LoginFormComponent },
      { path: 'user/dashboard', component: UserDashboardComponent },
      { path: 'admin/dashboard', component: AdminDashboardComponent },
      { path: 'company/dashboard', component: CompanyDashboardComponent }
];
