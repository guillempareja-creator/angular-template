import { failUnmockedApiRequest } from './unhandled-requests';

/**
 * Starts the MSW Service Worker before the app (`npm start`). Builds without
 * the fake backend (tst, production, e2e, `start:api`) replace this file with
 * enable-mocking.noop.ts (angular.json), so MSW never reaches their bundle.
 */
export async function enableMocking(): Promise<void> {
  const { worker } = await import('./browser');
  await worker.start({ onUnhandledFrame: failUnmockedApiRequest, quiet: true });
}
