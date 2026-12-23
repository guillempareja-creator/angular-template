import type { Locator, Page } from '@playwright/test';

import { AppPath } from '@shared/enums/app-path.enum';

import { interpolate, TEXTS } from '../../support/i18n';

/**
 * Page Object of the main page (src/app/pages/main): locators and actions,
 * never assertions (they live in the specs).
 */
export class MainPage {
  public readonly heading: Locator;

  public constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', {
      level: 1,
      name: interpolate(TEXTS.main.welcomeMessage, { appName: TEXTS.app.name }),
    });
  }

  public async goto(): Promise<void> {
    await this.page.goto(`/${AppPath.MAIN}`);
  }
}
