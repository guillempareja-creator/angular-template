# Testing

> Estrategia agnóstica de framework. Las APIs concretas de test están en el
> [stack activo](../stack/README.md). Paso a paso: skills `unit-testing` y
> `e2e-testing`.

## 1. Estrategia

| Nivel            | Herramienta        | Qué cubre                                                      | Dónde                                |
| ---------------- | ------------------ | -------------------------------------------------------------- | ------------------------------------ |
| Unitario         | **Vitest** (jsdom) | Cada fichero con lógica: servicios, componentes, utils…        | `*.spec.ts` junto al fichero         |
| End-to-end (e2e) | **Playwright**     | Cada flujo de usuario, en un navegador real contra el mock MSW | `e2e/specs/{domain}/{flujo}.spec.ts` |
| Tooling          | **`node:test`**    | Los scripts de `scripts/`: comprobadores, hooks de IA, rename  | `scripts/**/*.test.mjs`              |

- **Todo fichero con lógica nace con su test** y **todo flujo de usuario nuevo o
  modificado, con su e2e** (camino feliz + validaciones o errores relevantes).
- Se prueba **comportamiento observable** (lo que se pinta, lo que se llama, el
  estado público), no la implementación. Nada de tests vacíos tipo "should
  create".
- Los tests no se saltan: prohibido `.only`, `.skip`, `.skipIf`, `.runIf` y
  `.todo` (lo comprueba ESLint).
- **Un test existente no se debilita para que pase** (§5).

## 2. Tests unitarios (Vitest)

```bash
npm test                                   # modo watch
npm run test:file -- src/app/pages/main    # un fichero o carpeta, sin cobertura (bucle rápido)
npm run test:ci                            # todo + cobertura por fichero (lo que exige el DoD)
npm run test:scripts                       # tests del tooling (scripts/**/*.test.mjs)
```

- **Cobertura por fichero** (no global): statements **90** · branches **85** ·
  functions **90** · lines **90**. Basta un fichero por debajo para que
  `test:ci` falle. Se excluyen tipos, enums, specs y la configuración/rutas raíz
  (las rutas se prueban igualmente). Informe HTML en `coverage/`.
- Organización: un `describe` por unidad, `describe` anidados por método o
  escenario, `it` en inglés describiendo el comportamiento
  (`'renders the data returned by the API'`), patrón **AAA** (Arrange, Act,
  Assert) e `it.each` para tablas de casos.
- **Mocks**: objetos planos con `vi.fn()` inyectados en lugar de la dependencia
  real; respuestas con `mockResolvedValue` / `mockRejectedValue`;
  `vi.resetAllMocks()` en el `beforeEach` si el mock se comparte. Espiar algo
  real: `vi.spyOn(obj, 'method')`. Tiempo: `vi.useFakeTimers()` +
  `vi.advanceTimersByTime(ms)`.
- Seleccionar el DOM por los `id` de los elementos ([`overview.md`](overview.md)
  §5).
- Textos: se asertan **claves** de traducción, no el texto
  ([`i18n.md`](i18n.md)).

## 3. Tests e2e (Playwright)

Paso a paso: skill `e2e-testing`. Referencias:
[best practices](https://playwright.dev/docs/best-practices),
[fixtures](https://playwright.dev/docs/test-fixtures),
[Page Objects](https://playwright.dev/docs/pom) y
[`@msw/playwright`](https://github.com/mswjs/playwright).

### Dos modos: mock e integrado

La misma suite corre en dos modos. Por defecto, **mock**: rápido, determinista y
sin depender de que los endpoints existan. Con `E2E_BASE_URL`, **integrado**:
contra un entorno desplegado de verdad.

|                           | Mock (por defecto)                                                              | Integrado (`E2E_BASE_URL`)                                     |
| ------------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Para qué                  | Desarrollo local, el DoD (`npm run check`) y la CI de cada PR                   | Probar la app desplegada (tst, pre…) con su backend real       |
| App                       | `npm run start:e2e` (puerto 4300, configuración `without-mocks`, sin el worker) | La desplegada en `E2E_BASE_URL`; no se levanta ningún servidor |
| API                       | Handlers de `src/fake-backend/handlers` interceptados por Playwright            | Real, sin ningún mock                                          |
| Endpoint sin handler      | La petición falla con un `500` "Missing mock…" ([`api.md`](api.md) §7)          | —                                                              |
| Qué tests                 | Todos                                                                           | Solo los etiquetados `@integrated`                             |
| Overrides (`network.use`) | Sí: errores, vacíos, latencia por test                                          | No (el fixture `network` falla a propósito)                    |

```bash
npm run e2e                                                    # modo mock
E2E_BASE_URL=https://app-tst.example.com npm run e2e           # modo integrado (bash)
$env:E2E_BASE_URL='https://app-tst.example.com'; npm run e2e   # modo integrado (PowerShell)
```

**Por qué el mock se intercepta con Playwright y no con el Service Worker**: con
el worker de MSW dentro del navegador, un test no puede cambiar la respuesta de
un endpoint (simular un `500`, una lista vacía o un "cargando") sin tocar el
mock global. `@msw/playwright` ejecuta **los mismos handlers** en el proceso de
los tests (vía `context.route()`), así que cada test parte del fake backend y
sobrescribe solo lo que necesita. Por eso en e2e la app se sirve con la
configuración `without-mocks` de `angular.json` (sin el worker) y en otro puerto
que `npm start`.

**Qué se etiqueta `@integrated`**: los tests que valen contra cualquier entorno,
porque solo dependen de lo estructural (la pantalla carga, la navegación, un
formulario se valida) o de datos estables y conocidos del entorno. **No** se
etiquetan los que asertan datos del mock o usan `network.use`. La única etiqueta
permitida es `@integrated` (ESLint, `playwright/valid-test-tags`).

### Estructura de `e2e/`

```
e2e/
├── fixtures/                     ← El `test` y `expect` únicos de los specs
│   ├── index.ts                  ← mergeTests(accesibilidad, red, Page Objects)
│   ├── accessibility.fixture.ts  ← axe automático + checkAccessibility()
│   ├── network.fixture.ts        ← API mock (fake backend) + `network` para overrides
│   └── pages.fixture.ts          ← Un fixture por Page Object (registro)
├── pages/                        ← Page Objects, espejo de src/app/pages/
│   ├── shared/layout.page.ts     ← Lo común a todas las pantallas (enlace de salto, main…)
│   └── {domain}/{screen}.page.ts
├── specs/                        ← testDir: solo specs
│   ├── app/                      ← Flujos transversales (navegación, teclado, login…)
│   └── {domain}/{flujo}.spec.ts  ← Un spec por flujo de usuario
├── support/                      ← Helpers puros compartidos
│   └── i18n.ts                   ← TEXTS (es.json tipado) + interpolate()
└── tsconfig.json
```

- **Specs** (`specs/{domain}/`): un fichero por **flujo** de usuario
  (`create-expedient.spec.ts`, `search-expedients.spec.ts`), con su camino feliz
  y los errores relevantes. Describen el flujo con el lenguaje del negocio; los
  selectores viven en el Page Object.
- **Page Objects** (`pages/{domain}/{screen}.page.ts`, clase `{Screen}Page`):
  una por pantalla, espejo de `src/app/pages/`. Exponen **locators** y
  **acciones** (`goto()`, `fillForm()`, `save()`); **nunca aserciones** (ESLint
  les prohíbe importar `expect`/`test`). Un componente reutilizado entre
  pantallas (un modal, una tabla) puede tener su propio objeto en
  `pages/shared/`.
- **Fixtures** (`fixtures/`): lo que un test necesita y se repite se convierte
  en fixture (setup y limpieza en el mismo sitio, bajo demanda). Cada Page
  Object nuevo se registra en `pages.fixture.ts` y el spec lo pide como
  argumento (`async ({ expedientsListPage }) => …`).
- **support/**: funciones puras compartidas (generar datos únicos, formatear
  fechas). Si algo necesita `page`, es un Page Object o un fixture. Los
  **textos** que ve el usuario salen de `support/i18n.ts` (`TEXTS`, el `es.json`
  tipado, e `interpolate()` para los `{{param}}`): nunca se copia un texto en
  español en un Page Object o un spec.

### Cómo funciona

La configuración está en `playwright.config.ts`:

| Opción                   | Valor en el template                     | Para qué                                                            |
| ------------------------ | ---------------------------------------- | ------------------------------------------------------------------- |
| `testDir`                | `./e2e/specs`                            | Solo los specs; Page Objects y fixtures quedan fuera                |
| `webServer`              | `npm run start:e2e` (solo en modo mock)  | Arranca la app sin el worker MSW en `http://localhost:4300`         |
| `reuseExistingServer`    | `true` en local, `false` en CI           | En local reutiliza un `npm run start:e2e` ya levantado (más rápido) |
| `use.baseURL`            | `http://localhost:4300` o `E2E_BASE_URL` | `page.goto('/main')` es relativo a la app                           |
| `use.isApiMocked`        | `true` salvo en modo integrado           | Activa el mock de la API (`e2e/fixtures/network.fixture.ts`)        |
| `grep`                   | `@integrated` en modo integrado          | Solo corren los tests válidos contra un entorno real                |
| `projects`               | Chromium (Desktop Chrome)                | Navegadores; se pueden añadir Firefox/WebKit                        |
| `fullyParallel`          | `true`                                   | Cada test en su propio contexto de navegador, en paralelo           |
| `retries` / `forbidOnly` | 2 / sí en CI                             | Absorber inestabilidad puntual en CI y prohibir `test.only`         |
| `trace` / `screenshot`   | solo en fallo                            | Evidencias para depurar en `test-results/`                          |
| `reporter`               | `list` (local) o `github` (CI) + `html`  | Salida por consola + informe HTML en `playwright-report/`           |

Al ejecutar `npm run e2e`: Playwright levanta `npm run start:e2e` (o reutiliza
el que esté en marcha), abre Chromium, ejecuta cada `test()` en un contexto
limpio con la API interceptada por los handlers del fake backend y, si algo
falla, guarda traza (línea de tiempo con DOM, red y consola), captura y un
`error-context.md` con la instantánea de la página.

> **Puerto 4300**: en local Playwright reutiliza **cualquier** servidor que ya
> escuche en él. Si es el de otro proyecto, los e2e fallarán de forma confusa:
> páralo. `npm start` (4200, con el worker) puede seguir abierto a la vez.

### Comandos

```bash
npm run e2e:install                            # una vez por máquina: descarga Chromium
npm run e2e                                    # todos los e2e (modo mock)
npm run e2e -- e2e/specs/main                  # una carpeta o un spec
npm run e2e -- --grep @integrated              # solo los integrados, contra el mock
npm run e2e:ui                                 # modo UI: viaje en el tiempo por cada paso, watch
npm run e2e:report                             # último informe HTML (con las trazas de los fallos)
npm run start:e2e                              # servidor de e2e a mano (lo reutiliza `npm run e2e`)
npx playwright codegen http://localhost:4200   # graba interacciones (con npm start)
```

En VS Code, la extensión **Playwright Test** (recomendada en
`.vscode/extensions.json`) permite ejecutar y depurar cada test desde el editor.

### Cómo se escriben

Referencia real:
[inicio sin datos y prueba de MSW](../../e2e/specs/main/start.spec.ts). El
siguiente ejemplo es ilustrativo para cuando una pantalla consuma una API:

```typescript
import { http, HttpResponse } from 'msw';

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
    },
  );

  test('shows the data returned by the example API', async ({ mainPage }) => {
    await mainPage.goto();

    await expect(mainPage.exampleData(exampleGetMock.example)).toBeVisible();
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
  });
});
```

- **`test` y `expect` se importan de `e2e/fixtures`**, no de `@playwright/test`
  (lo exige ESLint): traen el **chequeo automático de accesibilidad** con axe
  ([`accessibility.md`](accessibility.md)), el mock de la API y los Page
  Objects.
- **Selectores estables**, por este orden: `getByRole` / `getByLabel` con el
  texto visible (de `TEXTS`, `e2e/support/i18n.ts`: es lo que ve el usuario),
  los `id` del patrón de ids (`page.locator('#main-btn-retry')`) y `getByText`.
  Nunca clases CSS ni estructura del DOM.
- **Aserciones web-first** con auto-espera
  (`await expect(locator).toBeVisible()`, `toHaveURL`, `toHaveTitle`,
  `toBeFocused`): nunca `waitForTimeout`.
- **Datos**: los esperados salen de los mocks (`mocks.ts` importado, no
  copiado); un escenario puntual (error, vacío, latencia) se sobrescribe con
  `network.use(...)` en ese test (`{ once: true }` para que solo falle la
  primera llamada, como en un reintento). Si todos los flujos necesitan otro
  dato, se cambia el mock (skill `api-endpoint`). Un endpoint sin handler hace
  fallar la petición con "Missing mock…": se añade su mock, no se rodea.
- **Rutas** con `AppPath` (`@shared/enums/app-path.enum`), no strings sueltos.
- **Independientes**: cada test parte de un contexto limpio; nada depende del
  orden. En modo integrado, si un test crea datos, usa valores únicos y los
  limpia en un fixture.
- **Pasos legibles**: un flujo largo se agrupa con `test.step('…', …)` (aparece
  en el informe y en la traza).
- El e2e está tipado (`e2e/tsconfig.json`) y pasa por ESLint como el resto del
  código. En CI, si falla, `playwright-report/` se sube como artefacto.

### Login (cuando la app lo tenga)

Patrón oficial de Playwright ([auth](https://playwright.dev/docs/auth)): un
**setup project** inicia sesión una vez, guarda el estado (`storageState`:
cookies y `localStorage`) en `e2e/.auth/` (ignorado por git) y el resto de tests
arrancan ya autenticados.

- `e2e/specs/app/auth.setup.ts` hace el login por la UI, como un usuario, y
  guarda `e2e/.auth/user.json`. En `playwright.config.ts`: un proyecto `setup`
  (`testMatch: /.*\.setup\.ts/`) y, en `chromium`, `dependencies: ['setup']` y
  `use.storageState`.
- **Modo mock**: los endpoints de login y usuario tienen su handler en el fake
  backend como cualquier otro; las credenciales pueden ser fijas.
- **Modo integrado**: las credenciales salen de variables de entorno
  (`E2E_USERNAME`, `E2E_PASSWORD`) o de los secretos de la CI, **nunca** del
  repo. Usuarios de prueba dedicados, con los permisos mínimos.
- Los tests del propio login (credenciales erróneas, sesión caducada) no usan el
  estado guardado: `test.use({ storageState: { cookies: [], origins: [] } })`.
- Varios roles: un fichero de estado por rol (`admin.json`, `user.json`) y un
  fixture o proyecto por rol.

### Modo integrado en CI

El job `e2e` de la CI corre en modo mock en cada PR. Las pruebas integradas se
lanzan contra un entorno desplegado, normalmente tras el despliegue o
programadas (`workflow_dispatch` / `schedule`), con la URL y las credenciales
como variables y secretos del repositorio:

```yaml
- run: npm run e2e
  env:
    E2E_BASE_URL: ${{ vars.E2E_BASE_URL }}
    E2E_USERNAME: ${{ secrets.E2E_USERNAME }}
    E2E_PASSWORD: ${{ secrets.E2E_PASSWORD }}
```

## 4. Qué testear (resumen)

| Pieza                     | Unitario                                                                   | E2E                        |
| ------------------------- | -------------------------------------------------------------------------- | -------------------------- |
| Servicio de API           | Método HTTP, URL, body y respuesta                                         | —                          |
| Componente / pantalla     | Lo que pinta en cada estado (cargando, error, datos); interacción por `id` | Si forma parte de un flujo |
| Util, pipe, validator     | Función pura con casos límite (`null`, vacío, bordes)                      | —                          |
| Interceptor, guard, rutas | Comportamiento con las dependencias simuladas                              | Redirecciones clave        |
| Flujo de usuario          | —                                                                          | Camino feliz + errores     |
| Script de `scripts/`      | Funciones puras con `node:test` (`*.test.mjs` al lado)                     | —                          |

## 5. Integridad de los tests

Un test que se cambia para que pase deja de proteger nada. Con agentes de IA es
un riesgo real: ante un test rojo, lo fácil es "arreglar" la aserción. Por eso:

- **Regla**: una aserción o un caso de test existente **no se borra ni se cambia
  para conseguir el verde**; se arregla el código. Solo cambia si cambia el
  comportamiento esperado, y entonces se explica (al humano o en el PR).
- **Tests que no pueden fallar** (ESLint): todo test tiene al menos una
  aserción, ninguna dentro de un `if`/`catch`, sin `if` en el cuerpo del test ni
  tests condicionales; en los e2e, además, aserciones web-first, sin esperas
  fijas, sin `force` y sin aserciones inútiles (`expect(true).toBe(true)`).
- **Detección de tests debilitados** (`scripts/ai/test-integrity.mjs`): compara
  dos estados y lista las aserciones (`expect…`, `assert…`, `.verify()`) y los
  bloques (`it`, `test`, `describe`) **borrados o cambiados en tests que ya
  existían** (specs unitarios, e2e y tests del tooling). Añadir tests o
  aserciones nuevas, moverlas o reformatearlas no avisa. Se usa en tres sitios:
  - **Hook Stop de la IA**: compara con el estado al empezar la sesión (sin
    commits intermedios). Si detecta algo, la IA debe explicártelo test por test
    antes de terminar y tú ves un aviso que no depende de ella
    ([`../ai/workflow.md`](../ai/workflow.md) §5).
  - **CI** (job `review-signals` en los PR): anotaciones en el diff y resumen en
    el job. Es un **aviso**, no bloquea: un cambio de comportamiento puede
    cambiar un test legítimamente; quien revisa decide.
  - **A mano**: `npm run test:integrity` (contra el último commit) o
    `npm run test:integrity -- origin/main` (contra la rama base).
- Compara **sentencias completas**: una aserción que Prettier parte en varias
  líneas se reconstruye entera, así que un cambio en cualquiera de sus líneas
  (el valor esperado suele ir en la segunda) se detecta; de un bloque de test se
  compara la cabecera (nombre y opciones). Sigue siendo una heurística de texto:
  no sustituye a mirar el diff de los specs en la revisión.
