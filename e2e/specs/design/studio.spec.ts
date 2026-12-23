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

  test('uses the theme swatch for the isolated primary action and its page variant', async ({
    studio,
    checkAccessibility,
  }) => {
    await studio.goto();
    const primary = texts.studio.roles['color-nexo-primary'];
    await expect(studio.samples.first()).toContainText(primary);
    const color = await studio.sampleColor(primary);
    await studio.open(texts.components['nexo/controls/buttons']);
    await expect(studio.copyLink).toHaveCSS('background-color', color);
    await expect(studio.disabledSubmit).toBeDisabled();
    await checkAccessibility();
    await studio.follow(texts.nexo.form.submit);
    await expect(studio.preview).toContainText(texts.nexo.created);
    await expect(studio.copyLink).toHaveCSS('background-color', color);
    await expect(studio.disabledSubmit).toHaveCount(0);
  });

  test('navigates inside the prototype, preserving its viewport and exposing nested sources', async ({
    studio,
    page,
    checkAccessibility,
  }) => {
    await studio.goto();
    await studio.open(texts.pages['nexo/start']);
    await studio.previewMobile();
    await page.reload();
    await expect(studio.viewport).toHaveCSS('width', '390px');
    await expect(studio.preview).toContainText(texts.nexo.pulse.short);
    await checkAccessibility();

    await studio.follow(texts.nexo.all);
    await expect(studio.preview).toContainText(texts.nexo.history.active);
    await expect(studio.viewport).toHaveCSS('width', '390px');
    await studio.follow(texts.nexo.add);
    await expect(studio.preview).toContainText(texts.nexo.hero.title);
    await studio.showCode();
    await expect(studio.source).toContainText('design/pages/nexo/start.html');
    await expect(studio.source).toContainText(
      'design/components/nexo/list.scss',
    );
  });

  test('shortens a custom URL and previews the copy confirmation', async ({
    studio,
    checkAccessibility,
  }) => {
    await studio.goto();
    await studio.open(texts.pages['nexo/start']);
    await studio.previewMobile();
    await studio.destination.fill(texts.nexo.kit.url);
    await studio.customizeLink();
    await checkAccessibility();
    await studio.follow(texts.nexo.form.submit);
    await expect(studio.preview).toContainText(texts.nexo.created);
    await expect(studio.preview).toContainText(texts.nexo.kit.short);
    await studio.follow(texts.nexo.copy);
    await expect(studio.preview).toContainText(texts.nexo.copied);
    await studio.follow(texts.nexo.nav.links);
    await studio.follow(texts.nexo.history.expired);
    await expect(studio.preview).toContainText(texts.nexo.history.unavailable);
  });

  test('allows keyboard users to skip navigation and correct an invalid URL', async ({
    studio,
    checkAccessibility,
  }) => {
    await studio.goto();
    await studio.open(texts.pages['nexo/start']);
    await studio.skipNavigation();
    await expect(studio.preview).toBeFocused();
    await studio.destination.fill(texts.nexo.form.wrong);
    await studio.destination.press('Tab');
    await studio.follow(texts.nexo.form.submit);
    await expect(studio.preview).toContainText(texts.nexo.form.invalidTitle);
    await checkAccessibility();
    await studio.destination.fill(texts.nexo.kit.url);
    await studio.follow(texts.nexo.form.submit);
    await expect(studio.preview).toContainText(texts.nexo.created);
  });
});
