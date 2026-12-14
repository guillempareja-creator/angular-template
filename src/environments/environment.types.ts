/** Shape shared by every environment file (development, tst and production). */
export type Environment = {
  /**
   * Base URL of each backend API the app consumes: one entry per API. In
   * development it is a local path (`/example-api`), served by the fake
   * backend (`npm start`) or forwarded to the tst URL (`npm run start:api`).
   */
  apis: {
    exampleApi: string;
  };
};
