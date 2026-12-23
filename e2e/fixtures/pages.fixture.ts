import { copyFile, mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';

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

type StudioWorker = { studioUrl: string; withPrototypes: boolean };

async function copyStudioFiles(source: string, target: string): Promise<void> {
  await mkdir(target, { recursive: true });
  for (const entry of await readdir(source, { withFileTypes: true })) {
    if (entry.isFile()) {
      await copyFile(join(source, entry.name), join(target, entry.name));
    }
  }
}

export const pagesTest = base.extend<PageFixtures, StudioWorker>({
  withPrototypes: [false, { scope: 'worker', option: true }],
  studioUrl: [
    async ({ withPrototypes }, use) => {
      const { createServer } = await import('vite');
      // Keep the studio's relative Sass imports, but never load or mutate project designs.
      const root = await mkdtemp(resolve('.studio-'));
      try {
        await copyStudioFiles('design', root);
        if (withPrototypes) {
          for (const folder of ['components', 'components/controls', 'pages']) {
            await copyStudioFiles(
              join('e2e/fixtures/design', folder),
              join(root, folder),
            );
          }
        }
        const server = await createServer({
          root,
          cacheDir: join(root, 'node_modules', '.vite'),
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
      } finally {
        await rm(root, { recursive: true, force: true });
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
