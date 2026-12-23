# App Template 🧩

> **Plantilla para arrancar aplicaciones frontend construidas con IA.** No es una app funcional: es
> la arquitectura, las convenciones, los quality gates y la configuración de IA (GitHub Copilot y
> Claude Code) ya montados, más un ejemplo mínimo que enseña cómo se programa aquí.
>
> Hoy el stack es **Angular 22 (zoneless)**, pero la arquitectura es agnóstica de framework: la skill
> `new-project` adapta el template si el proyecto usa otro.

---

<!-- template:start -->

## 🚀 Arrancar un proyecto nuevo

```bash
git clone <repo-url> mi-proyecto
cd mi-proyecto
npm install
npm run e2e:install   # una vez por máquina: navegador de Playwright
```

Abre la carpeta en VS Code y, en el chat de **GitHub Copilot** o de **Claude Code** (mismo comando
en los dos):

```
/new-project Una app para gestionar expedientes: listado con filtros, alta y edición
```

La skill [`new-project`](.claude/skills/new-project/SKILL.md) pregunta lo que falte (nombre,
framework, APIs…), renombra los placeholders, sustituye el ejemplo por los dominios reales con sus
tests unitarios y e2e, deja la documentación al día y termina con **`npm run check` en verde**.

### …o a mano

```bash
npm run rename -- "Gestión de Expedientes"            # slug derivado del nombre
npm run rename -- "Gestión de Expedientes" --slug exp # slug explícito
npm run rename -- "Gestión de Expedientes" --dry      # ver qué cambiaría
```

`rename` sustituye los dos primeros placeholders (también en `package-lock.json`) y quita de este
README las secciones que solo sirven al template. Después, sigue la checklist de la skill
`new-project`.

---

## 🏷️ Placeholders del template

| Placeholder                     | Dónde vive                                                                    | Sustituir por                        |
| ------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------ |
| `app-template`                  | `package.json`, `package-lock.json`, `angular.json`, docs                     | Slug técnico en kebab-case           |
| `App Template`                  | `src/index.html`, `src/assets/i18n/es.json` (`app.name`), docs                | Nombre visible de la aplicación      |
| Carpeta del repo                | Sistema de ficheros                                                           | El slug (**a mano**, editor cerrado) |
| API `example-api`               | `src/environments/` (`apis.exampleApi`), `src/app/core/api/example-api/`, `src/fake-backend/handlers/example-api/` | Las APIs reales y sus URLs |
| Página `main`                   | `src/app/pages/main/`, `e2e/specs/main/`, `e2e/pages/main/`                   | Primera pantalla real                |
| Paleta de color                 | `src/styles/base/_variables.scss`                                             | Colores de marca                     |
| Favicon                         | `src/assets/images/favicon.ico`                                               | Icono del proyecto                   |
| Responsables de los gates       | `.github/CODEOWNERS`                                                          | Usuarios o equipo técnico            |

Los dos primeros los cubre `npm run rename`; el resto es decisión de proyecto.

---

<!-- template:end -->

## Estudio de diseño

Ejecuta `npm run design` y abre [el estudio](http://localhost:4400/). No necesitas
arrancar Angular ni un backend. Explora los tokens reales, abre el
[catálogo de bolígrafos](http://localhost:4400/#pages/catalog) y pulsa **Presentar**
para navegar sin herramientas. **Ver código** muestra la página y los componentes
que utiliza, con su HTML y SCSS originales.

Para diseñar otra pantalla, edita [design/](design/) o pide, por ejemplo,
`/design Diseña la portada y la ficha de una librería de barrio`. El estudio
se actualiza al guardar y **no se incluye en el despliegue**.
[Guía de creación y paso a Angular](docs/architecture/design.md).

## 📚 Documentación

| Documento                                                        | Para qué                                                         |
| ---------------------------------------------------------------- | ---------------------------------------------------------------- |
| [`AGENTS.md`](AGENTS.md)                                         | Instrucciones para los agentes de IA (fuente única)             |
| [`docs/architecture/`](docs/architecture/overview.md)            | Arquitectura agnóstica: capas, API, estilos, i18n, accesibilidad, testing, calidad y DoD |
| [`docs/stack/angular.md`](docs/stack/angular.md)                 | Particularidades de Angular                                     |
| [`docs/ai/workflow.md`](docs/ai/workflow.md)                     | Cómo trabajamos con IA y cómo se auto-valida                    |
| [`.claude/skills/README.md`](.claude/skills/README.md)           | Skills disponibles (procedimientos paso a paso)                 |
| [`docs/project/TODOS.md`](docs/project/TODOS.md)                 | Pendientes reales del proyecto                                  |
| [`docs/project/BACKLOG.md`](docs/project/BACKLOG.md)             | Backlog de tareas con criterios de aceptación (`docs/project/tasks/`) |

---

## 🧱 Qué trae montado

- **Angular 22** standalone + **signals**, **zoneless**, `OnPush`, control flow moderno y
  `resource()` para leer datos (estados de carga, error y reintento de serie).
- **Arquitectura por capas**: `core/` (infraestructura) · `pages/` (dominios, _vertical slices_) ·
  `shared/` (reutilizables entre 2+ dominios), con las carpetas vacías marcadas para que se vea dónde
  va cada cosa.
- **Capa de API para una o varias APIs**: `core/api/{api}/{familia}/`, URL de cada API por entorno y
  un endpoint de ejemplo (`GET /example`) pintado en la página `main`.
- **Interceptor HTTP único**, vacío, como punto de enganche para la lógica transversal de cada
  proyecto.
- **Fake backend con MSW**, espejo de la capa de API: la app y los e2e arrancan sin backend real, y
  un endpoint sin mock falla con un error que lo nombra. `npm run start:api` usa la API real de test
  a través de un proxy, sin CORS.
- **i18n** con `@ngx-translate` (cero texto hardcodeado, comprobado automáticamente) y título
  traducido en cada pantalla.
- **Estilos propios**: capa compartida (`src/styles/`: tokens, reset moderno, rejilla, mixins) +
  estilos encapsulados por componente, con Stylelint impidiendo valores fuera de los tokens.
- **Accesibilidad**: enlace "saltar al contenido", títulos por pantalla, estados anunciados,
  `prefers-reduced-motion` y axe (WCAG 2.2 AA) en cada e2e.
- **Tests**: Vitest con cobertura mínima por fichero, Playwright para los flujos de usuario y
  `node:test` para el tooling, con detección de tests debilitados.
- **Quality gates** estrictos y sin vías de escape (también i18n, enlaces de la documentación y
  TODOs), hooks de git, CI en GitHub Actions, `CODEOWNERS` y plantilla de PR.
- **IA preparada**: `AGENTS.md`, skills y hooks de auto-validación compartidos por Copilot y Claude
  Code.

**Lo que no trae, a propósito**: autenticación, notificaciones, loader global, formularios ni
librerías de UI. Cada proyecto los decide; dónde encajan está documentado en
[`docs/architecture/api.md`](docs/architecture/api.md) y
[`docs/stack/angular.md`](docs/stack/angular.md).

Dependencias de runtime: Angular, `rxjs`, `tslib` y `@ngx-translate/core`. Nada más.

---

## 🛠️ Desarrollo

Requisitos: **Node.js 24** (`engines` admite ≥ 24.15; `.nvmrc` fija la versión exacta del equipo,
la misma que usa la CI) y npm. Con un gestor de versiones, `fnm use` / `nvm use` toman la versión de
`.nvmrc` (nvm-windows no lee `.nvmrc`: `nvm install <versión>` y `nvm use <versión>`); con `fnm`,
añade `fnm env --use-on-cd --shell powershell | Out-String | Invoke-Expression` a tu perfil de
PowerShell (o el equivalente de tu shell) para que cambie sola al entrar en la carpeta: si no, manda
el Node del sistema aunque fnm tenga instalada otra versión. El Angular CLI va como dependencia del
proyecto (`npx ng …`).

| Comando                      | Qué hace                                                                 |
| ---------------------------- | ------------------------------------------------------------------------ |
| `npm start`                  | Dev server con el fake backend MSW → http://localhost:4200               |
| `npm run start:api`          | Dev server sin el mock, contra las APIs de test a través del proxy (`proxy.conf.mjs`) |
| `npm run build`              | Build de producción (con presupuestos de bundle)                         |
| `npm run build:tst`          | Build para el entorno de test                                            |
| `npm test`                   | Tests unitarios en modo watch                                            |
| `npm run test:file -- <ruta>`| Tests de un fichero o carpeta, sin cobertura (bucle rápido)              |
| `npm run test:ci`            | Todos los tests + cobertura por fichero                                  |
| `npm run test:scripts`       | Tests del tooling de `scripts/` (`node:test`)                            |
| `npm run test:integrity`     | Aserciones de tests existentes borradas o cambiadas (`-- origin/main` para comparar con la rama base) |
| `npm run gates:changes`      | Ficheros de configuración de los gates cambiados (`-- origin/main` para comparar con la rama base) |
| `npm run e2e:install`        | Instala Chromium para Playwright (una vez por máquina)                   |
| `npm run e2e`                | Tests e2e (Playwright + axe) contra `ng serve` + MSW                     |
| `npm run e2e:ui`             | Tests e2e en modo UI (depuración paso a paso)                            |
| `npm run e2e:report`         | Abre el último informe HTML de Playwright                                |
| `npm run lint`               | ESLint (TS, plantillas, a11y, complejidad, orden de imports, arquitectura) |
| `npm run lint:styles`        | Stylelint (incluye tokens obligatorios)                                  |
| `npm run lint:i18n`          | Claves de traducción y texto hardcodeado en plantillas                   |
| `npm run lint:links`         | Enlaces de la documentación                                              |
| `npm run lint:todos`         | `TODO` del código ↔ `docs/project/TODOS.md`                              |
| `npm run lint:arch`          | dependency-cruiser: capas, ciclos, huérfanos                             |
| `npm run lint:unused`        | knip: ficheros, exports y dependencias sin usar                          |
| `npm run typecheck`          | `tsc` sobre app, specs y e2e                                             |
| `npm run format`             | Prettier + arreglos automáticos de Stylelint                             |
| `npm run check:static`       | Formato + lints + arquitectura + código muerto + tipos                   |
| `npm run check`              | **Los gates de la CI** (todos salvo `audit:prod`): `check:static` + tests + `build` + `e2e` ← DoD |
| `npm run audit:prod`         | `npm audit` de las dependencias de producción                            |
| `npm run rename -- "Nombre"` | Sustituye los placeholders del template                                  |

El fake backend solo existe en `npm start`: `start:api`, los e2e y los builds de test y producción
no lo incluyen. Cómo se elige quién responde a cada API: [`docs/architecture/api.md`](docs/architecture/api.md#2-url-base-de-cada-api-entornos).

---

## ✅ Quality gates y Definition of Done

Una tarea **no está terminada hasta que `npm run check` pasa en verde de principio a fin**, y nunca
se relaja un gate para conseguirlo: se arregla el código. Detalle en
[`docs/architecture/quality.md`](docs/architecture/quality.md).

---

## 🤝 Mantener el template

Las mejoras genéricas (utils, reglas, skills, documentación) vuelven a este repositorio; la lógica de
dominio de cada proyecto, **nunca**. Una convención nueva se documenta en `docs/`, se automatiza en
los gates si es posible y, si merece una guía paso a paso, se convierte en skill (`/create-skill`).
