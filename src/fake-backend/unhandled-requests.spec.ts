import { HttpNetworkFrame } from 'msw/experimental';

import {
  createUnhandledRequestPolicy,
  isApiRequest,
} from './unhandled-requests';

const ORIGIN = 'http://localhost:4200';
const API_PATH = '/api';
const failUnmockedApiRequest = createUnhandledRequestPolicy([API_PATH]);

describe('isApiRequest', () => {
  it('does not intercept requests when the project has no APIs', () => {
    expect(isApiRequest(`${ORIGIN}/api`, [])).toBe(false);
  });

  it.each([
    { url: `${ORIGIN}${API_PATH}/example`, expected: true },
    { url: `${ORIGIN}${API_PATH}/example/7?page=2`, expected: true },
    { url: `${ORIGIN}${API_PATH}`, expected: true },
    { url: `${ORIGIN}${API_PATH}-other/example`, expected: false },
    { url: `${ORIGIN}/assets/i18n/es.json`, expected: false },
    { url: 'https://fonts.example.com/font.woff2', expected: false },
  ])('$url → $expected', ({ url, expected }) => {
    expect(isApiRequest(url, [API_PATH])).toBe(expected);
  });
});

describe('failUnmockedApiRequest', () => {
  const defaults = { error: vi.fn() };

  /** Minimal HTTP frame: the policy only reads its request. */
  class RequestFrame extends HttpNetworkFrame {
    public override passthrough(): void {}
    public override respondWith(): void {}
    public override errorWith(): void {}
  }

  beforeEach(() => {
    vi.resetAllMocks();
  });

  function frameFor(url: string): HttpNetworkFrame {
    return new RequestFrame({ request: new Request(url) });
  }

  it('fails an API request without a handler, naming the missing mock', () => {
    const frame = frameFor(`${ORIGIN}${API_PATH}/missing`);

    expect(() => {
      failUnmockedApiRequest({ frame, defaults });
    }).toThrow(`Missing mock: GET ${ORIGIN}${API_PATH}/missing`);
    expect(defaults.error).toHaveBeenCalledTimes(1);
  });

  it.each([
    { kind: 'an asset', frame: frameFor(`${ORIGIN}/assets/images/a.png`) },
    { kind: 'a non-HTTP frame', frame: { protocol: 'ws' } },
  ])('lets $kind through silently', ({ frame }) => {
    failUnmockedApiRequest({ frame, defaults });

    expect(defaults.error).not.toHaveBeenCalled();
  });
});
