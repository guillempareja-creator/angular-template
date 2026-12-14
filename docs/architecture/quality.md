# Calidad: quality gates, CI y Definition of Done

> Todo lo que se puede comprobar, se comprueba. Este template está pensado para
> que **agentes de IA implementen** y el humano revise la funcionalidad: la
> calidad del código la garantizan estos gates, que aplican igual a humanos y a
> IA.

## 1. Los gates

`npm run check` ejecuta todo, en este orden, y se detiene en el primer fallo:

| Fase          | Script         | Qué valida                                                                                                                                    |
| ------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Formato       | `format:check` | Prettier en todo el repo                                                                                                                      |
| Lint          | `lint`         | ESLint, `--max-warnings=0` (§2)                                                                                                               |
| Estilos       | `lint:styles`  | Stylelint en `src/**/*.scss`: tokens obligatorios ([`styles.md`](styles.md) §5)                                                               |
| Textos        | `lint:i18n`    | Claves usadas que no existen, claves sin usar, formato de claves y texto hardcodeado en plantillas ([`i18n.md`](i18n.md) §6)                  |
| Enlaces       | `lint:links`   | Todo enlace relativo de los `.md` (docs, skills, README, AGENTS) apunta a un fichero, línea o encabezado que existe                           |
| TODOs         | `lint:todos`   | Cada `TODO` del código tiene su fila en `docs/project/TODOS.md` con la línea exacta, y ninguna fila apunta a un `TODO` que ya no está         |
| Arquitectura  | `lint:arch`    | dependency-cruiser: capas, dominios aislados, ciclos, huérfanos, fake backend aislado, sin imports de tests ni de `devDependencies` en la app |
| Código muerto | `lint:unused`  | knip: ficheros, exports y dependencias sin usar                                                                                               |
| Tipos         | `typecheck`    | `tsc --noEmit` sobre app, specs y e2e                                                                                                         |
| Tooling       | `test:scripts` | Tests (`node:test`) de los comprobadores, los hooks de IA y el renombrado de `scripts/`                                                       |
| Tests         | `test:ci`      | Vitest + cobertura mínima **por fichero** ([`testing.md`](testing.md))                                                                        |
| Build         | `build`        | Build de producción con presupuestos: inicial 350 kB aviso / 500 kB error; cualquier script 250/350 kB; hoja de componente 3/6 kB             |
| E2E           | `e2e`          | Playwright contra la app con el mock MSW + **axe** (accesibilidad WCAG 2.2 AA) al final de cada test ([`accessibility.md`](accessibility.md)) |

`npm run check:static` agrupa las nueve primeras (sin tests, build ni e2e). Al
terminar en verde, ambos scripts dejan un **sello DoD** que usan los hooks de
los agentes de IA ([`../ai/workflow.md`](../ai/workflow.md)).

### Bucle rápido mientras se trabaja

```bash
npm run test:file -- <fichero|carpeta>   # tests de lo que estás tocando, sin cobertura (segundos)
npx eslint <fichero|carpeta>             # ESLint solo de lo que estás tocando
npm run e2e:ui                           # e2e con interfaz para depurar
npm run format                           # Prettier + arreglos automáticos de Stylelint
```

El bucle rápido no sustituye al DoD: la tarea se cierra con `npm run check`
completo.

## 2. Qué comprueba ESLint (`eslint.config.mjs`, todo es error)

- **TypeScript**: `strictTypeChecked` + `stylisticTypeChecked` (sin `any` ni
  operaciones `unsafe`, sin promesas flotantes —`void` explícito si se dispara y
  se olvida—, sin `!`, `??` para nulos, `switch` exhaustivos), `type` en vez de
  `interface`, `import type`, visibilidad explícita, `readonly` en todo lo que
  no se reasigna (`prefer-readonly`), tipos de retorno explícitos en exports,
  sin números mágicos en código de producción (`no-magic-numbers`: constante o
  enum) y naming (booleans `is/has/should/can`, tipos `PascalCase`).
- **Orden de imports** (`simple-import-sort`, se corrige solo con `--fix` y en
  el `pre-commit`): efectos secundarios, `node:`, framework, terceros, alias
  (`@core`, `@shared`, `@pages`) y relativos, cada grupo separado por una línea.
- **Base**: `curly`, `eqeqeq`, `no-console` (solo `warn`/`error`),
  `no-else-return`, `no-nested-ternary`, `no-param-reassign`,
  `object-shorthand`, `prefer-template`.
- **Métricas**: complejidad ciclomática y cognitiva ≤ 10, profundidad ≤ 3, ≤ 4
  parámetros, ≤ 4 callbacks anidados, ≤ 60 líneas por función y ≤ 300 por
  fichero. Más las reglas de `sonarjs`.
- **Framework**: reglas de angular-eslint para Angular moderno, solo APIs
  estables (ni `@experimental` ni `@developerPreview`)
  ([`../stack/angular.md`](../stack/angular.md#12-reglas-de-lint-de-angular)).
- **Plantillas**: recomendadas + **accesibilidad** (`alt-text`,
  `label-has-associated-control`, `click-events-have-key-events`,
  `interactive-supports-focus`, `valid-aria`…), `button-has-type`, sin estilos
  inline, sin interpolación en atributos, sin `tabindex` positivo y complejidad
  condicional ≤ 4. Es un chequeo estático: no valida contraste ni el DOM
  renderizado.
- **Arquitectura**: `subscribe()` prohibido fuera de `core/interceptors/`;
  `core/` y `shared/` no importan `@pages/*`.
- **Tests**: sin `.only/.skip/.skipIf/.runIf/.todo`; relajan solo lo que la
  ergonomía de test exige (visibilidad, naming, `!`, longitud, números: un
  conteo es la propia aserción). Además, **integridad de los tests**
  ([`testing.md`](testing.md) §5): todo test tiene aserciones y ninguna es
  condicional (`@vitest/eslint-plugin` en los unitarios,
  `eslint-plugin-playwright` en los e2e: aserciones web-first, sin esperas fijas
  ni `force`), y los e2e importan `test` de `e2e/fixtures` (chequeo automático
  de accesibilidad, mock de la API y Page Objects); los Page Objects no pueden
  asertar y la única etiqueta de test permitida es `@integrated`.
- **Sin vías de escape**: los comentarios `eslint-disable` en línea **no tienen
  efecto** y se reportan (`linterOptions.noInlineConfig`), y `@ts-ignore`,
  `@ts-expect-error` y `@ts-nocheck` están prohibidos. Una regla solo cambia en
  el fichero de configuración.

**TypeScript estricto** (`tsconfig.json`): `strict`, `noImplicitOverride`,
`noPropertyAccessFromIndexSignature`, `noImplicitReturns`,
`noFallthroughCasesInSwitch`, `noUnusedLocals`, `noUnusedParameters`,
`noUncheckedIndexedAccess`, `isolatedModules` (+ las comprobaciones estrictas de
plantillas del framework).

**Stylelint**: ver [`styles.md`](styles.md) §5 (valores a pelo prohibidos fuera
del fichero de tokens); también ignora los comentarios `stylelint-disable`.

## 3. Git

- **Conventional commits**: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`,
  `chore:`… (scope opcional).
- **Hooks de git** (husky; `npm install` los activa):
  - `pre-commit` → `lint-staged`: Prettier + `eslint --fix` sobre `.ts`/`.html`,
    Prettier sobre `.js/.mjs/.cjs/.json/.md/.yml` y Prettier + Stylelint sobre
    `.scss`, solo en lo staged.
  - `commit-msg` → rechaza mensajes que no sigan conventional commits.
  - `pre-push` → `npm run check:static` + `npm run test:scripts` +
    `npm run test:ci`.
- Los hooks de git se pueden saltar con `--no-verify`; la CI no.

## 4. CI: `.github/workflows/`

Son **GitHub Actions**: GitHub ejecuta estos ficheros en sus servidores cuando
le llega un push o un PR, venga de una persona, de Copilot o de Claude. No
dependen de quién (ni de qué IA) haya escrito el código. (`.github/hooks/` no es
CI: son los hooks de IA para el agente cloud de Copilot,
[`../ai/workflow.md`](../ai/workflow.md) §5.)

| Workflow                  | Cuándo se ejecuta                                                            | Qué hace                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ci.yml`                  | Cada push a `main` y cada pull request                                       | Repite **todos los gates** en 4 jobs en paralelo: `static` (+ `npm run audit:prod`), `test` (tooling + unitarios; sube la cobertura), `build` y `e2e` (sube el informe de Playwright si falla). En los PR, además, `review-signals` **avisa** (no bloquea) si se borran o cambian aserciones de tests existentes ([`testing.md`](testing.md) §5) o si cambia la configuración de los gates (`npm run gates:changes`) |
| `copilot-setup-steps.yml` | Antes de que el agente cloud de Copilot empiece una tarea (y al modificarlo) | Prepara su máquina: Node de `.nvmrc` y `node scripts/ai/setup.mjs` (`npm ci` y Chromium, el mismo script que usan las sesiones cloud de Claude Code), para que pueda pasar `npm run check` antes de abrir su PR                                                                                                                                                                                                      |

Además, **Dependabot** (`.github/dependabot.yml`) abre cada semana PRs de
actualización de dependencias npm y de GitHub Actions: minor y patch agrupadas,
majors una a una (pueden necesitar migración, p. ej. `ng update`). Pasan por la
misma CI.

Cada PR se abre con la plantilla `.github/pull_request_template.md` (qué cambia,
cómo probarlo y la checklist esencial del §7).

**Configuración de los gates**: los ficheros que deciden qué es "verde"
(`eslint.config.mjs`, `stylelint.config.js`, `angular.json`, `package.json`,
`tsconfig*.json`, `.husky/`, `.github/workflows/`, `scripts/ai/`,
`scripts/checks/`…) están listados en `scripts/ai/gate-config.mjs` y en
`.github/CODEOWNERS` (un test mantiene las dos listas iguales). Un cambio en
ellos lo pregunta el hook de la IA antes de editar, lo avisa el hook Stop aunque
se haga por terminal y lo anota la CI en el PR.

Recomendación al crear el repositorio del proyecto: proteger `main` en GitHub
(_Settings → Branches_) exigiendo que los jobs de `ci.yml` estén en verde y la
**revisión de los code owners** (_Require review from Code Owners_) para poder
hacer merge: así un cambio en un gate necesita la aprobación de los responsables
técnicos.

## 5. Regla de oro: nunca relajar un gate

Está **prohibido** relajar un gate para que pase: desactivar o rebajar reglas,
añadir `eslint-disable`/`@ts-ignore`/`@ts-expect-error`, bajar umbrales de
cobertura, subir presupuestos, excluir ficheros, marcar tests como `.skip`,
borrar tests que fallan o **debilitar sus aserciones**. Se arregla el código.

Si una regla bloquea de verdad un patrón legítimo, se **para y se explica al
humano** (qué regla, dónde, por qué) antes de tocar ninguna configuración. Para
los agentes de IA esto está además forzado técnicamente: los comentarios de
desactivación no tienen efecto, un hook pide confirmación humana antes de editar
la configuración de los gates y cualquier cambio en ella (también por terminal)
se avisa al terminar el turno y en el PR
([`../ai/workflow.md`](../ai/workflow.md)).

## 6. Definition of Done

Una tarea (feature, fix, refactor) **no está terminada** hasta que:

1. El código sigue la arquitectura ([`overview.md`](overview.md) y los
   documentos enlazados).
2. Cada fichero nuevo o modificado con lógica tiene su test y cumple la
   cobertura por fichero.
3. Cada flujo de usuario nuevo o modificado tiene su e2e.
4. Cada endpoint nuevo tiene su mock MSW registrado.
5. Los textos están en el fichero de traducciones, los `TODO` registrados en
   `docs/project/TODOS.md` (lo comprueban `lint:i18n` y `lint:todos`) y la
   documentación actualizada si cambia una convención (`lint:links` detecta los
   enlaces rotos).
6. **`npm run check` termina en verde de principio a fin** (exit code 0), sin
   relajar ningún gate. Si el build muestra avisos de presupuesto nuevos, se
   resuelven.

Si solo cambia documentación (`*.md`), basta `npm run check:static` (también
para retoques de documentación hechos después de un `npm run check` en verde).

## 7. Checklist de revisión (PR o generación de IA)

- [ ] Ficheros en la carpeta correcta y al nivel más bajo posible; sin imports
      entre dominios
- [ ] API: carpeta `{api}/{familia}`, URL desde la constante de la API, tipos
      `{Method}Request/Response`, test y mock MSW registrado
- [ ] Tipos con `type`, átomos de `shared/models/`, sin `any` ni `!`
- [ ] Componentes según la anatomía del framework
      ([`../stack/angular.md`](../stack/angular.md)); toda pantalla que lee
      datos pinta los estados de carga, error (con reintento) y datos
- [ ] Estilos con tokens y mixins de `src/styles/`; sin redefinir clases
      globales
- [ ] Cero texto visible hardcodeado; claves con la convención; título de la
      ruta con su clave
- [ ] `id` en todo elemento interactuable; accesibilidad mínima
      ([`accessibility.md`](accessibility.md)) y axe en verde
- [ ] Early returns, llaves siempre, funciones pequeñas
- [ ] Tests unitarios (cobertura por fichero) y e2e del flujo
- [ ] Ninguna aserción de un test existente borrada o cambiada sin explicación
      (aviso del hook Stop / job `review-signals`)
- [ ] Ningún cambio en la configuración de los gates sin explicación (aviso del
      hook Stop / job `review-signals`); nunca para relajarlos
- [ ] TODOs registrados; commit convencional
- [ ] **`npm run check` en verde**, sin gates relajados
