import type { Environment } from './environment.types';

// Local development and e2e: same-origin paths, answered by the MSW fake
// backend or by the proxy of `npm run start:api` (proxy.conf.mjs)
export const environment: Environment = {
  apis: {
    exampleApi: '/example-api',
  },
};
