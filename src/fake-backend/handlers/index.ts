import { exampleApiHandlers } from './example-api';

/**
 * Every handler of the fake backend: one entry per API. Shared by the browser
 * worker (`npm start`) and the e2e network fixture (e2e/fixtures/), so both
 * serve the same data. Register new APIs here.
 */
export const handlers = [...exampleApiHandlers];
