import { http, HttpResponse } from 'msw';

import { expect, test } from '../../fixtures';

test(
  'starts without fetching demo data',
  { tag: '@integrated' },
  async ({ page, mainPage }) => {
    const requests: string[] = [];
    page.on('request', (request) => {
      if (['fetch', 'xhr'].includes(request.resourceType())) {
        requests.push(request.url());
      }
    });

    await mainPage.goto();

    await expect(mainPage.heading).toBeVisible();
    expect(requests).toEqual([]);
  },
);

test('supports test-local API failures and recovery without a product handler', async ({
  mainPage,
  page,
  network,
}) => {
  const url = '/test-api/probe';
  network.use(
    http.get(url, () => HttpResponse.json(null, { status: 500 }), {
      once: true,
    }),
    http.get(url, () => HttpResponse.json({ ready: true })),
  );
  await mainPage.goto();

  const results = await page.evaluate(async (path) => {
    const failure = await fetch(path);
    const retry = await fetch(path);
    return [failure.status, retry.status, await retry.text()];
  }, url);

  expect(results).toEqual([500, 200, JSON.stringify({ ready: true })]);
});
