import texts from '../../../design/es.json' with { type: 'json' };
import { expect, test } from '../../fixtures';

test.use({ withPrototypes: true });

test.describe('design studio', () => {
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

  test('uses the theme swatch for the isolated primary action and its page variant', async ({
    studio,
    checkAccessibility,
  }) => {
    await studio.goto();
    const primary = texts.studio.roles['color-primary-500'];
    await studio.filter(primary);
    await expect(studio.samples).toHaveCount(1);
    await expect(studio.samples.first()).toContainText(primary);
    const color = await studio.sampleColor(primary);
    await studio.open('controls/actions');
    await expect(studio.primaryAction).toHaveCSS('background-color', color);
    await expect(studio.disabledAction).toBeDisabled();
    await checkAccessibility();
    await studio.follow(texts.studio.pages);
    await expect(studio.preview).toContainText(texts.studio.pages);
    await expect(studio.primaryAction).toHaveCSS('background-color', color);
    await expect(studio.disabledAction).toHaveCount(0);
  });

  test('keeps a long select and its arrow inside the mobile preview', async ({
    studio,
    page,
  }) => {
    await studio.goto();
    await studio.open('first');
    await studio.previewMobile();
    await expect(studio.viewport).toHaveCSS('width', '390px');
    await expect(studio.previewSelect).toBeInViewport({ ratio: 1 });
    await expect(studio.previewSelect).not.toHaveCSS(
      'background-image',
      'none',
    );
    await studio.previewSelect.press('End');
    await expect(studio.previewSelect).toHaveValue(texts.studio.mobile);

    await page.emulateMedia({ forcedColors: 'active' });
    await expect(studio.previewSelect).toHaveCSS('appearance', 'auto');
    await expect(studio.previewSelect).toHaveCSS('background-image', 'none');
    await page.emulateMedia({ forcedColors: null });
    await expect(studio.previewSelect).toBeInViewport({ ratio: 1 });
  });

  test('navigates inside the prototype, preserving its viewport and exposing nested sources', async ({
    studio,
    page,
    checkAccessibility,
  }) => {
    await studio.goto();
    await expect(page.getByRole('navigation')).not.toContainText(
      texts.studio.startHint,
    );
    await studio.open('first');
    await studio.previewMobile();
    await page.reload();
    await expect(studio.viewport).toHaveCSS('width', '390px');
    await expect(studio.preview).toHaveCSS('width', '390px');
    await expect(studio.preview).toContainText(texts.studio.present);
    await checkAccessibility();

    await studio.follow(texts.studio.present);
    await expect(studio.preview).toContainText(texts.studio.components);
    await expect(studio.viewport).toHaveCSS('width', '390px');
    await expect(studio.preview).toHaveCSS('width', '390px');
    await studio.follow(texts.studio.close);
    await expect(studio.preview).toContainText(texts.studio.pages);
    await studio.showCode();
    await expect(studio.source).toContainText('design/pages/first.html');
    await expect(studio.source).toContainText('design/components/next.scss');
    await expect(studio.source).toContainText(
      'design/components/controls/actions.scss',
    );
  });
});
