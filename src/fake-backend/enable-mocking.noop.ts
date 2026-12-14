// Replaces enable-mocking.ts in the builds without the fake backend (angular.json) so MSW never reaches the bundle.
export function enableMocking(): Promise<void> {
  return Promise.resolve();
}
