---
name: implement-task
description: >
  Use when the user asks to implement, start or continue a task of docs/project/tasks/ (by its ID,
  e.g. T-004, or "the next one" in the backlog). Also use when the user asks in Spanish to
  implementar la tarea, hacer la tarea, empezar la tarea, coger la siguiente tarea, continuar la
  tarea, planificar la implementación or modo plan de una tarea. Covers checking the Definition of
  Ready, plan mode (the AI proposes the how, asks only the real technical decisions with a
  recommendation and records them in the task), implementation through the other skills, one test
  per acceptance criterion with its traceability table, never changing criteria silently, statuses
  in the task and in docs/project/BACKLOG.md and the commit with the Refs footer.
user-invocable: true
---

# Skill: Implementar una tarea

## 1. Cuándo usar esta skill

Cuando una tarea creada con `new-task` se va a construir. La tarea fija el **qué**; aquí la IA
propone el **cómo**, el humano decide lo que importa y cada criterio de aceptación acaba demostrado
por un test. Una tarea por conversación ([`docs/ai/workflow.md`](../../../docs/ai/workflow.md) §7).

## 2. Pasos

### Paso 1 — Elegir y comprobar la tarea

- Por ID (`T-004`) o, si piden "la siguiente", la primera de "Por hacer" en
  [`docs/project/BACKLOG.md`](../../../docs/project/BACKLOG.md) en 🟢 Lista cuyas dependencias
  estén ✅ Hechas.
- Si está en 📝 Borrador o con preguntas de negocio abiertas: resuélvelas con el usuario (Definition
  of Ready de `new-task`) antes de planificar. Si una dependencia no está hecha, avisa y para.

### Paso 2 — Comprobar la arquitectura antes de planificar

**No crees archivos ni componentes hasta entender cómo se hace en este proyecto.**
Lee la tarea completa, [`AGENTS.md`](../../../AGENTS.md), la
[arquitectura](../../../docs/architecture/overview.md) y las guías aplicables de
«Antes de…». Para UI, lee el [contrato y la implementación activa](../../../docs/stack/README.md),
estilos y accesibilidad. Contrasta las reglas con un ejemplo real y sus tests, si existe.
Si la tarea exige saltarse una regla, detente y aclara el conflicto antes de avanzar.

Para cada componente busca primero un equivalente en la app. Si hace falta uno nuevo,
identifica sus consumidores y aplica [controles y compuestos](../../../docs/architecture/overview.md#controles-y-componentes-compuestos):
empieza en la pantalla, sube al dominio si lo usan varias pantallas y a `shared/` solo
con dos dominios reales. No importes otro dominio ni copies la estructura del prototipo.

Comprueba la correspondencia entre pantallas, estados y CA de §1 y §2.
Si la tarea enlaza diseños, abre cada referencia en el estudio y sigue el
[traspaso obligatorio](../../../docs/architecture/design.md#pasar-a-la-aplicación).
Si falta un enlace para una pantalla con diseño, está roto o hay discrepancias, acuerda la
actualización de la tarea antes de implementar. Sin diseño, continúa normalmente.

### Paso 3 — Plan (modo plan)

1. Lista las **decisiones técnicas reales**: las que ni la sección "Restricciones técnicas" de la
   tarea ni `AGENTS.md`/`docs/` resuelven ya. Típicas: añadir una dependencia o hacerlo con código
   propio, contrato de un endpoint aún no definido (se mockea) o dónde vive un estado compartido
   cuando hay varias opciones válidas.
2. Pregunta **en una sola ronda** (con la herramienta de preguntas si existe): por cada decisión,
   opciones, **tu recomendación como opción por defecto** y su porqué en una línea. Lo que ya fija
   la arquitectura o el stack activo (estado, ubicación, i18n…) no se pregunta.
3. En **6. Plan**, indica qué reutilizas y qué creas, su ubicación y el patrón del proyecto
   que lo justifica. Añade decisiones y pasos. En **7. Trazabilidad**, indica el test previsto
   para cada criterio.
4. Presenta el plan y **espera la aprobación** antes de escribir código, salvo que el usuario haya
   pedido explícitamente seguir sin parar.

### Paso 4 — Implementar

1. Estado **🔨 En curso** en la tarea y fila movida a "En curso" en `BACKLOG.md`.
2. **E2E primero** para los criterios que son flujos de usuario (skill `e2e-testing`): definen
   "terminado".
3. Usa `new-page` para cada pantalla o componente, incluso si forma parte de una tarea
   mayor. Aplica `api-endpoint`, `i18n`, `unit-testing` y `track-todos` según corresponda.
4. Si un criterio resulta inviable, ambiguo o contradice otro: **para y pregunta**. Si el usuario
   lo cambia, edítalo en la tarea con una nota `> Cambiado durante la implementación: …`; nunca se
   adapta un criterio en silencio para que encaje con el código.

### Paso 5 — Cerrar

Para cada CA visual registra en §7 el test de los resultados observables y la
comparación con los estados enlazados. El test de la app no debe depender del estudio.

1. **7. Trazabilidad** con los tests reales: cada criterio tiene al menos un test (e2e si es un
   flujo de usuario, unitario si es una regla de lógica). Un criterio sin test = tarea sin
   terminar.
2. Contrasta el resultado con el plan: ubicación, dependencias entre capas, reutilización
   y convenciones del stack. Después usa `verify`: **`npm run check` en verde**.
3. Estado **✅ Hecha** en la tarea y fila movida a "Hechas" en `BACKLOG.md`.
4. Si hay commit: conventional commit con la tarea en el pie (el _scope_ solo admite minúsculas):

   ```text
   feat: add email login

   Refs: T-004
   ```

## 3. Reglas clave

- El plan se queda en la tarea: quien la lea después sabe qué se decidió y por qué.
- Una dependencia nueva edita `package.json`, protegido por un hook: además de decidirla en el
  plan, el humano confirma la edición.
- Si aparece trabajo fuera del alcance de la tarea, no se hace: se propone una tarea nueva con
  `new-task` (o un `// TODO` con `track-todos` si es un pendiente del código).
- Si la tarea se bloquea (backend, decisión de negocio), estado **🚫 Bloqueada** con el motivo en
  "Preguntas abiertas".

## Checklist

- [ ] Tarea en 🟢 Lista y dependencias hechas
- [ ] Arquitectura leída y contrastada con las piezas, sus consumidores y sus dependencias
- [ ] Plan con decisiones (recomendación incluida) escrito en la tarea y aprobado
- [ ] Criterios sin cambios silenciosos; cambios anotados en la tarea
- [ ] Cada criterio con su test en la tabla de trazabilidad
- [ ] Estados actualizados en la tarea y en `BACKLOG.md`
- [ ] **`npm run check` en verde** (skill `verify`)
