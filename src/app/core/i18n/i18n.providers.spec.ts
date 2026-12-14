import { ApplicationInitStatus, LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { TranslateService } from '@ngx-translate/core';

import { APP_NAME_KEY, DEFAULT_LOCALE } from './i18n.constants';
import { provideI18n } from './i18n.providers';

describe('provideI18n', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideI18n()],
    });
  });

  it('sets the application locale', () => {
    expect(TestBed.inject(LOCALE_ID)).toBe(DEFAULT_LOCALE);
  });

  it('loads the default language from the bundle before the app starts', async () => {
    const translate = TestBed.inject(TranslateService);

    await TestBed.inject(ApplicationInitStatus).donePromise;

    expect(translate.instant(APP_NAME_KEY)).toBe('App Template');
  });
});
