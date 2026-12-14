import type { Locator, Page } from '@playwright/test';

import { TEXTS } from '../../support/i18n';

/**
 * Page Object of the layout shared by every page (src/app/app.component and
 * the header and footer of src/app/shared/components).
 */
export class LayoutPage {
  public readonly skipToContentButton: Locator;
  public readonly mainContent: Locator;

  public constructor(private readonly page: Page) {
    this.skipToContentButton = page.getByRole('button', {
      name: TEXTS.app.skipToContent,
    });
    this.mainContent = page.getByRole('main');
  }

  /** First Tab of a page that has just loaded, as a keyboard user does. */
  public async pressTab(): Promise<void> {
    await this.page.keyboard.press('Tab');
  }

  public async skipToContent(): Promise<void> {
    await this.skipToContentButton.press('Enter');
  }
}
