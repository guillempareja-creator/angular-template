import { TITLE_SEPARATOR } from '@core/i18n/i18n.constants';
import { AppPath } from '@shared/enums/app-path.enum';

import { expect, test } from '../../fixtures';
import { TEXTS } from '../../support/i18n';

const UNKNOWN_ROUTE = '/does-not-exist';

test.describe('app navigation', () => {
  test(
    'redirects unknown routes to the main page',
    { tag: '@integrated' },
    async ({ page }) => {
      await page.goto(UNKNOWN_ROUTE);

      await expect(page).toHaveURL(new RegExp(`/${AppPath.MAIN}$`));
    },
  );

  test(
    'names the document after the page and the app',
    { tag: '@integrated' },
    async ({ mainPage, page }) => {
      await mainPage.goto();

      await expect(page).toHaveTitle(
        `${TEXTS.main.title}${TITLE_SEPARATOR}${TEXTS.app.name}`,
      );
    },
  );
});
