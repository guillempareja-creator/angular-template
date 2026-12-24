# AGENTS.md — App Template

> Instrucciones para agentes de IA (GitHub Copilot, Claude Code y cualquier agente compatible con
> `AGENTS.md`). Es la **fuente única**: no se duplican en otros ficheros. Cómo está montada la IA en
> este repo: [`docs/ai/workflow.md`](docs/ai/workflow.md).

## Este repositorio es un template

Mientras exista la skill `new-project` (`.claude/skills/new-project/`), el repo es un cascarón sin
dominio propio. Si el usuario describe la aplicación que quiere construir o pide arrancar el
proyecto, **carga la skill `new-project` antes de tocar nada**. Si solo pide diseñar o prototipar,
usa `design`: el estudio no convierte el template en una aplicación.
Si existe diseño para una pantalla, enlázalo en su tarea y sigue el
[traspaso obligatorio](docs/architecture/design.md#pasar-a-la-aplicación): recrea los componentes
desde cero y replica los valores con tokens de la app. Nunca importes ni despliegues `design/`.
No deduzcas el framework del producto por las dependencias de la plantilla. Consulta
el [contrato y la implementación activa](docs/stack/README.md) antes de escribir código de UI.

## Definition of Done — leer antes de empezar

- Una tarea **no está terminada hasta que `npm run check` termina en verde** de principio a fin
  (exit code 0). Si solo cambiaste documentación (`*.md`), basta `npm run check:static`.
- Cierra cada tarea con la skill `verify` (bucle check → corregir → repetir). Un hook bloquea el
  cierre si hay cambios sin verificar.
- Todo fichero con lógica lleva su test unitario (cobertura **por fichero** 90/85/90/90) y todo
  flujo de usuario nuevo o modificado, su e2e de Playwright.
- **Nunca relajes un gate**: prohibido desactivar o rebajar reglas, `eslint-disable`, `@ts-ignore`,
  `@ts-expect-error`, bajar umbrales, subir presupuestos, excluir ficheros, `.skip`/`.only` o borrar
  tests que fallan. Si una regla bloquea un patrón legítimo, **para y explícaselo al humano** (qué
  regla, dónde, por qué). Editar la configuración de los gates pide confirmación humana y cualquier
  cambio en ella (también por terminal) lo detectan el hook Stop y la CI.
- **Nunca debilites un test existente para que pase**: no borres ni cambies sus aserciones; arregla
  el código. Si cambió el comportamiento esperado, explica al humano qué test cambias y por qué (el
  hook Stop y la CI lo detectan).
- Primera vez en una máquina: `npm run e2e:install`. Node según `engines` de `package.json`: la
  versión exacta del equipo está en `.nvmrc` (`fnm use` / `nvm use` la leen; nvm-windows no:
  `nvm use <versión>`).

## Comandos

```bash
npm start                      # app con el fake backend MSW → http://localhost:4200
npm run design                 # estudio local opcional, sin arrancar la app → http://localhost:4400
npm run start:api              # app contra las APIs de test (proxy), sin el mock
npm run test:file -- <ruta>    # bucle rápido: tests de un fichero o carpeta, sin cobertura
npx eslint <ruta> --fix        # bucle rápido: lint (y orden de imports) de lo que estás tocando
npm run format                 # Prettier + arreglos de Stylelint
npm run check:static           # formato, lints (código, estilos, i18n, enlaces, TODOs), arquitectura y tipos
npm run check                  # DoD: check:static + test:scripts + test:ci + build + e2e
```

## Mapa

```
src/app/core/      api/{api}/{familia}/ (servicios HTTP) · interceptors/ (interceptor único) · i18n/ (+ título) · guards/ · services/
src/app/pages/     dominios de negocio (vertical slices); main/ es solo el inicio sin datos
src/app/shared/    reutilizables entre 2+ dominios (components, enums, models, pipes, utils…)
src/fake-backend/  mock MSW, espejo de core/api (handlers/{api}/{familia}/)
src/environments/  URL de cada API por entorno (environment.apis)
src/styles/        estilos compartidos: tokens, reset moderno, clases ui, mixins
e2e/               Playwright: specs/{domain}/{flujo}.spec.ts · pages/ (Page Objects) · fixtures/ · support/ (textos)
design/            Estudio local: HTML y SCSS, componentes y páginas fuera del build (docs/architecture/design.md)
scripts/           checks/ (gates propios) · ai/ (hooks y sello DoD) · rename-project.mjs
docs/              architecture/ · stack/ · ai/ · project/ (siempre en subcarpetas)
```

## Reglas que aplican siempre

- Ficheros en el **nivel más bajo posible**; suben a `shared/` solo con un 2º consumidor real. Un
  dominio no importa otro; `core/` y `shared/` no importan `pages/`; la app no importa
  `fake-backend/`.
- **API**: `core/api/{api}/{familia}/`; URL = constante de la API + ruta;
  devuelve `Promise`; tipos `{Method}Request`/`{Method}Response`; test + mock MSW registrado.
- **TypeScript**: `type` (nunca `interface` para datos), `import type`, sin `any` (`unknown` + type
  guard), sin `!`, sin _magic strings/numbers_ (enum o constante).
- **UI**: sigue las convenciones del [stack activo](docs/stack/README.md). Cada ruta tiene título
  traducido. Las lecturas muestran carga, error con reintento, datos y vacío si procede.
- **Textos**: cero texto visible hardcodeado; traducción en la vista y helper tipado en TS;
  claves literales `{domain}.{component}.{grupo}.{clave}` en `src/assets/i18n/es.json` (lo comprueba
  `npm run lint:i18n`).
- **Estilos**: hoja aislada por componente con `@use 'imports' as *;`; siempre tokens y mixins de
  `src/styles/`; sin valores hardcodeados ni estilos inline; las clases de `src/styles/ui/` se usan,
  no se redefinen.
- `id="{domain}-{component}-{type}-{element}"` en todo elemento interactuable; `type` en los
  botones, `alt` en las imágenes y `<label>` asociado a cada control.
- Early returns, llaves siempre y funciones pequeñas (complejidad ≤ 10, ≤ 60 líneas).
- Código, comentarios y nombres de fichero en **inglés**; textos de usuario en español vía i18n.
- Todo `// TODO` se registra en `docs/project/TODOS.md` (skill `track-todos`; lo comprueba
  `npm run lint:todos`).
- Commits: conventional commits (`feat:`, `fix:`, `refactor:`…), sin trailers de coautoría de IA
  (`Co-authored-by: Copilot`, Claude…).

## Skills (`.claude/skills/`)

| Tarea                                                     | Skill            |
| --------------------------------------------------------- | ---------------- |
| Convertir el template en el proyecto real                 | `new-project`    |
| Diseñar o prototipar antes de implementar                 | `design`         |
| Crear una pantalla o un componente                        | `new-page`       |
| Conectar un endpoint (servicio, tipos, test y mock MSW)   | `api-endpoint`   |
| Añadir o cambiar textos visibles                          | `i18n`           |
| Escribir tests unitarios                                  | `unit-testing`   |
| Escribir tests e2e                                        | `e2e-testing`    |
| Cerrar una tarea (Definition of Done)                     | `verify`         |
| Registrar o resolver un TODO                              | `track-todos`    |
| Definir una tarea con criterios de aceptación (backlog)   | `new-task`       |
| Implementar una tarea del backlog (plan → código → tests) | `implement-task` |
| Trabajar en paralelo en un worktree desde la rama actual  | `worktree`       |
| Crear una skill nueva                                     | `create-skill`   |

## Antes de…

| Vas a…                                         | Lee                                                                    |
| ---------------------------------------------- | ---------------------------------------------------------------------- |
| Crear ficheros o carpetas                      | [`docs/architecture/overview.md`](docs/architecture/overview.md)       |
| Tocar llamadas HTTP, entornos o el mock        | [`docs/architecture/api.md`](docs/architecture/api.md)                 |
| Escribir estilos                               | [`docs/architecture/styles.md`](docs/architecture/styles.md)           |
| Escribir componentes, rutas o formularios      | [Contrato y stack activo](docs/stack/README.md)                        |
| Escribir plantillas o pantallas (a11y)         | [`docs/architecture/accessibility.md`](docs/architecture/accessibility.md) |
| Escribir tests                                 | [`docs/architecture/testing.md`](docs/architecture/testing.md)         |
| Tocar gates, git hooks o CI                    | [`docs/architecture/quality.md`](docs/architecture/quality.md)         |
