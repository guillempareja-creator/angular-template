import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { type RouterStateSnapshot, TitleStrategy } from '@angular/router';

import { TranslateService } from '@ngx-translate/core';

import { translateText } from '@shared/utils/i18n.utils';

import { APP_NAME_KEY, TITLE_SEPARATOR } from './i18n.constants';

/**
 * Document title of every navigation: the route `title` (an i18n key)
 * followed by the app name (`Inicio · App Template`), or only the app name.
 * Screen readers announce it on each navigation (WCAG 2.4.2).
 */
@Injectable({ providedIn: 'root' })
export class TranslatedTitleStrategy extends TitleStrategy {
  // Injections
  private readonly title = inject(Title);
  private readonly translate = inject(TranslateService);

  // Methods
  public override updateTitle(snapshot: RouterStateSnapshot): void {
    const appName = translateText(this.translate, APP_NAME_KEY);
    const pageKey = this.buildTitle(snapshot);

    if (pageKey === undefined) {
      this.title.setTitle(appName);
      return;
    }

    const pageName = translateText(this.translate, pageKey);
    this.title.setTitle(`${pageName}${TITLE_SEPARATOR}${appName}`);
  }
}
