import { http, HttpResponse } from 'msw';

import type { GetExampleResponse } from '@core/api/example-api/example/example.types';
import { EXAMPLE_API_URL } from '@core/api/example-api/example-api.constants';

import { exampleGetMock } from '../../../src/fake-backend/handlers/example-api/example';
import { expect, test } from '../../fixtures';

const EXAMPLE_URL = `${EXAMPLE_API_URL}/example`;

test.describe('main page: example data', () => {
  test(
    'shows the welcome heading and the example section',
    { tag: '@integrated' },
    async ({ mainPage }) => {
      await mainPage.goto();

      await expect(mainPage.heading).toBeVisible();
      await expect(mainPage.exampleTitle).toBeVisible();
    },
  );

  test('shows the data returned by the example API', async ({ mainPage }) => {
    await mainPage.goto();

    await expect(mainPage.exampleData(exampleGetMock.example)).toBeVisible();
  });

  test('shows whatever the API returns', async ({ mainPage, network }) => {
    const response: GetExampleResponse = { example: 'Overridden response' };
    network.use(http.get(EXAMPLE_URL, () => HttpResponse.json(response)));

    await mainPage.goto();

    await expect(mainPage.exampleData(response.example)).toBeVisible();
  });

  test('shows a loading message until the API responds', async ({
    mainPage,
    network,
  }) => {
    let releaseResponse = (): void => undefined;
    const responseReleased = new Promise<void>((resolve) => {
      releaseResponse = resolve;
    });
    network.use(
      http.get(EXAMPLE_URL, async () => {
        await responseReleased;
        return HttpResponse.json(exampleGetMock);
      }),
    );

    await mainPage.goto();
    await expect(mainPage.loadingMessage).toBeVisible();
    releaseResponse();

    await expect(mainPage.exampleData(exampleGetMock.example)).toBeVisible();
    await expect(mainPage.loadingMessage).toBeHidden();
  });

  test('shows an error and loads the data again on retry', async ({
    mainPage,
    network,
    checkAccessibility,
  }) => {
    network.use(
      http.get(
        EXAMPLE_URL,
        () => HttpResponse.json({ message: 'Internal error' }, { status: 500 }),
        { once: true },
      ),
    );

    await mainPage.goto();
    await expect(mainPage.errorMessage).toBeVisible();
    await checkAccessibility();
    await mainPage.retry();

    await expect(mainPage.exampleData(exampleGetMock.example)).toBeVisible();
    await expect(mainPage.errorMessage).toBeHidden();
  });
});
