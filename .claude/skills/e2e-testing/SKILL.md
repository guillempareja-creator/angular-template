---
name: e2e-testing
description: >
  Use when writing, updating, running or debugging end-to-end tests with Playwright under e2e/, for
  any new or modified user flow, a new Page Object or a test against a real environment. Also use
  when the user asks in Spanish to crear un test e2e, test end to end, probar el flujo, Playwright,
  test de navegador, page object, pruebas integradas, probar contra un entorno, simular un error de
  la API or depurar un e2e. Covers the e2e/ architecture (specs/{domain}/{flow}.spec.ts,
  pages/{domain}/{screen}.page.ts, fixtures/), the two modes (mocked with the fake backend handlers
  via @msw/playwright, integrated against E2E_BASE_URL with the @integrated tag), per-test network
  overrides, stable selectors, web-first assertions, the future login (storageState) and debugging
  with e2e:ui, traces, error-context.md and the HTML report.
user-invocable: true
---

# Skill: Tests e2e (Playwright)

## 1. Cuándo usar esta skill

**Todo flujo de usuario nuevo o modificado tiene su e2e** (camino feliz + errores relevantes).
Arquitectura, modos y razones: [`docs/architecture/testing.md`](../../../docs/architecture/testing.md)
§3. En resumen:

- **Modo mock** (`npm run e2e`, el del DoD y la CI): la app se sirve con `npm run start:e2e` y la API
  la responden **los handlers de `src/fake-backend/handlers`**, interceptados por Playwright. Cada
  test puede sobrescribir un endpoint con `network.use(...)`.
- **Modo integrado** (`E2E_BASE_URL=https://… npm run e2e`): contra un entorno desplegado, sin
  mocks; solo corren los tests con `{ tag: '@integrated' }`.

```
e2e/
├── fixtures/                     ← index.ts (test/expect), accessibility, network, pages
├── pages/{domain}/{screen}.page.ts   ← Page Objects (locators + acciones, sin aserciones)
├── specs/app/                    ← flujos transversales (navegación, login…)
├── specs/{domain}/{flujo}.spec.ts    ← un spec por flujo
└── support/                      ← helpers puros (si hacen falta)
```

## 2. Pasos

### 2.1 Page Object de cada pantalla que toca el flujo

Si la pantalla aún no tiene, crea `e2e/pages/{domain}/{screen}.page.ts` (espejo de
`src/app/pages/{domain}/{screen}/`). Referencia real: [`main.page.ts`](../../../e2e/pages/main/main.page.ts).

```typescript
import type { Locator, Page } from '@playwright/test';
import { AppPath } from '@shared/enums/app-path.enum';

/**
 * Page Object of the main page (src/app/pages/main): locators and actions,
 * never assertions (they live in the specs).
 */
export class MainPage {
  public readonly heading: Locator;
  public readonly exampleTitle: Locator;
  public readonly loadingMessage: Locator;

  public constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', {
      level: 1,
      name: /App Template/,
    });
    this.exampleTitle = page.getByRole('heading', {
      level: 2,
      name: 'Llamada de ejemplo a la API',
    });
    this.loadingMessage = page.getByText('Cargando…');
  }

  public async goto(): Promise<void> {
    await this.page.goto(`/${AppPath.MAIN}`);
  }

  public exampleData(text: string): Locator {
    return this.page.getByText(text);
  }
}
```

- **Locators** como propiedades `readonly`; los que dependen de un dato, como método
  (`row(name)`). **Acciones** como métodos `async` con nombre de negocio (`save()`,
  `search(term)`, `fillForm(data)`), que encadenan los pasos de UI.
- Selectores, por este orden: `getByRole` / `getByLabel` con el texto visible en español →
  `page.locator('#{domain}-{component}-{type}-{element}')` (patrón de ids) → `getByText`. Nunca clases
  CSS ni estructura del DOM. Rutas con `AppPath`.
- **Sin `expect` ni `test`** (ESLint lo impide): el Page Object no decide qué es correcto.

Regístralo en [`e2e/fixtures/pages.fixture.ts`](../../../e2e/fixtures/pages.fixture.ts):

```typescript
type PageFixtures = {
  mainPage: MainPage;
};

export const pagesTest = base.extend<PageFixtures>({
  mainPage: async ({ page }, use) => {
    await use(new MainPage(page));
  },
});
```

### 2.2 Spec del flujo (`e2e/specs/{domain}/{flujo}.spec.ts`)

Nombre del fichero = el flujo, en inglés y kebab-case (`create-expedient.spec.ts`). Referencia real:
[`example-data.spec.ts`](../../../e2e/specs/main/example-data.spec.ts).

```typescript
import { EXAMPLE_API_URL } from '@core/api/example-api/example-api.constants';
import type { GetExampleResponse } from '@core/api/example-api/example/example.types';
import { http, HttpResponse } from 'msw';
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
});
```

- **`test` y `expect` siempre de `e2e/fixtures`** (ESLint lo exige). Traen: axe al final de cada
  test que pasa (WCAG 2.2 A/AA), `checkAccessibility()` para estados intermedios (modal abierto,
  errores pintados), el mock de la API, `network` y los Page Objects.
- Un `test.describe` por flujo, un `test` por escenario, nombres en inglés que describen el
  comportamiento. Flujos largos: `await test.step('fills the form', async () => { … })`.
- **Datos esperados**: importa el mock (`mocks.ts`) en vez de copiar el texto. Escenarios puntuales
  (error `500`, lista vacía, latencia) con `network.use(...)` **en ese test**:

  ```typescript
  network.use(
    http.get(EXAMPLE_URL, () =>
      HttpResponse.json({ message: 'Internal error' }, { status: 500 }),
    ),
  );
  ```

  Si **todos** los flujos necesitan otro dato, se cambia el mock global (skill `api-endpoint`).
- **`@integrated`** solo si el test vale contra un entorno real: no aserta datos del mock ni usa
  `network` (si lo usa, el fixture falla en modo integrado). Es la única etiqueta permitida.
- **Aserciones web-first** (`toBeVisible`, `toHaveText`, `toHaveCount`, `toHaveURL`): esperan solas.
  **Nunca** `page.waitForTimeout`, `force: true` ni `expect(await …isVisible())`.
- Cada test es independiente (contexto limpio): no dependas del orden ni de otro test.
- Prohibido `test.only` / `test.skip` (ESLint y `forbidOnly` en CI). Un spec existente no se
  debilita para que pase: si se pone rojo, se arregla la app (o el mock, si los datos cambiaron a
  propósito, explicándolo al usuario).

### 2.3 Flujos transversales y login

- Navegación, layout, cabecera… → `e2e/specs/app/`. Referencia:
  [`navigation.spec.ts`](../../../e2e/specs/app/navigation.spec.ts).
- **Login** (cuando la app lo tenga): setup project + `storageState` en `e2e/.auth/` (ignorado por
  git); credenciales del modo integrado por variables de entorno (`E2E_USERNAME`, `E2E_PASSWORD`),
  **nunca** en el repo. Montarlo toca `playwright.config.ts` (pide confirmación humana). Pasos:
  [`testing.md`](../../../docs/architecture/testing.md) §3 "Login".

## 3. Ejecutar y depurar

```bash
npm run e2e:install                        # una vez por máquina (Chromium)
npm run e2e                                # todos, modo mock (levanta start:e2e en el 4300)
npm run e2e -- e2e/specs/main              # una carpeta o un spec
npm run e2e -- --grep @integrated          # solo los integrados, contra el mock
E2E_BASE_URL=https://… npm run e2e         # modo integrado contra un entorno
npm run e2e:ui                             # modo UI: paso a paso con DOM, red y consola
npm run e2e:report                         # informe HTML del último run (con trazas)
npx playwright codegen http://localhost:4200   # con `npm start` en marcha: graba y genera locators
```

Cuando un e2e falla, lee en este orden: el error de la consola (línea y aserción) →
`test-results/**/error-context.md` (instantánea de la página en el momento del fallo) → la traza
(`npm run e2e:report`, o `npx playwright show-trace test-results/<test>/trace.zip`). Si falla por
datos, revisa los mocks o el `network.use` del test; si es por selector, el Page Object y los `id`
del componente. Si todo falla de forma extraña, comprueba que el puerto 4300 no lo ocupa otro
proyecto (en local se reutiliza el servidor que encuentre). En modo integrado, comprueba antes que
`E2E_BASE_URL` responde y que el test de verdad no depende del mock.

## Checklist

- [ ] Page Object en `e2e/pages/{domain}/` por cada pantalla del flujo (sin aserciones) y registrado
      en `fixtures/pages.fixture.ts`
- [ ] Un `e2e/specs/{domain}/{flujo}.spec.ts` por flujo nuevo o modificado (feliz + errores con
      `network.use`)
- [ ] `test`/`expect` de `e2e/fixtures`; `checkAccessibility()` en los estados intermedios relevantes
- [ ] Selectores por rol, label, `id` o texto visible; aserciones web-first; sin esperas fijas
- [ ] Datos importados de los mocks; `@integrated` solo en los tests válidos contra un entorno real
- [ ] `npm run e2e` en verde y **`npm run check` en verde** (skill `verify`)
