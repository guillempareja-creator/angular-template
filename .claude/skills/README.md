# Skills

Procedimientos paso a paso que los agentes de IA cargan cuando la tarea lo pide. Cada skill vive en
`.claude/skills/{nombre}/SKILL.md`, la carpeta que leen de forma nativa **GitHub Copilot** (VS Code,
CLI y agente cloud) y **Claude Code**: una sola copia para las dos herramientas. Se invocan con
`/nombre` en el chat o se cargan solas cuando la petición encaja con su `description`.

Todas asumen la Definition of Done de [`AGENTS.md`](../../AGENTS.md): la tarea no termina hasta que
`npm run check` pasa en verde. Cómo encajan con el resto de la configuración de IA:
[`docs/ai/workflow.md`](../../docs/ai/workflow.md).

| Skill          | Qué hace                                                                                                   |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| `new-project`  | Elige framework y versión compatible, prepara un único stack y crea el primer flujo real con tests y `npm run check` en verde |
| `design`       | Prototipa controles, variantes y flujos con feedback en el estudio local; al implementar, recrea las piezas en la app sin importar el prototipo |
| `new-page`     | Crea vistas según el stack activo: ubicación, estados, accesibilidad, tokens, rutas y tests |
| `api-endpoint` | Conecta APIs: tipos, cliente HTTP, entornos, tests y mock MSW registrado |
| `i18n`         | Textos visibles, claves en `es.json`, títulos y traducciones tipadas |
| `unit-testing` | Vitest, mocks, HTTP, rutas, cobertura por fichero y `node:test` para tooling |
| `e2e-testing`  | Tests e2e con Playwright: specs por flujo, Page Objects, fixtures, modo mock (overrides por test) e integrado (`@integrated`), depuración |
| `verify`       | Definition of Done: `npm run check` → corregir la primera fase que falla → repetir hasta verde, sin relajar gates |
| `track-todos`  | Registra cada `// TODO` en `docs/project/TODOS.md` y lo elimina al resolverse                             |
| `new-task`     | Define una tarea antes de implementarla: entrevista, criterios de aceptación propuestos por la IA (con errores y límites), Definition of Ready, fichero `docs/project/tasks/T-NNN-{slug}.md` y fila en `docs/project/BACKLOG.md` |
| `implement-task` | Implementa una tarea: modo plan (la IA propone el cómo y pregunta solo las decisiones reales), plan escrito en la tarea, un test por criterio con su trazabilidad y estados en el backlog |
| `worktree`     | Aísla una tarea en una rama y carpeta nuevas desde la rama activa; valida, integra en la rama de origen, publica y limpia el worktree |
| `create-skill` | Crea una skill nueva con el frontmatter correcto y la añade a este índice                                  |
