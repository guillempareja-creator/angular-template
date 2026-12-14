import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { provideTranslateService } from '@ngx-translate/core';

import { APP_NAME_KEY, TITLE_SEPARATOR } from './i18n.constants';
import { TranslatedTitleStrategy } from './translated-title.strategy';

@Component({
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class EmptyPageComponent {}

describe('TranslatedTitleStrategy', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'with-title',
            title: 'page.title',
            component: EmptyPageComponent,
          },
          { path: 'without-title', component: EmptyPageComponent },
        ]),
        provideTranslateService(),
        { provide: TitleStrategy, useExisting: TranslatedTitleStrategy },
      ],
    });
  });

  it.each([
    {
      url: '/with-title',
      expected: `page.title${TITLE_SEPARATOR}${APP_NAME_KEY}`,
    },
    { url: '/without-title', expected: APP_NAME_KEY },
  ])('sets "$expected" as the title of $url', async ({ url, expected }) => {
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl(url);

    expect(TestBed.inject(Title).getTitle()).toBe(expected);
  });
});
