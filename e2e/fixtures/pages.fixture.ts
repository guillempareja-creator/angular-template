import { test as base } from '@playwright/test';
import { MainPage } from '../pages/main/main.page';

/**
 * One fixture per Page Object (e2e/pages/{domain}/): a spec asks for
 * `{ mainPage }` instead of building it. Register new Page Objects here.
 */

type PageFixtures = {
  mainPage: MainPage;
};

export const pagesTest = base.extend<PageFixtures>({
  mainPage: async ({ page }, use) => {
    await use(new MainPage(page));
  },
});
