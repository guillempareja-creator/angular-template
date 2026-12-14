# Trabajar con IA (GitHub Copilot y Claude Code)

> Cómo está preparado el repositorio para que **GitHub Copilot y Claude Code**
> trabajen igual, con una **única fuente de verdad**, y para que **se validen
> solos** antes de dar una tarea por terminada.

## 1. La idea

- La IA implementa; el humano revisa la **funcionalidad**; la **calidad del
  código** la garantizan los gates
  ([`../architecture/quality.md`](../architecture/quality.md)) y los hooks de
  este documento.
- Nada es una caja negra: cada convención está documentada en `docs/` y
  ejemplificada en el código, para que el humano entienda siempre cómo funciona
  y cómo escala el proyecto.

## 2. Qué lee cada herramienta

| Fichero                                     | Para qué                                        | Copilot (VS Code / CLI) | Copilot cloud agent | Claude Code (local y cloud) |
| ------------------------------------------- | ----------------------------------------------- | :---------------------: | :-----------------: | :-------------------------: |
| `AGENTS.md`                                 | Instrucciones siempre cargadas (fuente única)   |            ✓            |          ✓          |  ✓ vía `.claude/CLAUDE.md`  |
| `.claude/CLAUDE.md`                         | Importa `AGENTS.md` (`@../AGENTS.md`)           |            —            |          —          |              ✓              |
| `.claude/skills/*/SKILL.md`                 | Procedimientos bajo demanda                     |            ✓            |          ✓          |              ✓              |
| `.claude/settings.json` → `hooks`           | Auto-validación determinista (§5)               |            ✓            |          ✗          |              ✓              |
| `.github/hooks/quality-gates.json`          | Los mismos hooks, para el agente cloud (§5)     |    — (no hacen nada)    |          ✓          |              —              |
| `.claude/settings.json` → `permissions`     | Comandos seguros sin confirmación               |            —            |          —          |              ✓              |
| `.github/workflows/copilot-setup-steps.yml` | Entorno del agente cloud (Node + `setup.mjs`)   |            —            |          ✓          |              —              |
| `scripts/ai/setup.mjs`                      | Prepara una máquina cloud: deps y Chromium (§8) |            —            |          ✓          | ✓ solo cloud (SessionStart) |
| `docs/`                                     | Referencia detallada (se lee cuando toca)       |            ✓            |          ✓          |              ✓              |

Por qué así:

- **`AGENTS.md`** es el estándar abierto de instrucciones para agentes: lo leen
  Copilot (VS Code, CLI, agente cloud) y Claude Code (que además lo importa
  desde `.claude/CLAUDE.md`, así funciona en cualquier versión). Ya no existe
  `.github/copilot-instructions.md`: tener dos ficheros de instrucciones solo
  sirve para que diverjan.
- **`.claude/skills/`** es la única carpeta de skills que leen **ambas**
  herramientas de forma nativa (Copilot busca skills de proyecto en
  `.github/skills/`, `.agents/skills/` y `.claude/skills/`; Claude Code solo en
  `.claude/skills/`). Una sola copia, sin sincronizar nada.
- **Hooks en `.claude/settings.json`**: el runtime de Copilot (VS Code, CLI y
  app) también lee ese fichero (formato de Claude), así que un único fichero de
  hooks sirve para las dos herramientas, en local y en las sesiones cloud de
  Claude Code.
- **`.github/hooks/quality-gates.json`**: el agente cloud de Copilot **solo**
  lee hooks de `.github/hooks/`. Ese fichero llama a los **mismos scripts** con
  `--copilot-cloud`: fuera del agente cloud (que se detecta por la variable
  `COPILOT_AGENT_PROMPT`) no hacen nada, porque Copilot en VS Code y CLI leen
  las dos carpetas y cada hook se ejecutaría dos veces.

## 3. Dónde vive cada cosa

| Tipo de conocimiento                            | Dónde                                              | Cuándo se carga                       |
| ----------------------------------------------- | -------------------------------------------------- | ------------------------------------- |
| Lo que se puede comprobar automáticamente       | Gates (ESLint, tests, dependency-cruiser…) y hooks | Siempre: se ejecuta, no se lee        |
| Lo imprescindible en **todas** las tareas       | `AGENTS.md` (breve)                                | En cada petición                      |
| Procedimientos paso a paso (crear un endpoint…) | Skills (`.claude/skills/`)                         | Cuando la tarea lo pide               |
| Detalle y razones                               | `docs/`                                            | Cuando la IA o el humano lo necesitan |

**Regla para añadir conocimiento**, en este orden: ¿se puede **automatizar**
(regla de lint, test, hook)? → hazlo. ¿Es un **procedimiento** repetible? →
skill (`create-skill`). ¿Es **detalle** de referencia? → `docs/`. ¿Hace falta
**siempre** y en pocas palabras? → `AGENTS.md`. Cada regla vive en un solo
sitio; los demás enlazan.

## 4. Skills

El índice está en [`.claude/skills/README.md`](../../.claude/skills/README.md).
Se invocan escribiendo `/nombre` en el chat (Copilot y Claude Code) o se cargan
solas cuando la petición encaja con su descripción. La primera de todas es
`/new-project`, que convierte el template en el proyecto real.

## 5. Auto-validación por capas

Que la IA "se acuerde" de validar no basta: el DoD se apoya en mecanismos que no
dependen de su memoria.

| Capa | Mecanismo                | Qué garantiza                                                                                                                                                                                                                                |
| ---- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | `AGENTS.md`              | La IA conoce el DoD y la regla de no relajar gates                                                                                                                                                                                           |
| 2    | Skill `verify`           | Bucle `npm run check` → leer errores → corregir → repetir hasta verde                                                                                                                                                                        |
| 3    | Hook **Stop**            | La IA no puede cerrar con cambios sin verificar, ni con tests existentes debilitados o la configuración de los gates cambiada sin explicarlo (ver abajo)                                                                                     |
| 4    | Hook **PreToolUse**      | No puede editar la configuración de los gates sin tu confirmación                                                                                                                                                                            |
| 5    | Gates sin vías de escape | Los `eslint-disable`/`stylelint-disable` no tienen efecto; `@ts-ignore` y similares están prohibidos; tests sin aserciones o con aserciones condicionales no pasan el lint                                                                   |
| 6    | Hooks de git             | `pre-commit`, `commit-msg` y `pre-push` (`check:static` + `test:scripts` + `test:ci`)                                                                                                                                                        |
| 7    | CI (`ci.yml`)            | Todos los gates en GitHub en cada push y PR; no se puede saltar. En los PR, aviso de tests existentes debilitados y de cambios en la configuración de los gates (`review-signals`), y aprobación de los code owners si `main` está protegida |

### Cómo funcionan los hooks (`scripts/ai/`)

- **Sello DoD** ([`scripts/ai/dod.mjs`](../../scripts/ai/dod.mjs)):
  `npm run check` y `npm run check:static`, al terminar en verde, guardan la
  **huella** del estado de los ficheros (un hash de árbol de git: cambia si se
  edita cualquier fichero, no si se hace commit) en
  `node_modules/.cache/ai-dod/`. Si tras un `npm run check` en verde solo se
  retoca documentación (`*.md`), basta un `npm run check:static` encima.
  **Solo** esos dos scripts pueden escribir el sello: una llamada manual a
  `dod.mjs stamp` se rechaza, así la IA no puede "sellar" sin pasar los gates.
  `node scripts/ai/dod.mjs status` dice si el estado actual está verificado.
- **SessionStart** (`hooks/session-start.mjs`): guarda la huella al empezar la
  sesión, para no exigir a la IA que verifique cambios que ya eran tuyos, y le
  avisa si la versión de Node no cumple `engines` (`npm run check` fallaría: se
  cambia con `fnm use` / `nvm use`, que leen `.nvmrc`). En una sesión cloud de
  Claude Code, antes prepara la máquina (§8).
- **Stop** (`hooks/stop.mjs`): cuando la IA termina un turno, si ha cambiado
  ficheros durante la sesión y no hay un sello válido para el estado actual,
  **bloquea el cierre una vez** pidiéndole que ejecute `verify`
  (`npm run check`; si solo cambió `*.md`, basta `check:static`). Si la IA no
  había terminado (por ejemplo, te está haciendo una pregunta), lo dice y vuelve
  a parar: entonces se le deja terminar y **tú ves un aviso** de cambios sin
  verificar. Además, comprueba la **integridad de los tests**
  ([`scripts/ai/test-integrity.mjs`](../../scripts/ai/test-integrity.mjs)): si
  respecto al inicio de la sesión se han borrado o cambiado aserciones o casos
  de specs que ya existían, bloquea el cierre para que la IA te explique test
  por test qué cambió y por qué (o lo restaure si fue para conseguir el verde),
  y **tú ves un aviso** con los ficheros, que no depende de lo que diga la IA.
  Es la versión automática de "hacer commit antes y comprobar que los tests no
  se tocan", sin commits intermedios. Igual con la **configuración de los
  gates** (`scripts/ai/gate-config.mjs`): si cambió durante la sesión, por
  cualquier vía (también comandos de terminal, que el hook PreToolUse no ve), la
  IA debe explicarte fichero por fichero qué cambió y por qué. Cada informe se
  avisa una vez por sesión
  ([`../architecture/testing.md`](../architecture/testing.md) §5).
- **PreToolUse** (`hooks/guard-gates.mjs`): antes de que la IA edite un fichero
  de la configuración de los gates (`eslint.config.mjs`, `stylelint.config.js`,
  `knip.json`, `.dependency-cruiser.cjs`, `tsconfig*.json`, `angular.json`,
  `playwright.config.ts`, `package.json`, `.prettier*`, `.npmrc`, `.husky/`,
  `.github/workflows/`, `.github/hooks/`, `.github/CODEOWNERS`,
  `.claude/settings*.json`, `scripts/ai/` o `scripts/checks/`; lista única en
  `scripts/ai/gate-config.mjs`), te pide confirmación (leerlos nunca la pide).
  En modos sin humano (autopilot, agente cloud de Copilot) la edición se deniega
  y la IA debe parar y explicártelo.

Los hooks nunca rompen el trabajo: si algo falla (sin git, sin Node…), dejan
pasar.

## 6. Flujo de trabajo recomendado

1. **Describe la tarea con criterios de aceptación** (qué ve y hace el usuario).
   Con `/new-task` la IA te entrevista, propone los criterios (incluidos los
   casos de error y límite que no hayas pensado) y la guarda en
   `docs/project/tasks/` con su fila en `docs/project/BACKLOG.md`. Tú fijas el
   **qué** y, si quieres, restricciones técnicas (dependencias, contratos…).
2. **Modo plan** para todo lo que no sea trivial: con `/implement-task` la IA
   explora, propone el **cómo**, te pregunta solo las decisiones técnicas reales
   (con su recomendación) y escribe el plan en la tarea; tú apruebas. Al cerrar,
   cada criterio queda enlazado a su test.
3. **E2E primero** para un flujo nuevo: define "terminado" desde el punto de
   vista del usuario.
4. **Implementación + tests unitarios** con el bucle rápido
   (`npm run test:file -- <ruta>`).
5. **`verify`**: `npm run check` completo en verde.
6. **Tu revisión funcional**: `npm start` y probar el flujo. En el diff, mira
   sobre todo la ubicación de los ficheros, los nombres y que los tests prueban
   comportamiento real.
7. **Commit convencional** y PR; la CI repite todos los gates.

## 7. Buenas prácticas

- **Tareas pequeñas y concretas**, una por conversación. Contexto limpio =
  mejores resultados.
- **Abre la sesión en la raíz del repositorio** (los hooks usan rutas relativas
  a la raíz).
- **Si la IA repite un error, no lo corrijas otra vez en el chat**: conviértelo
  en una regla automática o, si no se puede, en la skill o el documento que
  corresponda.
- No pegues en el chat reglas que ya están en `AGENTS.md`, las skills o `docs/`.
- Pide a la IA que **explique qué ha hecho y por qué**, y que actualice la
  documentación cuando cambie una convención.
- Mantén `AGENTS.md` corto: cada línea se carga en todas las peticiones.
- Un patrón nuevo que se repite → skill nueva con `/create-skill`.

## 8. Entornos, workflows de GitHub y opcionales

Dónde se ejecuta la IA y quién prepara su máquina para pasar `npm run check`:

| Dónde trabaja la IA                                            | Quién prepara la máquina                                                                 |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Tu PC (Copilot o Claude Code en VS Code o en terminal)         | Tú, una vez: `npm ci` + `npm run e2e:install`. No hace falta ningún fichero más          |
| Agente cloud de Copilot (issue asignada a Copilot en GitHub)   | `copilot-setup-steps.yml` → `node scripts/ai/setup.mjs`                                  |
| Sesión cloud de Claude Code (claude.ai/code, `claude --cloud`) | Hook SessionStart → `setup.mjs` cuando `CLAUDE_CODE_REMOTE=true` (en local no hace nada) |

`scripts/ai/setup.mjs` es la fuente única de "qué necesita la máquina" (`npm ci`
si cambió el `package-lock.json` y Chromium de Playwright). Para las sesiones
cloud de Claude Code, el entorno (en claude.ai/code) debe tener red **Limited**
con **Allow package managers** (la opción por defecto); si la descarga de
Chromium falla por red, añade los hosts de descarga de Playwright
(`cdn.playwright.dev`, `playwright.download.prss.microsoft.com`) en _Allowed
domains_. Si la preparación falla, el hook se lo dice a la IA para que te lo
explique en lugar de relajar un gate.

- **Incluidos**: `ci.yml` y `copilot-setup-steps.yml` (explicados en
  [`../architecture/quality.md`](../architecture/quality.md) §4).
- **Opcional — Claude Code en GitHub** (`claude.yml`): responde a `@claude` en
  issues y PRs. No se incluye porque necesita la app de Claude en el repositorio
  y el secreto `ANTHROPIC_API_KEY` (facturación aparte). Se instala desde Claude
  Code con `/install-github-app`.
- **Opcional — MCP de Playwright**: permite a la IA abrir la app en un navegador
  e inspeccionarla. No se incluye por defecto (los e2e, las trazas y
  `error-context.md` ya cubren la validación). Para activarlo:

  ```jsonc
  // .vscode/mcp.json (Copilot en VS Code)
  { "servers": { "playwright": { "command": "npx", "args": ["@playwright/mcp@latest"] } } }

  // .mcp.json (Claude Code)
  { "mcpServers": { "playwright": { "command": "npx", "args": ["@playwright/mcp@latest"] } } }
  ```

- **Opcional — formatear tras cada edición** (hook `PostToolUse` con Prettier):
  no se incluye porque el `pre-commit` ya formatea y `format:check` lo detecta;
  añadiría latencia a cada edición.

## 9. Limitaciones conocidas

- Los hooks de Copilot están en _preview_ y requieren que el workspace sea de
  confianza.
- El aviso directo al humano (`systemMessage` del hook Stop) solo está
  documentado en Claude Code. En Copilot el bloqueo obliga igualmente a la IA a
  explicarse, y en los PR la CI (`review-signals`) avisa de los tests
  debilitados y de los cambios en los gates sin depender de la IA.
- Los hooks del agente cloud de Copilot dependen de que exponga la variable
  `COPILOT_AGENT_PROMPT` (documentada por GitHub); si dejara de hacerlo, no se
  ejecutarían (fallan abiertos) y la garantía sería `AGENTS.md`, `verify` y la
  CI.
- La protección **previa** de los gates (PreToolUse) cubre las herramientas de
  edición, no los comandos de terminal que escriben ficheros. Esos cambios no se
  pueden impedir, pero no pasan inadvertidos: el hook Stop y el job
  `review-signals` de la CI los avisan, y con la protección de `main` los code
  owners deben aprobarlos.
- Copilot en Visual Studio, JetBrains y Eclipse (y la code review de Copilot
  dentro del IDE) solo leen `.github/copilot-instructions.md`. Si el equipo los
  usa, crea ese fichero con una sola línea que remita a `AGENTS.md`; nunca
  copies las reglas.
- `npm run check` necesita la versión de Node de `engines` (`package.json`).

## 10. Comprobar que todo se carga

- **Copilot en VS Code**: _Chat: Open Customizations_ → pestañas _Instructions_,
  _Skills_ y _Hooks_; escribir `/` en el chat lista las skills.
- **Copilot CLI**: `/instructions` y `/skills`.
- **Claude Code**: `/context` (debe aparecer `AGENTS.md` entre los ficheros de
  memoria), `/skills` y `/hooks`.

## 11. Mantener la configuración de IA

- **Skill nueva**: `/create-skill` (carpeta `.claude/skills/{nombre}/SKILL.md` +
  fila en el índice).
- **Regla nueva**: primero intentar automatizarla; si no, a la skill o al
  documento de `docs/` que corresponda; solo si hace falta siempre, una línea en
  `AGENTS.md`.
- **Hooks**: `.claude/settings.json` + `scripts/ai/hooks/` (protegidos: piden
  confirmación). Un hook nuevo se registra también en
  `.github/hooks/quality-gates.json` (evento en camelCase y `--copilot-cloud`)
  para que llegue al agente cloud de Copilot.
- **Un gate nuevo** (otro comprobador, otra herramienta de calidad): su
  configuración se añade a `PROTECTED_PATHS` de `scripts/ai/gate-config.mjs` y a
  `.github/CODEOWNERS` (un test de `npm run test:scripts` falla si las dos
  listas no cubren los mismos ficheros).
- **Algo nuevo que necesite la máquina** (otra herramienta, otro navegador): en
  `scripts/ai/setup.mjs`, que sirve a los dos entornos cloud.
