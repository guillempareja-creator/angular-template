import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  type ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';

import { provideI18n } from '@core/i18n/i18n.providers';
import { TranslatedTitleStrategy } from '@core/i18n/translated-title.strategy';
import { httpInterceptor } from '@core/interceptors/http.interceptor';

import { AppComponent } from './app.component';
import { routes } from './app.routes';

const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
    ),
    { provide: TitleStrategy, useExisting: TranslatedTitleStrategy },
    provideHttpClient(withInterceptors([httpInterceptor])),
    provideI18n(),
  ],
};

export async function startApp(): Promise<void> {
  await bootstrapApplication(AppComponent, appConfig);
}
