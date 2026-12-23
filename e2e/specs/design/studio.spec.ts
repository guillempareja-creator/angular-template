import texts from '../../../design/es.json' with { type: 'json' };
import { expect, test } from '../../fixtures';

test.describe('design studio', () => {
  // Reuse one Vite server and Sass compilation across isolated browser contexts.
  test.describe.configure({ mode: 'default' });

  test('filters real Sass tokens without showing page controls', async ({
    studio,
  }) => {
    await studio.goto();
    await expect(studio.actions).toBeHidden();
    await studio.filter('$color-primary-500');
    await expect(studio.samples).toHaveCount(1);
    await expect(studio.samples).toContainText('$color-primary-500');

    await studio.open(texts.studio.groups.spacing);
    await studio.filter('$spacing-md');
    await expect(studio.samples).toHaveCount(1);
    await expect(studio.samples).toContainText('$spacing-md');
  });

  test('navigates inside the prototype, preserving its viewport and exposing nested sources', async ({
    studio,
    page,
    checkAccessibility,
  }) => {
    await studio.goto();
    await studio.open(texts.pages.catalog);
    await studio.previewMobile();
    await page.reload();
    await expect(studio.preview).toHaveCSS('width', '390px');
    await expect(studio.preview).toContainText(texts.shop.third);
    await checkAccessibility();

    await studio.follow(texts.shop.discover);
    await expect(studio.preview).toContainText(texts.shop.description);
    await expect(studio.preview).toHaveCSS('width', '390px');
    await studio.follow(texts.shop.back);
    await expect(studio.preview).toContainText(texts.shop.headline);
    await studio.showCode();
    await expect(studio.source).toContainText('design/pages/catalog.html');
    await expect(studio.source).toContainText('design/components/pen.scss');
  });
});
