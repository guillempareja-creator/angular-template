import { expect, mergeTests } from '@playwright/test';

import { accessibilityTest } from './accessibility.fixture';
import { networkTest } from './network.fixture';
import { pagesTest } from './pages.fixture';

/**
 * The only `test` and `expect` of the e2e specs (ESLint forbids importing them
 * from `@playwright/test`): automatic accessibility check, API mocked with the
 * fake backend and the Page Objects as fixtures.
 */
export const test = mergeTests(accessibilityTest, networkTest, pagesTest);

export { expect };
