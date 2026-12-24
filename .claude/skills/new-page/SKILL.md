---
name: new-page
description: >
  Use for a new page, component or business domain: crear una pantalla, crear una página,
  añadir una vista, crear un componente, nuevo dominio, nueva ruta, listado, detalle or
  formulario. Covers placement, active framework, UI states, accessibility, styles and tests.
user-invocable: true
---

# Crear una pantalla o un componente

Lee [arquitectura](../../../docs/architecture/overview.md), [stack activo](../../../docs/stack/README.md)
y [accesibilidad](../../../docs/architecture/accessibility.md). Para prototipar sin lógica usa `design`.

Si hay diseño aprobado, sigue el [traspaso obligatorio](../../../docs/architecture/design.md#pasar-a-la-aplicación).
Recrea desde cero las piezas nuevas en la app, nunca desde imports o fragmentos de `design/`.
Replica sus valores en tokens propios y compara cada estado con la referencia.

1. Identifica el flujo y busca piezas existentes. Una pantalla vive en `src/app/pages/{domain}/{screen}/`
   (omite `{screen}` si es única). Un control de esa pantalla, en su `components/`; si lo usan
   varias pantallas del mismo dominio, sube al dominio. Solo con dos dominios reales pasa a
   `shared/components/`. En cada nivel separa [controles y compuestos](../../../docs/architecture/overview.md#controles-y-componentes-compuestos)
   en `controls/` y `composites/`. Nunca importes otro dominio ni crees carpetas vacías.
2. Sigue la anatomía del stack activo para vista, entradas, eventos, estado y test. Usa estado
   local por defecto, deriva valores sin duplicarlos y extrae la lógica de negocio del render.
   No añadas un store para una sola vista.
3. Para datos usa `api-endpoint`. Muestra carga (`role="status"` persistente), error
   (`role="alert"` y reintento), vacío y datos. Descarta respuestas obsoletas al cambiar filtros.
   En formularios valida antes de enviar, enfoca el primer campo inválido, asocia mensajes,
   evita envíos duplicados y conserva valores si falla. Reutiliza alta/edición cuando proceda.
4. Usa `i18n`, etiquetas y controles nativos. Por ejemplo, el buscador de `orders/list`
   lleva `id="orders-list-input-search"` y su etiqueta enlazada. Estilos locales y
   [tokens compartidos](../../../docs/architecture/styles.md), nunca inline.
5. Para pantallas registra ruta con título traducido y carga diferida según el router.
   Verifica URL directa, acceso por teclado y navegación. Un control aislado no necesita ruta.
6. `unit-testing` por estado, interacción y error; `e2e-testing` para el flujo con axe.
   Termina con `verify`.
