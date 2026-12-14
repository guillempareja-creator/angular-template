import { expect, test } from '../../fixtures';

test.describe('app: skip to content', () => {
  test(
    'lets keyboard users jump over the header to the main content',
    { tag: '@integrated' },
    async ({ layout, mainPage, checkAccessibility }) => {
      await mainPage.goto();
      await expect(layout.skipToContentButton).not.toBeInViewport();

      await layout.pressTab();

      await expect(layout.skipToContentButton).toBeFocused();
      await expect(layout.skipToContentButton).toBeInViewport();
      await checkAccessibility();

      await layout.skipToContent();

      await expect(layout.mainContent).toBeFocused();
    },
  );
});
