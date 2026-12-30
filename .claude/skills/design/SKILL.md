---
name: design
description: >
  Use when the user wants a visual design, prototype or mockup before implementing
  a feature. Also use for diseñar una pantalla, crear un diseño, prototipar,
  maquetar, modo diseño, estudio de diseño, tokens de marca, componentes
  moleculares or probar una variante. Covers the local design studio, theme
  tokens, isolated controls and their variants, loaders, user feedback,
  responsive HTML and SCSS, restrained motion and handoff to the chosen framework.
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
   Inventaría los controles y el **feedback por defecto** antes de maquetar. Construye en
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

## Feedback por defecto, aunque no se pida

En cada acción identifica qué cambia **mientras se procesa, al terminar y si falla**.
Diseña estos estados sin esperar a que los detalle el usuario. Si descarta alguno,
omítelo o retíralo también del recorrido. No inventes operaciones ni reglas de negocio.

- **Controles aislados.** Para campos y selectores muestra vacío, con valor,
  foco, deshabilitado y error con el valor conservado y una indicación para
  corregirlo. Añade solo lectura si procede. Para botones: reposo, hover, foco,
  pulsado, deshabilitado y, si envían datos, ocupado sin segundo envío.
  Comprueba los estados interactivos con teclado y puntero.
- **Espera.** Crea un componente de carga reutilizable (loader) para el flujo.
  Úsalo entre pasos con espera, dentro del botón al enviar o en la región que
  se actualiza. Di qué se está haciendo. No tapes toda la pantalla por una
  acción local ni añadas esperas artificiales a la navegación instantánea.
- **Resultado.** Tras crear, guardar o eliminar, muestra una confirmación
  concreta en contexto o una notificación, no ambas. Si falla, explica qué
  ocurrió y cómo corregirlo o reintentar sin perder el trabajo. Un error de
  campo va junto al control, nunca solo en una notificación fugaz.
- **Casos límite.** Distingue primera visita sin datos de búsqueda sin resultados:
  ofrece la primera acción o limpiar filtros, respectivamente. Para acciones
  irreversibles muestra consecuencias, confirmación y salida segura.

Cada variante pertinente debe poder revisarse **en el muestrario**, aunque no
aparezca en la página principal. Enlaza en el flujo solo situaciones coherentes,
sin apilar estados incompatibles. Sigue el [ejemplo de recorrido](../../../docs/architecture/design.md#feedback-en-un-flujo-estático).

## Traspaso obligatorio: referencia, nunca dependencia

Trata `design/` como un Figma externo: HTML y SCSS estáticos, sin lógica de
producto ni despliegue. `data-use` solo reutiliza piezas dentro del estudio.
Al implementar, **recrea desde cero** cada pieza nueva en el framework activo,
no pegues fragmentos ni importes archivos o tokens del estudio. Replica los
valores aprobados en el sistema de estilos de la app y exige fidelidad visual
en todos los estados. Sigue el [traspaso](../../../docs/architecture/design.md#pasar-a-la-aplicación).

## Learnings

- **Del encargo a la entrega.** Si el usuario solo describe una página, propón
  contenido de ejemplo y una dirección visual; pregunta solo por decisiones
  que cambien el objetivo. Para una prueba usa el [dominio extraíble](../../../docs/architecture/design.md#prototipos-que-se-pueden-retirar)
  en vez de editar el catálogo común. Entrega el enlace al estudio y a Presentar
  (Esc para volver).
- **Revisión del traspaso.** Prueba textos reales en Tipografía, compara los
  colores de texto y fondo y revisa el aviso de desbordamiento en cada ancho.
  Con Inspeccionar comprueba la misma variante aislada y compuesta. Contrasta
  los tokens sugeridos por valor con el rol real antes de adjuntar la ficha.
- **Tokens del producto, no solo del template.** Define la marca en el estudio
  y exporta al catálogo los valores Sass que usan los prototipos, sin editar
  producción para experimentar. Al abrir «Colores» deben reconocerse
  sin filtrar el primario, el fondo y sus roles, con referencia copiable; separa
  la base y comprueba también superficies, textos, errores, sombras y foco.
- **Componentes moleculares.** Un formulario completo no sustituye a sus
  campos, botones y selectores. Da a cada familia una URL en `controls/` con
  las variantes por defecto aplicables y las específicas del producto, aunque
  solo se vean en el muestrario.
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
- [ ] Cada familia y sus variantes se pueden revisar por separado. Cada acción
      con espera muestra progreso, resultado y recuperación ante fallos.
- [ ] Navegación, textos, componentes y estilos comprobados en el navegador.
- [ ] `npx stylelint "design/**/*.scss"` y **`npm run check` en verde** (`verify`).
- [ ] Entrega enlaces directos a tokens, controles, feedback y estados del flujo.
      Distingue lo aprobado de lo propuesto y señala qué falta para pasarlo a la app.
