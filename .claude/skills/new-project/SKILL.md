---
name: new-project
description: >
  Use when turning the template into a real application. ALWAYS invoke when the user describes
  an app ("quiero una app que...", "este proyecto va a ser...", "monta una aplicación de...")
  or asks to arrancar el proyecto, iniciar el proyecto, renombrar el proyecto, personalizar el
  template, empezar de cero, usar la última versión estable or elegir framework. Covers stack
  selection, clean setup, optional design, MSW, tests and verification.
user-invocable: true
---

# Arrancar un producto

Lee [AGENTS.md](../../../AGENTS.md), la [arquitectura](../../../docs/architecture/overview.md)
y el [contrato del stack](../../../docs/stack/README.md). Si solo se pide un diseño o una
tarea, usa `design` o `new-task`; no conviertas la plantilla.

## 1. Elegir antes de generar

- Recoge nombre, finalidad, primer flujo, framework y restricciones. Pregunta en una sola
  ronda solo lo imprescindible que no se haya indicado. No inventes identidad o negocio.
  Sin requisitos de backend, marca, autenticación o librería visual, no los añadas.
- No elijas el framework por lo instalado. Respeta la versión solicitada. Para «última»
  comprueba la estable publicada (`npm view <paquete>@latest version engines peerDependencies`),
  documentación oficial y compatibilidad con Node, TypeScript, CLI, plugins y runner.
  No uses versiones preliminares ni des por actual la versión de esta plantilla. Si no puedes
  verificarla, indícalo. Registra las versiones resueltas en el lockfile.
- Para decidir entre alternativas, prioriza requisitos de renderizado, despliegue,
  accesibilidad y soporte del equipo. Usa herramientas oficiales y APIs estables;
  no instales un router, gestor de estado o cliente adicional sin un caso de uso.

## 2. Preparar un único stack

1. Revisa `git status`, los diseños existentes y el backlog. No pises trabajo del usuario.
   `npm run rename -- "Nombre visible" --dry` anticipa los cambios. Tras las aprobaciones
   necesarias ejecuta `npm run rename -- "Nombre visible"` (opcional `--slug nombre-tecnico`).
   La carpeta del repositorio la renombra el usuario.
2. Si el stack coincide, actualiza solo lo necesario mediante las migraciones oficiales.
   Si cambia, genera una referencia limpia con el CLI oficial en una carpeta temporal,
   nunca encima del repo. Integra solo el arranque, compilación y herramientas necesarios;
   no copies bienvenida, demos, estilos, iconos, `.git` ni dependencias instaladas.
3. Sustituye de una vez las piezas del adaptador anterior: montaje, rutas, componentes,
   cliente HTTP, i18n, pruebas, configuración de entornos, proxy y servidor. Conserva el
   contrato `startApp()`, el arranque de MSW antes de la UI, los estilos y Playwright.
   Elimina dependencias, configuración y recomendaciones del stack que ya no se utiliza.
   No vuelvas a crear una API ficticia para probarlo.
4. Mantén los nombres de scripts npm, el sello DoD y todos los
   [gates](../../../docs/architecture/quality.md). Adaptar configuración protegida requiere
   confirmación humana. Sustituye reglas específicas por equivalentes del framework,
   incluidos lint de vistas y a11y, tipos, cobertura por fichero, presupuestos del build,
   `lint:arch`, knip y extracción de textos, atributos y títulos en `lint:i18n` con tests.
   No des por válida una comprobación que ya no analiza las nuevas extensiones.
5. Documenta la implementación elegida en `docs/stack/{framework}.md` y actualiza
   [el índice](../../../docs/stack/README.md). Verifica arranque, título, teclado, tests,
   build y ausencia de MSW en producción antes de añadir negocio.

## 3. Construir solo lo pedido

Si partes de un prototipo, aplica el [traspaso obligatorio](../../../docs/architecture/design.md#pasar-a-la-aplicación):
recrea los componentes desde cero y replica los valores de los tokens en la app, sin depender del estudio.

- **Estudio opcional**: la plantilla empieza con tokens, sin pantallas. No importes ejemplos
  ni fixtures. Conserva los prototipos del usuario. Si pide empezar de cero, retira solo los
  diseños identificados como descartables, sus estilos, imports y claves locales. Mantén
  `studio` en el diccionario y comprueba el estado vacío. Sin prototipo, no hace falta abrirlo.
- **Sin API**: deja vacíos entornos y registro de MSW. Si hay endpoints, usa `api-endpoint`
  con sus contratos y mocks. No crees URLs pendientes para servicios no solicitados.
- **Primer flujo**: sustituye el inicio provisional, su ruta, claves, Page Object y pruebas.
  Mantén el título traducido, el salto al contenido y navegación desconocida. Usa `new-page`,
  `i18n`, `unit-testing` y `e2e-testing`. Si se pide planificación, `new-task` e `implement-task`.
- Define solo los tokens de marca, recursos y elementos transversales del producto.
  Usa `track-todos` para pendientes reales. Mantén backlog y skills reutilizables.

## 4. Entregar

- Actualiza README, mapa e instrucciones de AGENTS, documentación y responsables técnicos
  (CODEOWNERS con aprobación). Retira referencias a la plantilla, esta skill y sus entradas
  en los índices, el script `rename`, su test y su comando. No dejes enlaces rotos.
- Ejecuta `verify`: `npm run check` completo en verde. Informa de versiones comprobadas,
  decisiones, flujos, APIs, pruebas y pasos manuales (carpeta, URLs y protección de rama).
