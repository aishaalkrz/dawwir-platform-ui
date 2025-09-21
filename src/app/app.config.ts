import {
  ApplicationConfig,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { appRoutes } from './app.routes';
import {provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideToastr } from 'ngx-toastr';
import { authInterceptor } from '../../libs/data-access/auth/auth.interceptor';
import { provideAnimations } from '@angular/platform-browser/animations';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(appRoutes),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideAnimations(),
    provideToastr({
      positionClass: 'toast-top-right', // مكان الظهور
      closeButton: true,
      progressBar: true,
      timeOut: 5000,
      extendedTimeOut: 2000,
      tapToDismiss: true,
      preventDuplicates: true,
      easeTime: 300, // وقت الانيميشن
      enableHtml: true,
    }),
  ],
};
