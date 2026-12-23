import { startApp } from './app/app.config';
import { enableMocking } from './fake-backend/enable-mocking';

async function initializeApp(): Promise<void> {
  // MSW must intercept before the first request is fired
  await enableMocking();
  await startApp();
}

initializeApp().catch((error: unknown) => {
  console.error(error);
});
