import { AppPath } from '@shared/enums/app-path.enum';
import { expect, test } from '../../fixtures';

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
});
