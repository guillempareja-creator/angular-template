# Estudio de diseño

`npm run design` inicia un servidor local de Vite en
[localhost:4400](http://localhost:4400/). Si el puerto está ocupado, usa la URL
que imprime el comando. El editor es el del proyecto: cambia los ficheros a mano
o con `/design` y el navegador se actualiza al guardar. No es un editor de
arrastrar y soltar. Cada diseño queda versionado con el código.

## Revisar un diseño

- **Tokens**: filtra dentro del grupo por nombre o valor. Pulsa una muestra para
  copiar su variable Sass. Las entradas de mapas copian `map.get(...)` (requiere
  `@use 'sass:map';`). Para los cortes de pantalla usa normalmente
  `@include breakpoint('tablet')`. El inventario se genera con
  `meta.module-variables` a partir de
  [las variables reales](../../src/styles/base/_variables.scss), sin mantener
  otra paleta. Las familias nuevas sin clasificación aparecen en «Otros».
- **Componentes y páginas**: cada pieza tiene URL propia. En pantallas estrechas
  pulsa **Explorar**. El selector cambia el ancho real del `iframe` para probar
  las media queries, no la escala de una captura. Si el lienzo no cabe, se puede
  desplazar. La URL conserva el ancho elegido al recargar.
- **Presentar** abre otra pestaña sin el estudio, al ancho completo del
  navegador. Prueba el [catálogo](http://localhost:4400/?preview#pages/catalog)
  y su enlace a la ficha. Las URL locales requieren el servidor en marcha.
- **Ver código** permite copiar por separado el HTML y el SCSS originales,
  incluidos los componentes anidados. El código no se reconstruye desde el DOM.

## Añadir una pantalla

1. Crea un fragmento `design/pages/orders/list.html` y, si lo necesitas,
   `design/pages/orders/list.scss`. Aparecerá automáticamente en
   `#pages/orders/list`. Usa nombres en inglés y kebab-case. Para un componente
   usa `design/components/`. No hay registro de rutas ni que escribir JS.
2. En el [diccionario del estudio](../../design/es.json) añade el título en
   `pages` con clave `"orders/list"` (sin título se muestra la ruta) y los
   textos en su dominio. El estudio entiende expresiones literales como
   `{{ 'shop.headline' | translate }}`, no ejecuta Angular ni scripts del
   prototipo. Para modelar estados como vacío, error o confirmación, usa páginas
   separadas enlazadas con `href="#pages/..."`.
3. Reutiliza fragmentos mediante `<template data-use="series"></template>`. La
   ruta es relativa a [components/](../../design/components/), sin extensión. Se
   admite anidación. Cada hoja se añade una sola vez; los ciclos y las
   referencias ausentes muestran un error. Evita repetir IDs al reutilizar.
4. Usa `@use 'imports' as *;` y los [tokens y mixins compartidos](styles.md). El
   lienzo carga [app.scss](../../src/styles/app.scss), no el CSS de las
   herramientas. Dentro del lienzo no hay encapsulación Angular: limita los
   selectores a la raíz de cada pieza. Para experimentar sin modificar la app,
   declara variantes en el SCSS local, como en el
   [muestrario](../../design/components/series.scss). Los cambios en
   `src/styles/` **sí** afectan a producción.

Comprueba los estilos con `npx stylelint "design/**/*.scss"`. Los tests de
composición (`node --test scripts/design.test.mjs`) y los de navegador
(`npm run e2e -- studio.spec.ts`) forman parte de `npm run check`. La prueba del
recorrido usa la tienda de ejemplo; si se sustituye, adapta ese recorrido al
nuevo prototipo conservando las comprobaciones de navegación y composición.

## Pasar a la aplicación

El estudio está fuera de `src/`. Solo el estudio importa estilos de la app; la
app no importa nada de `design/`. `npm run build` sigue compilando la entrada de
Angular y sus assets, sin rutas, textos ni servidor de prototipos.

Cuando se apruebe el diseño, usa `new-page` y copia solo las piezas necesarias:

1. Traslada las claves de negocio a
   [es.json de la app](../../src/assets/i18n/es.json) y conserva el marcado y
   las expresiones `translate`. No copies el diccionario del visor. Revisa los
   landmarks: la app ya tiene un `main`.
2. Sustituye los `template[data-use]` por componentes con inputs y los enlaces
   del estudio por `routerLink` y rutas con título. Lleva cada SCSS a su
   componente y usa `:host` cuando corresponda.
3. Conecta los datos y estados reales y prueba el flujo con unitarios y e2e.
   Compara ambos renderizados al mismo ancho antes de cerrar la tarea.
