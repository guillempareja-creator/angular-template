/**
 * Dev-server proxy of `npm run start:api`: the app runs locally without the
 * fake backend and each API path of the local environment (`/example-api`…)
 * is forwarded to the URL of that API in the test environment. Same origin
 * for the browser (no CORS) and no duplicated URLs: both sides are read from
 * src/environments/ (Node strips the TypeScript types). docs/architecture/api.md §2.
 */
import { environment as local } from './src/environments/environment.ts';
import { environment as tst } from './src/environments/environment.tst.ts';

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default Object.fromEntries(
  Object.entries(local.apis).map(([api, path]) => [
    path,
    {
      target: tst.apis[api],
      changeOrigin: true,
      secure: true,
      pathRewrite: { [`^${escapeRegExp(path)}`]: '' },
    },
  ]),
);
