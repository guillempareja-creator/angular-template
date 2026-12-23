---
name: design
description: >
  Use when the user wants a visual design, prototype or mockup before implementing
  a feature. Also use for diseñar una pantalla, crear un diseño, prototipar,
  maquetar, modo diseño, estudio de diseño or probar una variante. Covers the
  local design studio, responsive HTML and SCSS, reusable components, links
  between screens, restrained motion and handoff to Angular.
user-invocable: true
---

# Skill: Prototipar en el estudio

Para explorar un diseño, no para iniciar la app real. Lee la
[guía del estudio](../../../docs/architecture/design.md) y revisa los diseños
existentes antes de añadir otro.

1. Identifica audiencia, tarea principal y contenido realista. Decide qué
   pantallas y estados hay que conectar. Si es una alternativa, conserva el
   original y da a la variante su propia URL.
2. Elige una dirección visual propia del producto: composición, escala
   tipográfica, paleta y un detalle reconocible. No copies el aspecto del
   ejemplo ni uses una cuadrícula de tarjetas por defecto. Prioriza contraste,
   lectura y una acción inequívoca sobre decoración.
3. Construye primero las piezas repetidas y compón las páginas. Referencia
   funcional del [catálogo](../../../design/pages/catalog.html):

   ```html
   <template data-use="series"></template>
   <a id="shop-catalog-link-detail" href="#pages/detail">
     {{ 'shop.discover' | translate }}
   </a>
   ```

4. Usa transiciones breves solo si explican una interacción o un cambio de
   estado. Respeta `motion-safe`; evita movimiento continuo o aparatoso salvo
   petición expresa.
5. Recorre el flujo en `npm run design`, también en **Presentar**. Comprueba
   teclado, foco, textos largos, desbordamientos y composición a 390, 768 y
   1440 px. Ajusta lo que no funcione al verlo.

## Checklist

- [ ] Solo prototipos locales, sin lógica de negocio ni cambios de producción.
- [ ] Navegación, textos, componentes y estilos comprobados en el navegador.
- [ ] `npx stylelint "design/**/*.scss"` y **`npm run check` en verde** (`verify`).
- [ ] Entrega los enlaces directos y explica qué falta para pasar a Angular.
