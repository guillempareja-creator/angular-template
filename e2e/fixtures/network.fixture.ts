import { defineNetworkFixture, type NetworkFixture } from '@msw/playwright';
import { test as base } from '@playwright/test';

import { handlers } from '../../src/fake-backend/handlers';
import { failUnmockedApiRequest } from '../../src/fake-backend/unhandled-requests';

/**
 * API mocking for the e2e tests with the handlers of the fake backend
 * (src/fake-backend/handlers), intercepted by Playwright instead of the
 * Service Worker. A request to an API without a handler fails (a missing
 * mock must not look like a backend error). `isApiMocked` is set by
 * playwright.config.ts: `false` when the tests run against a real environment
 * (`E2E_BASE_URL`). docs/architecture/testing.md §3.
 */

export type ApiMockOptions = {
  isApiMocked: boolean;
};

type NetworkFixtures = {
  apiMock: NetworkFixture | null;
  network: NetworkFixture;
};

export const networkTest = base.extend<ApiMockOptions & NetworkFixtures>({
  isApiMocked: [true, { option: true }],
  apiMock: [
    async ({ context, isApiMocked }, use) => {
      if (!isApiMocked) {
        await use(null);
        return;
      }

      const apiMock = defineNetworkFixture({
        context,
        handlers,
        onUnhandledFrame: failUnmockedApiRequest,
      });
      await apiMock.enable();
      // No `disable()`: it would let in-flight requests through to the dev
      // server. The routes die with the per-test browser context.
      await use(apiMock);
    },
    { auto: true },
  ],
  // Per-test overrides: `network.use(http.get(url, () => HttpResponse.json(…)))`
  network: async ({ apiMock }, use) => {
    if (apiMock === null) {
      throw new Error(
        'Network overrides need the mocked API: a test that uses `network` cannot be tagged @integrated.',
      );
    }
    await use(apiMock);
  },
});
