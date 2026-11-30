import type { Locator, Page } from '@playwright/test';
import { AppPath } from '@shared/enums/app-path.enum';

/**
 * Page Object of the main page (src/app/pages/main): locators and actions,
 * never assertions (they live in the specs).
 */
export class MainPage {
  public readonly heading: Locator;
  public readonly exampleTitle: Locator;
  public readonly loadingMessage: Locator;

  public constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', {
      level: 1,
      name: /App Template/,
    });
    this.exampleTitle = page.getByRole('heading', {
      level: 2,
      name: 'Llamada de ejemplo a la API',
    });
    this.loadingMessage = page.getByText('Cargando…');
  }

  public async goto(): Promise<void> {
    await this.page.goto(`/${AppPath.MAIN}`);
  }

  public exampleData(text: string): Locator {
    return this.page.getByText(text);
  }
}
