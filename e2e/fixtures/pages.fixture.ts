import { test as base } from '@playwright/test';

import { MainPage } from '../pages/main/main.page';
import { LayoutPage } from '../pages/shared/layout.page';

/**
 * One fixture per Page Object (e2e/pages/{domain}/): a spec asks for
 * `{ mainPage }` instead of building it. Register new Page Objects here.
 */

type PageFixtures = {
  layout: LayoutPage;
  mainPage: MainPage;
};

export const pagesTest = base.extend<PageFixtures>({
  layout: async ({ page }, use) => {
    await use(new LayoutPage(page));
  },
  mainPage: async ({ page }, use) => {
    await use(new MainPage(page));
  },
});
