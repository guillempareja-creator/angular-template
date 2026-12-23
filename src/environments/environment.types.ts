export type Environment = {
  // No endpoints until the first API is declared, e.g. { billingApi: string }.
  apis: Record<string, never>;
};
