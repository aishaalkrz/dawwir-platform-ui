import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

// Router URLs can contain password-reset tokens; never log navigation payloads.
bootstrapApplication(AppComponent, appConfig)
  .catch(() => console.error('Application bootstrap failed'));
