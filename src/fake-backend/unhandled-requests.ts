import { HttpNetworkFrame } from 'msw/experimental';

import { environment } from '../environments/environment';

type UnhandledFrameArgs = {
  frame: unknown;
  defaults: { error: () => void };
};

export function isApiRequest(url: string, apiUrls: readonly string[]): boolean {
  const { origin, pathname } = new URL(url);
  const requestPath = `${origin}${pathname.replace(/\/$/, '')}/`;

  return apiUrls.some((apiUrl) => {
    const apiPath = new URL(apiUrl, origin).href.replace(/\/?$/, '/');
    return requestPath.startsWith(apiPath);
  });
}

/**
 * `onUnhandledFrame` policy of the fake backend, shared by the browser worker
 * and the e2e: a request to one of the APIs without a handler is a missing
 * mock, so MSW prints an error and the request fails with a 500 that names
 * it (otherwise the dev server would answer with its index.html). Anything
 * else (assets, the dev server, third parties) goes through untouched.
 */
export function createUnhandledRequestPolicy(
  apiUrls: readonly string[],
): (args: UnhandledFrameArgs) => void {
  return ({ frame, defaults }) => {
    if (!(frame instanceof HttpNetworkFrame)) {
      return;
    }

    const { method, url } = frame.data.request;
    if (!isApiRequest(url, apiUrls)) {
      return;
    }

    defaults.error();
    throw new Error(
      `Missing mock: ${method} ${url} has no handler in src/fake-backend/handlers.`,
    );
  };
}

export const failUnmockedApiRequest = createUnhandledRequestPolicy(
  Object.values(environment.apis),
);
