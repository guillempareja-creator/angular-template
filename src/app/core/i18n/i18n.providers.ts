import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import {
  type EnvironmentProviders,
  inject,
  LOCALE_ID,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';

import {
  provideTranslateLoader,
  provideTranslateService,
  TranslateService,
} from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';

import { BundledTranslateLoader } from './bundled-translate.loader';
import { DEFAULT_LANGUAGE, DEFAULT_LOCALE } from './i18n.constants';

/**
 * Registers ngx-translate and the Angular locale (date, number and currency
 * pipes), and blocks the first render until the default translations are
 * loaded so `translate.instant()` is always safe to use.
 */
export function provideI18n(): EnvironmentProviders {
  registerLocaleData(localeEs, DEFAULT_LOCALE);

  return makeEnvironmentProviders([
    { provide: LOCALE_ID, useValue: DEFAULT_LOCALE },
    provideTranslateService({
      loader: provideTranslateLoader(() => new BundledTranslateLoader()),
      fallbackLang: DEFAULT_LANGUAGE,
    }),
    provideAppInitializer(() =>
      firstValueFrom(inject(TranslateService).use(DEFAULT_LANGUAGE)),
    ),
  ]);
}
