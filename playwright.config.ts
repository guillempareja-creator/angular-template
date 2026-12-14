import { defineConfig, devices } from '@playwright/test';

import type { ApiMockOptions } from './e2e/fixtures/network.fixture';

const MOCKED_PORT = 4300;
const MOCKED_BASE_URL = `http://localhost:${MOCKED_PORT}`;
// Absorbs one-off flakiness of the CI machines; locally a failure fails at once
const CI_RETRIES = 2;
// Tag of the tests that also run against a real environment (allowed tags: eslint.config.mjs)
const INTEGRATED_TAG = /@integrated/;
const integratedBaseUrl = process.env['E2E_BASE_URL'] ?? '';
const isIntegrated = integratedBaseUrl !== '';
const isCi = Boolean(process.env['CI']);

/**
 * End-to-end tests in two modes (docs/architecture/testing.md §3):
 * - mocked (default): `npm run e2e` serves the app with `npm run start:e2e`
 *   and the API is mocked with the fake backend handlers (e2e/fixtures/).
 * - integrated: `E2E_BASE_URL=https://… npm run e2e` runs only the tests
 *   tagged `@integrated` against a deployed environment, without mocks.
 * First time: `npm run e2e:install`; debug with `npm run e2e:ui`.
 */
export default defineConfig<ApiMockOptions>({
  testDir: './e2e/specs',
  fullyParallel: true,
  forbidOnly: isCi,
  retries: isCi ? CI_RETRIES : 0,
  reporter: [[isCi ? 'github' : 'list'], ['html', { open: 'never' }]],
  ...(isIntegrated && { grep: INTEGRATED_TAG }),
  use: {
    baseURL: isIntegrated ? integratedBaseUrl : MOCKED_BASE_URL,
    isApiMocked: !isIntegrated,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  ...(!isIntegrated && {
    webServer: {
      command: 'npm run start:e2e',
      url: MOCKED_BASE_URL,
      reuseExistingServer: !isCi,
      timeout: 180_000,
    },
  }),
});
