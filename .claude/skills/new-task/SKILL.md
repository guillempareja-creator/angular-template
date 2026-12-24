---
name: new-task
description: >
  Use when the user wants to define, refine or plan a piece of work (feature, bug or technical task)
  before implementing it, or to add, reorder or review items of the project backlog. Also use when
  the user asks in Spanish to crear una tarea, nueva tarea, definir una tarea, refinar una tarea,
  escribir una historia de usuario, criterios de aceptación, añadir al backlog, priorizar el
  backlog, planificar el trabajo or dividir una tarea. Covers the interview, the AI proposing
  acceptance criteria (Dado/Cuando/Entonces) including edge cases, out of scope, technical
  constraints, the Definition of Ready, splitting large tasks, the file
  docs/project/tasks/T-NNN-slug.md from the template and its row in docs/project/BACKLOG.md. It
  does not implement: implementation is the implement-task skill.
user-invocable: true
---

# Skill: Crear una tarea (refinamiento y backlog)

## 1. Cuándo usar esta skill

Antes de implementar algo no trivial. "Haz un login" deja a la IA decidir **qué** construir; una
tarea fija el **qué** (criterios de aceptación verificables) y deja el **cómo** para el plan de
`implement-task`, donde la IA propone y el humano decide. Esta skill **no escribe código**.

- Cada tarea es **un fichero**: `docs/project/tasks/T-NNN-{slug}.md`, a partir de
  [`task-template.md`](task-template.md). Objetivo, criterios, alcance, restricciones, plan y
  trazabilidad viajan juntos: la IA carga un solo fichero y nada se desincroniza.
- El orden de trabajo vive en [`docs/project/BACKLOG.md`](../../../docs/project/BACKLOG.md).
- Si el equipo usa Jira, Trello o issues de GitHub, el fichero es la especificación que lee la IA y
  el campo `Ref. externa` enlaza la ficha externa (no se duplica el seguimiento).

## 2. Pasos

### Paso 1 — Contexto y arquitectura obligatoria

**Antes de redactar o refinar**, lee [`AGENTS.md`](../../../AGENTS.md), la
[arquitectura](../../../docs/architecture/overview.md) y las guías de «Antes de…»
que correspondan. Para UI, lee también el [contrato del stack](../../../docs/stack/README.md)
y la implementación activa que enlaza. Busca una pieza similar y sus tests en el proyecto.
No presupongas un framework ni una arquitectura por el aspecto del prototipo.

Lee `BACKLOG.md` (siguiente ID = el mayor existente + 1, con 3 dígitos; tareas parecidas o de las
que dependa) y explora **lo justo** del código para proponer criterios realistas (pantallas,
endpoints y textos que ya existen). No diseñes la solución.

Contrasta lo pedido con las capas, los límites de dominio y los componentes disponibles.
Si una restricción choca con la arquitectura, explica el conflicto y acláralo en la entrevista.
Las reglas del repositorio **siempre aplican**, aunque §4 no añada restricciones.
No las conviertas en CA ni decidas aquí rutas de archivos: eso pertenece al plan.

Al crear o refinar una tarea, revisa **cada pantalla nueva o modificada**. Si existe
`design/pages/`, busca por flujo, contenido y títulos de `design/es.json`, no solo por nombre:

- Si hay diseño, vincúlalo en §1 **por pantalla y estado**. Usa el enlace relativo al HTML
  y la ruta del estudio, no un puerto local. Ejemplo desde la tarea:
  `[Pedidos · guardando](../../../design/pages/orders/saving.html)` · `#pages/orders/saving` · `CA-2`.
  Si un estado solo se muestra en el muestrario, enlaza también la familia e identifica su `data-part`.
- Si hay varias alternativas, confirma la elegida en la entrevista. Distingue los estados
  propuestos de los aprobados: una variante de ejemplo no impone una regla de negocio.
- **Sin diseño para esa pantalla**, omite su referencia y CA visual sin preguntar, crear
  prototipos ni bloquear la tarea. Mantén sus criterios funcionales.

### Paso 2 — Entrevista

Pregunta **en una sola ronda** (con la herramienta de preguntas si existe) solo lo que falte en la
petición:

| Tema                   | Qué saber                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| Tipo                   | Funcionalidad, bug o técnica                                                                |
| Objetivo               | Quién lo usa, qué quiere conseguir y por qué. En un bug: pasos, resultado actual y esperado |
| Comportamiento         | El camino feliz y las reglas de negocio que ya conozca                                      |
| Fuera de alcance       | Lo que no entra (o se deja para otra tarea)                                                 |
| Restricciones técnicas | Dependencias, contratos de API o patrones impuestos, o "que proponga la IA"                 |
| Planificación          | Prioridad (posición en el backlog), dependencias y referencia externa                       |

### Paso 3 — La IA propone los criterios

Redacta los criterios de aceptación con lo recogido **y añade los casos que el usuario no ha
mencionado** y la funcionalidad necesita: error de la API, lista vacía, estado de carga,
validaciones, valores límite, permisos, cancelar o volver. Preséntalos numerados (`CA-1`, `CA-2`…)
y pide confirmación: el usuario acepta, edita o descarta cada uno. Las dudas que no se resuelvan
van a "Preguntas abiertas".

Por cada pantalla vinculada incluye un CA de fidelidad a los estados enlazados con
resultados observables del diseño, no solo «seguir el diseño». Ejemplo: dado el listado
con datos, cuando se abre a 390 px, entonces los filtros aparecen sobre los resultados
en una columna, como en la referencia. Para una operación con espera, concreta qué se ve
al enviarla, cómo se confirma y cómo recuperarse si falla. Al dividir, conserva cada
enlace y CA en su tarea.

### Paso 4 — Tamaño y división

| Tamaño | Referencia                                                                 |
| ------ | -------------------------------------------------------------------------- |
| S      | Un cambio acotado: un componente, un endpoint, una regla                   |
| M      | Un flujo de usuario completo (pantalla + endpoints + tests)                |
| L      | Varios flujos o más de ~6 criterios: **propón dividirla** antes de guardar |

Al dividir, cada tarea debe poder entregarse y probarse sola; el orden se expresa con
`Depende de`.

### Paso 5 — Guardar

1. Copia la plantilla en `docs/project/tasks/T-NNN-{slug}.md` (slug en inglés y kebab-case, p. ej.
   `T-004-email-login.md`) y rellena las secciones 1 a 5. Las secciones 6 y 7 se quedan con la
   plantilla: las rellena `implement-task`.
2. Estado: **🟢 Lista** si cumple la Definition of Ready (§3); si no, **📝 Borrador**.
3. Añade la fila en `BACKLOG.md`, en "Por hacer", en la posición de su prioridad (enlaces
   relativos desde `docs/project/`):

   ```markdown
   | 🟢 | [T-004](tasks/T-004-email-login.md) | Login con email y contraseña | Funcionalidad | M | [T-002](tasks/T-002-session.md) |
   ```
4. `npm run format` y `npm run check:static` (skill `verify`; solo cambia documentación).
5. Ofrece al usuario implementarla con `implement-task` (mejor en una conversación nueva).

## 3. Reglas clave

- **Definition of Ready** (para 🟢 Lista): objetivo claro; cada criterio en Dado/Cuando/Entonces,
  observable y verificable con un test; casos de error y límite contemplados; fuera de alcance
  explícito; sin preguntas de negocio abiertas; tamaño S o M; dependencias enlazadas.
  Cada pantalla con diseño existente tiene referencia resuelta y CA visual confirmado.
- Los criterios describen **qué ve y hace** el usuario, no cómo se implementa ("se muestra el
  mensaje «Credenciales incorrectas»", no "el servicio devuelve 401 y el signal `error` cambia").
  Lo técnico solo entra si el humano lo impone, en "Restricciones técnicas".
- No se repite lo que ya garantizan los gates y [`AGENTS.md`](../../../AGENTS.md) (accesibilidad,
  i18n, cobertura, ids): no son criterios de una tarea.
- No se inventan contratos de backend: si no se conocen, pregunta abierta `(técnica)` y se mockean
  en el plan.
- Refinar una tarea existente = editar su fichero; si cambian criterios de una tarea 🔨 En curso,
  avisa de que el plan y los tests deberán revisarse.
- Reordenar el backlog = mover filas dentro de "Por hacer"; la primera es la siguiente.

## Checklist

- [ ] Arquitectura y guías aplicables leídas; alcance contrastado con el código real
- [ ] Entrevista en una ronda; criterios propuestos por la IA (con errores y límites) y confirmados
- [ ] Tarea L dividida o justificada; dependencias enlazadas
- [ ] Si hay diseños, cada referencia abre el estado correcto y apunta a su CA
- [ ] `docs/project/tasks/T-NNN-{slug}.md` con las secciones 1 a 5 y el estado correcto (DoR)
- [ ] Fila en `docs/project/BACKLOG.md` en su posición
- [ ] **`npm run check:static` en verde** (skill `verify`)
