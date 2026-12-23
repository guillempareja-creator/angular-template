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
| `new-project`  | Convierte el template en el proyecto real: entrevista (incluido el framework), renombrado, sustitución del ejemplo, dominios con sus tests, documentación y `npm run check` en verde |
| `design`       | Prototipa páginas y componentes navegables en el estudio local con los tokens de la aplicación, sin implementar negocio |
| `new-page`     | Crea una pantalla o componente: ubicación, anatomía, datos con `resource()` (cargando, error, datos), plantilla con ids/i18n/a11y, SCSS con tokens, ruta lazy con título, test unitario de cada estado y e2e |
| `api-endpoint` | Conecta un endpoint o una API nueva: tipos `{Method}Request/Response`, método con la URL de la API, test con `HttpTestingController` y mock MSW registrado |
| `i18n`         | Textos visibles: claves en `es.json`, `\| translate` en plantillas y `translateText()` en TS              |
| `unit-testing` | Tests unitarios con Vitest y TestBed (zoneless), mocks, HTTP, rutas, guards, timers y cobertura por fichero |
| `e2e-testing`  | Tests e2e con Playwright: specs por flujo, Page Objects, fixtures, modo mock (overrides por test) e integrado (`@integrated`), depuración |
| `verify`       | Definition of Done: `npm run check` → corregir la primera fase que falla → repetir hasta verde, sin relajar gates |
| `track-todos`  | Registra cada `// TODO` en `docs/project/TODOS.md` y lo elimina al resolverse                             |
| `new-task`     | Define una tarea antes de implementarla: entrevista, criterios de aceptación propuestos por la IA (con errores y límites), Definition of Ready, fichero `docs/project/tasks/T-NNN-{slug}.md` y fila en `docs/project/BACKLOG.md` |
| `implement-task` | Implementa una tarea: modo plan (la IA propone el cómo y pregunta solo las decisiones reales), plan escrito en la tarea, un test por criterio con su trazabilidad y estados en el backlog |
| `worktree`     | Aísla una tarea en una rama y carpeta nuevas desde la rama activa; valida, integra en la rama de origen, publica y limpia el worktree |
| `create-skill` | Crea una skill nueva con el frontmatter correcto y la añade a este índice                                  |
