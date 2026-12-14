import { setupWorker } from 'msw/browser';

import { handlers } from './handlers';

// Service Worker with the handlers of every API (registered in handlers/index.ts).
export const worker = setupWorker(...handlers);
