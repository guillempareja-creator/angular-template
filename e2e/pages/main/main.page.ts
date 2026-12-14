import type { Locator, Page } from '@playwright/test';

import { AppPath } from '@shared/enums/app-path.enum';

import { interpolate, TEXTS } from '../../support/i18n';

/**
 * Page Object of the main page (src/app/pages/main): locators and actions,
 * never assertions (they live in the specs).
 */
export class MainPage {
  public readonly heading: Locator;
  public readonly exampleTitle: Locator;
  public readonly loadingMessage: Locator;
  public readonly errorMessage: Locator;
  public readonly retryButton: Locator;

  public constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', {
      level: 1,
      name: interpolate(TEXTS.main.welcomeMessage, { appName: TEXTS.app.name }),
    });
    this.exampleTitle = page.getByRole('heading', {
      level: 2,
      name: TEXTS.main.exampleTitle,
    });
    this.loadingMessage = page.getByText(TEXTS.main.exampleLoading);
    this.errorMessage = page.getByRole('alert').filter({
      hasText: TEXTS.main.exampleError,
    });
    this.retryButton = page.getByRole('button', { name: TEXTS.common.retry });
  }

  public async goto(): Promise<void> {
    await this.page.goto(`/${AppPath.MAIN}`);
  }

  public async retry(): Promise<void> {
    await this.retryButton.click();
  }

  public exampleData(text: string): Locator {
    return this.page.getByText(text);
  }
}
