import AxeBuilder from '@axe-core/playwright';
import { test as base, expect, type Page } from '@playwright/test';

/**
 * Shared `test` for every e2e spec (ESLint forbids importing it from
 * `@playwright/test`). It adds an automatic accessibility check: when a test
 * passes, axe analyses the final state of the page and fails the test on any
 * WCAG 2.2 A/AA violation. `checkAccessibility()` checks intermediate states
 * (a modal open, an error shown…). docs/architecture/accessibility.md.
 */

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const BLANK_PAGE = 'about:blank';

type AccessibilityFixtures = {
  checkAccessibility: () => Promise<void>;
  accessibilityAfterEach: undefined;
};

async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    .analyze();
  const summary = violations.map(
    (violation) =>
      `${violation.id} (${violation.impact ?? 'unknown'}): ${violation.help} → ${violation.nodes
        .map((node) => node.target.join(' '))
        .join(', ')}`,
  );

  expect(summary, 'Accessibility violations (WCAG 2.2 A/AA)').toEqual([]);
}

export const test = base.extend<AccessibilityFixtures>({
  checkAccessibility: async ({ page }, use) => {
    await use(() => expectNoViolations(page));
  },
  accessibilityAfterEach: [
    async ({ page }, use, testInfo) => {
      await use(undefined);

      const hasPassed = testInfo.status === testInfo.expectedStatus;
      if (!hasPassed || page.url() === BLANK_PAGE) {
        return;
      }
      await expectNoViolations(page);
    },
    { auto: true },
  ],
});

export { expect };
