import texts from '../../../design/es.json' with { type: 'json' };
import { expect, test } from '../../fixtures';

test('starts with tokens and guidance instead of empty libraries', async ({
  studio,
  page,
}) => {
  await studio.goto();
  const navigation = page.getByRole('navigation');
  await expect(navigation).toContainText(texts.studio.startHint);
  await expect(navigation).not.toContainText(texts.studio.controls);
  await expect(navigation).not.toContainText(texts.studio.components);
  await expect(navigation).not.toContainText(texts.studio.pages);
  await expect(studio.samples.first()).toBeVisible();
});
