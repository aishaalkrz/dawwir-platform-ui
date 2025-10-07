// main.ts
import { importProvidersFrom } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';
import {
  Router,
  NavigationStart,
  NavigationEnd,
  NavigationCancel,
  NavigationError,
} from '@angular/router';

bootstrapApplication(AppComponent, {
  providers: [
    ...appConfig.providers,
    importProvidersFrom(BrowserAnimationsModule),
  ],
}).then(appRef => {
  const router = appRef.injector.get(Router);
  router.events.subscribe(e => {
    if (e instanceof NavigationStart)  console.log('[Router] start →', e.url);
    if (e instanceof NavigationEnd)    console.log('[Router] end   →', e.urlAfterRedirects);
    if (e instanceof NavigationCancel) console.warn('[Router] cancel', e);
    if (e instanceof NavigationError)  console.error('[Router] error', e);
  });
});
