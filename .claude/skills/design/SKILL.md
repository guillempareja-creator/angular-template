---
name: design
description: >
  Use when the user wants a visual design, prototype or mockup before implementing
  a feature. Also use for diseñar una pantalla, crear un diseño, prototipar,
  maquetar, modo diseño, estudio de diseño, tokens de marca, componentes
  moleculares or probar una variante. Covers the local design studio, theme
  tokens, isolated controls and their variants, composition, responsive HTML
  and SCSS, restrained motion and handoff to the chosen framework.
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
   tipográfica, paleta y un detalle reconocible. No uses una cuadrícula de
   tarjetas por defecto. Prioriza contraste,
   lectura y una acción inequívoca sobre decoración.
3. El estudio vacío es válido. Crea las carpetas solo al necesitarlas.
   Inventaría los controles y estados del flujo antes de maquetar. Construye en
   orden: tokens del producto → controles aislados con variantes → componentes
   compuestos → páginas. Ejemplo de composición:

   ```html
   <template data-use="orders/controls/inputs" data-variant="search"></template>
   <template data-use="orders/controls/buttons" data-variant="submit"></template>
   ```

4. Usa transiciones breves solo si explican una interacción o un cambio de
   estado. Respeta `motion-safe`; evita movimiento continuo o aparatoso salvo
   petición expresa.
5. Recorre el flujo en `npm run design`, también en **Presentar**. Comprueba
   teclado, foco, textos largos, desbordamientos y composición a 390, 768 y
   1440 px. Ajusta lo que no funcione al verlo.

## Traspaso obligatorio: referencia, nunca dependencia

Trata `design/` como un Figma externo: HTML y SCSS estáticos, sin lógica de
producto ni despliegue. `data-use` solo reutiliza piezas dentro del estudio.
Al implementar, **recrea desde cero** cada pieza nueva en el framework activo,
no pegues fragmentos ni importes archivos o tokens del estudio. Replica los
valores aprobados en el sistema de estilos de la app y exige fidelidad visual
en todos los estados. Sigue el [traspaso](../../../docs/architecture/design.md#pasar-a-la-aplicación).

## Learnings

- **Tokens del producto, no solo del template.** Exporta al estudio los mismos
  valores Sass que consumen las vistas. Al abrir «Colores» deben reconocerse
  sin filtrar el primario, el fondo y sus roles, con referencia copiable; separa
  la base y comprueba también superficies, textos, errores, sombras y foco.
- **Componentes moleculares.** Un formulario completo no sustituye a sus
  campos, botones y selectores. Da a cada familia una URL en `controls/` con
  todas las variantes que realmente use el producto, aunque alguna aparezca
  una sola vez; no añadas variantes de relleno.
- **Selectores.** Usa `select` nativo con etiqueta. El estudio aporta la
  flecha: usa `background-color`, no `background` ni una segunda flecha.
  Conserva el espacio final y prueba texto largo, teclado y alto contraste.
- **Dentro del estudio, misma pieza.** Compón las pantallas con `data-use` y
  `data-variant` sobre el `data-part` real del muestrario. Comprueba que
  aislada y compuesta conserve colores, tamaños, nombres accesibles, foco,
  estados de interacción y mensajes de error; no dependas de la cabecera
  para que un control tenga estilo.

## Checklist

- [ ] Solo prototipos locales, sin lógica de negocio ni cambios de producción.
- [ ] Tokens visibles y contrastados con el estilo calculado de la página.
- [ ] Cada familia y variante usada se puede revisar y probar por separado en
      el estudio. Entrega enlaces a colores, controles y flujo, no solo al inicio.
- [ ] Navegación, textos, componentes y estilos comprobados en el navegador.
- [ ] `npx stylelint "design/**/*.scss"` y **`npm run check` en verde** (`verify`).
- [ ] Entrega enlaces directos a tokens, controles y flujo, y qué falta para pasarlo a la app.
