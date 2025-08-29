import { Route } from '@angular/router';
import { HomePageComponent } from './pages/home/home-page.component';
import { LoginFormComponent } from '../../libs/features/auth/login-form/login-form.component';

export const appRoutes: Route[] = [

      { path: '', component: HomePageComponent, title: 'Homepage' },
      { path: 'login', component: LoginFormComponent },
];
