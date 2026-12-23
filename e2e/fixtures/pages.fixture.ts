import { test as base } from '@playwright/test';

import { StudioPage } from '../pages/design/studio.page';
import { MainPage } from '../pages/main/main.page';
import { LayoutPage } from '../pages/shared/layout.page';

/**
 * One fixture per Page Object (e2e/pages/{domain}/): a spec asks for
 * `{ mainPage }` instead of building it. Register new Page Objects here.
 */

type PageFixtures = {
  studio: StudioPage;
  layout: LayoutPage;
  mainPage: MainPage;
};

type StudioWorker = { studioUrl: string };

export const pagesTest = base.extend<PageFixtures, StudioWorker>({
  studioUrl: [
    async ({}, use) => {
      const { createServer } = await import('vite');
      const server = await createServer({
        root: 'design',
        server: { host: '127.0.0.1', port: 0, hmr: false },
      });
      try {
        await server.listen();
        const url = server.resolvedUrls?.local[0];
        if (!url) {
          throw new Error('No local URL for the design studio');
        }
        await use(url);
      } finally {
        await server.close();
      }
    },
    { scope: 'worker' },
  ],
  studio: async ({ studioUrl, page }, use) => {
    await use(new StudioPage(page, studioUrl));
  },
  layout: async ({ page }, use) => {
    await use(new LayoutPage(page));
  },
  mainPage: async ({ page }, use) => {
    await use(new MainPage(page));
  },
});
