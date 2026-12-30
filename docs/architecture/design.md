# Estudio de diseño

`npm run design` inicia un servidor local de Vite en
[localhost:4400](http://localhost:4400/). Si el puerto está ocupado, usa la URL
que imprime el comando. El editor es el del proyecto: cambia los ficheros a mano
o con `/design` y el navegador se actualiza al guardar. No es un editor de
arrastrar y soltar. Cada diseño queda versionado con el código.

El estudio es opcional y empieza solo con tokens. Las secciones de controles,
componentes y páginas aparecen al añadir sus primeros archivos HTML. No hace
falta crear carpetas vacías, registrar rutas ni elegir un framework.

## Revisar un diseño

- **Biblioteca**: filtra por nombre o ruta. `/` enfoca el buscador desde el
  estudio, no desde los campos ni el prototipo. `Esc` en el buscador lo limpia.
- **Tokens**: filtra dentro del grupo por nombre, función o valor. Pulsa una
  muestra para copiar su variable Sass. Las entradas de mapas copian
  `map.get(...)` (requiere `@use 'sass:map';`). Para los cortes de pantalla usa
  normalmente `@include breakpoint('tablet')`. El inventario se genera con
  `meta.module-variables` a partir de
  [las variables reales](../../src/styles/base/_variables.scss), sin mantener
  otra paleta. Las familias nuevas sin clasificación aparecen en «Otros».
- **Comparar contraste**: en Colores, activa la casilla y elige primero texto y
  luego fondo, incluso con filtros distintos. Muestra la relación WCAG y los
  niveles AA/AAA para texto normal y grande (18 pt o 14 pt en negrita). Solo
  compara colores sRGB opacos; no presupone el fondo de una transparencia.
  Desmarca la casilla para volver a copiar. En **Tipografía** puedes probar un
  texto propio en toda la escala.
- **Controles, componentes y páginas**: cada pieza tiene URL propia. En
  pantallas estrechas pulsa **Explorar**. El selector cambia el ancho real del
  `iframe` para probar las media queries, no la escala de una captura. Si el
  lienzo no cabe, se puede desplazar. La URL conserva el ancho elegido al
  recargar. **Personalizado** admite anchos enteros de 240 a 3840 px. **Copiar
  enlace** incluye el ancho. El pie muestra las dimensiones reales y avisa si el
  documento desborda horizontalmente. **Guías** superpone 12 columnas sin
  alterar el HTML. **Reiniciar** vuelve a montar la vista, incluidas las
  animaciones y los valores iniciales de los campos.
- **Presentar** abre otra pestaña sin el estudio, al ancho completo del
  navegador. El botón **Volver al estudio** se oculta solo: acerca el puntero al
  borde superior o toca la pantalla. También funciona **Esc** con el foco en el
  lienzo. Recuperas el ancho anterior en la vista actual, sin recargar el
  prototipo. Las URL locales requieren el servidor en marcha.
- **Inspeccionar**: activa el selector y pulsa en la pieza o usa Tab e Intro
  sobre un control. La selección no sigue enlaces. La ficha muestra el origen,
  variante si existe, caja dibujada, estilos calculados y referencias Sass que
  coinciden por valor con los colores. Son candidatos, no una deducción del
  token original. **Copiar ficha** permite adjuntar las medidas a la tarea;
  revisa cada estado y ancho. Esc cancela la selección.
- **Ver código** permite copiar por separado el HTML y el SCSS originales,
  incluidos los componentes anidados. El código no se reconstruye desde el DOM.

## Prototipos que se pueden retirar

Para una prueba independiente, guarda todo bajo `design/components/{dominio}/` y
`design/pages/{dominio}/`. No hace falta editar archivos comunes. Por ejemplo,
`design/components/orders/es.json` puede contener:

```json
{
  "texts": { "headline": "Mis pedidos" },
  "pages": { "list": "Listado" },
  "components": { "controls/buttons": "Botones" },
  "roles": { "color-brand-orders-action": "Confirmar pedido" }
}
```

El nombre de la carpeta da el prefijo: `{{ orders.headline }}` y
`#pages/orders/list`. Para publicar una marca local define los valores en
`components/orders/_theme.scss` y crea a su lado un `tokens.scss` con:

```scss
@use 'sass:meta';
@use '../../catalog';
@use 'theme';

@include catalog.export-values(meta.module-variables('theme'));
```

Usa nombres de token únicos entre dominios. El estudio no sobreescribe títulos,
roles ni tokens duplicados. Las páginas consumen el módulo local de tema, no el
catálogo. Al retirar las dos carpetas desaparecen también los textos y muestras.
Para una marca compartida sigue disponible el diccionario común.

## Preparar los tokens y los controles

1. Para explorar una marca sin modificar producción, define un módulo Sass local
   y expórtalo desde [tokens.scss](../../design/tokens.scss) igual que
   `variables`. Usa `$color-brand-*` para mostrar primero la marca y plegar las
   paletas base. Si no hay marca, se ven todas. Al filtrar se busca en todas las
   paletas. Describe funciones en `studio.roles` y familias en `studio.palettes`
   del diccionario, sin copiar los valores de Sass.
2. Agrupa las variantes en `design/components/{dominio}/controls/`. Marca cada
   pieza con un `data-part` único en su fichero, por ejemplo
   `data-part="search"`. Incluye la etiqueta y el mensaje asociado dentro de la
   pieza.
3. En el componente compuesto inserta
   `<template data-use="orders/controls/inputs" data-variant="search"></template>`.
   Solo se monta esa pieza, sin el marco del muestrario. Una variante
   inexistente o ambigua produce un error. Sin `data-variant` se monta el
   fragmento completo.
4. El lienzo añade una sola vez la hoja opcional `_preview.scss` del dominio de
   la vista raíz (`components/{dominio}/` o `pages/{dominio}/`). Úsala para el
   fondo y la disposición del muestrario o de las páginas, no para duplicar los
   estilos de cada control.

## Feedback en un flujo estático

Por defecto, diseña la espera, el resultado y la recuperación aunque el encargo
solo diga «crear un pedido». Respeta exclusiones expresas. Ejemplo de recorrido:

1. **Formulario.** En el muestrario, el campo de cantidad tiene variantes vacía,
   rellena, enfocada, deshabilitada y con error. En la página usa solo la que
   corresponde. En la variante inválida conserva el valor, marca
   `aria-invalid="true"` y enlaza la explicación mediante `aria-describedby`.
2. **Envío.** Compón el botón ocupado con el loader y «Creando pedido…». Mantén
   visible el formulario. Para una lectura inicial reutiliza el loader en el
   área de datos o muestra un esqueleto si se conoce su estructura.
3. **Éxito.** Muestra «Pedido 42 creado» y el siguiente paso, por ejemplo «Ver
   pedido». No dependas solo de un cambio de color ni ocultes información
   imprescindible en un aviso que desaparece.
4. **Fallo alternativo.** «No se pudo crear el pedido. Tus datos siguen aquí».
   Permite volver a editar o reintentar. No muestres éxito y error a la vez.

Representa las ramas con fragmentos y enlaces entre estados, sin temporizadores,
peticiones ni JavaScript de negocio. Da acceso directo a los estados
transitorios: no dejes al revisor atrapado en un loader ni hagas que un botón
deshabilitado actúe como enlace. Usa el diccionario local para los textos. Prevé
`role="status"` para progreso y éxito, `role="alert"` para errores urgentes y
una alternativa sin movimiento. Los anuncios dinámicos, el foco y la prevención
real del doble envío se implementan y prueban en la app según
[accesibilidad](accessibility.md).

## Añadir una pantalla

1. Crea un fragmento `design/pages/orders/list.html` y, si lo necesitas,
   `design/pages/orders/list.scss`. Aparecerá automáticamente en
   `#pages/orders/list`. Usa nombres en inglés y kebab-case. Para un componente
   usa `design/components/`. No hay registro de rutas ni que escribir JS.
2. En el [diccionario del estudio](../../design/es.json) añade el título en
   `pages` con clave `"orders/list"` (sin título se muestra la ruta) y los
   textos en su dominio. El estudio entiende expresiones literales como
   `{{ orders.headline }}` y conserva la sintaxis
   `{{ 'orders.headline' | translate }}`. No ejecuta código del prototipo. Para
   modelar estados como vacío, error o confirmación, usa páginas separadas
   enlazadas con `href="#pages/..."`. Para saltar a una sección de la misma
   página usa un ancla normal como `href="#experiencia"`; el estudio la resuelve
   dentro del lienzo.
3. Reutiliza fragmentos mediante `<template data-use="search"></template>`. La
   ruta es relativa a `design/components/`, sin extensión. Se admite anidación.
   Cada hoja se añade una sola vez; los ciclos y las referencias ausentes
   muestran un error. Evita repetir IDs al reutilizar.
4. Usa `@use 'imports' as *;` y los [tokens y mixins compartidos](styles.md). El
   lienzo carga [app.scss](../../src/styles/app.scss), no el CSS de las
   herramientas. Dentro del lienzo no hay encapsulación de componentes: limita
   los selectores a la raíz de cada pieza. Para experimentar sin modificar la
   app, declara variantes en el SCSS local. Los cambios en `src/styles/` **sí**
   afectan a producción.

Comprueba los estilos con `npx stylelint "design/**/*.scss"`. Los tests de
composición (`node --test scripts/design.test.mjs`) y los de navegador
(`npm run e2e -- e2e/specs/design`) forman parte de `npm run check`. Playwright
prueba el estado vacío y un recorrido con fragmentos aislados en
`e2e/fixtures/design/`. No dependen de los prototipos del proyecto.

## Pasar a la aplicación

El estudio está fuera de `src/`. Solo el estudio importa estilos de la app; la
app no importa nada de `design/`. `npm run build` compila solo la aplicación,
sin rutas, textos ni servidor de prototipos.

**Trata el prototipo como un Figma externo.** Solo HTML y SCSS estáticos, sin
lógica de negocio. «Ver código» sirve para inspeccionar, no para pegar código en
producción. No publiques el estudio ni enlaces sus recursos, ni siquiera en
compilación. La app debe funcionar sin esa carpeta.

Cuando se apruebe el diseño, usa `new-page`:

1. Inventaría los valores aprobados de color, espacio, tipografía, radios,
   sombras y puntos de corte. Mapea cada rol a un token equivalente de la app o
   replica su valor exacto en
   [las variables de producción](../../src/styles/base/_variables.scss)
   siguiendo [estilos](styles.md). No importes el módulo del estudio ni
   sustituyas valores por aproximaciones. No cambies un token ajeno para ajustar
   una vista.
2. **Crea desde cero** cada pieza nueva con el stack activo: primero controles,
   luego [compuestos](overview.md#controles-y-componentes-compuestos) y páginas.
   Reutiliza solo componentes reales de la app que ya cumplan el diseño.
   Reescribe la plantilla, los estilos aislados, las entradas y los eventos.
3. Traslada las claves de negocio a
   [es.json de la app](../../src/assets/i18n/es.json) y usa la sintaxis de
   traducción del stack elegido. No copies el diccionario del visor. Revisa los
   landmarks: la app ya tiene un `main`.
4. Implementa rutas con título, datos y estados reales. Prueba con unitarios y
   e2e. Compara capturas y estilos calculados de cada variante y pantalla a 390,
   768 y 1440 px, incluidos foco, error y deshabilitado. Corrige diferencias en
   la app, no en la referencia. Verifica el build sin recursos del estudio.
