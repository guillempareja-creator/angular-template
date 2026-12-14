# Estilos

> Principio agnóstico de framework: **siempre hay una capa de estilos
> compartidos** y, encima, los estilos propios de cada componente. Cómo se
> encapsulan los estilos de componente depende del framework (Angular: ver
> [`../stack/angular.md`](../stack/angular.md#9-estilos)); la estructura de
> `src/styles/` es la misma en cualquier proyecto con Sass.

No hay librería de estilos externa: el sistema es propio y vive en
`src/styles/`. La tipografía, el espaciado, los colores y las utilidades se
definen una sola vez y se consumen desde todos los componentes, y Stylelint
impide escribir valores a pelo fuera del fichero de tokens (§5).

## 1. Dos niveles

1. **Estilos de componente** — el sitio por defecto. Cada componente lleva su
   propia hoja con **sus** estilos, aislados del resto. Si un estilo solo afecta
   a un componente, se queda ahí.
2. **Estilos compartidos** — `src/styles/`. Solo lo verdaderamente transversal:
   tokens de diseño, funciones, mixins, estilos base de los elementos HTML y
   clases globales reutilizables.

> **Regla mental:** cuando algo visual se repite mucho, lo normal es **crear un
> componente**. Pero hay cosas que se repiten y **no son un componente** (el
> tamaño de los títulos, un color de marca, el contenedor centrado de la página,
> una rejilla de columnas…): eso vive en `src/styles/`, para no replicar los
> mismos valores ni las mismas clases en cada pantalla.

Un estilo nace en su componente y sube a `src/styles/` **solo** cuando aparece
un segundo consumidor real (así nació el mixin `page-container`, que comparten
el `main`, la cabecera y el pie).

## 2. La carpeta `src/styles/`

```
styles/
├── app.scss            ← Entrada global (registrada en el build): solo @use 'base' + @use 'ui'
├── _imports.scss       ← Fachada para componentes: @forward de variables + utils (no genera CSS)
├── base/               ← Cimientos
│   ├── _variables.scss ← TODOS los tokens de diseño (única fuente de verdad y único sitio con valores a pelo)
│   ├── _reset.scss     ← Reset moderno: estructura, sin diseño
│   └── _globals.scss   ← Custom properties de los colores semánticos y valores por defecto del documento
├── ui/                 ← Clases globales reutilizables que NO son un componente
│   ├── _accessibility.scss ← .visually-hidden
│   ├── _grid.scss      ← .grid-template + .col-1…col-12 (+ .new-row, .break-laptop)
│   ├── _layouts.scss   ← .field-group, .buttons-group
│   └── _texts.scss     ← .clamped-text
└── utils/              ← Herramientas para escribir estilos (no generan CSS)
    ├── _functions.scss ← rem($px)
    └── _mixins.scss    ← breakpoint, page-container, visually-hidden, motion-safe, flex-center, text-ellipsis, line-clamp, flex-wrap, fade-in, spin
```

Hay **dos puntos de entrada** y no se confunden:

- `app.scss` se aplica **globalmente** a toda la app: genera CSS real (reset,
  globales y clases `ui/`).
- `_imports.scss` es lo que importa **cada hoja de componente**
  (`@use 'imports' as *;`): solo expone variables, funciones y mixins; no genera
  CSS, así que no duplica nada.

### `base/_variables.scss` — tokens de diseño

Variables Sass organizadas por escala; **la única fuente de verdad del diseño**
y el único fichero donde se permiten colores en hexadecimal y valores en `px`:

- **Colores**: paletas `$color-primary-*`, `$color-secondary-*`,
  `$color-error-*`, `$color-warning-*`, `$color-success-*`, `$color-neutral-*`,
  `$color-basic-black/white`, y **colores semánticos** (mapa `$semantic-colors`,
  que apunta a la paleta): `$color-text`, `$color-text-muted`,
  `$color-background` y `$color-border` (con contraste ≥ 3:1 para bordes de
  controles). Los semánticos se publican como _custom properties_ (`$color-text`
  compila a `var(--color-text)`), así que un tema los puede cambiar en tiempo de
  ejecución (§6); como son valores de ejecución, las funciones de color de Sass
  (`color.adjust`…) no los leen: para eso, la paleta. La paleta del template es
  un placeholder: cada proyecto pone la suya.
- **Tipografía**: `$font-family-base` (fuentes del sistema con respaldo
  genérico), `$font-family-mono`, escala `$font-size-xs` (12px) …
  `$font-size-2xl` (32px) con `$font-size-md` (16px) para el texto, pesos
  `$font-weight-regular/semibold/bold` e interlineados **sin unidad**
  `$line-height-base` (1.5) y `$line-height-tight` (1.25, títulos).
- **Espaciados**: escala `$spacing-5xs` (2px) … `$spacing-9xl` (104px), en
  `rem()`.
- **Bordes**: `$border-width-sm/md` y `$border-radius-xs` …
  `$border-radius-xxl`.
- **Breakpoints**: mapa `$breakpoints` (phone/tablet/laptop/desktop/wide-screen)
  que consume `@include breakpoint($device)`.
- **Otros**: `$page-max-width`, `$bar-min-height` (cabecera y pie),
  `$transition-speed`, `$z-index-*` (cabecera, enlace de salto) y `$shadow-*`.

> Por qué el interlineado no lleva unidad: un `line-height` en `rem` se hereda
> como valor fijo (24px también para un título de 32px, que se pisa al partirse
> en dos líneas); sin unidad, cada elemento lo calcula con su propio tamaño.

### `base/_reset.scss` — reset moderno

Sustituye a `normalize.css` (de 2018, pensado para Internet Explorer y el Edge
antiguo, navegadores que Angular ya no soporta). Es corto, propio y pasa por
Stylelint como el resto. Solo estructura, sin diseño:

- `box-sizing: border-box` para todo y `text-size-adjust` estable en iOS.
- Márgenes a cero en `body`, títulos, párrafos, `figure`, `blockquote`, `dl` y
  `dd`: **el espacio entre bloques lo pone cada layout** (con `gap`), no los
  elementos.
- Títulos con `text-wrap: balance` y textos con `text-wrap: pretty`; palabras y
  URLs largas parten (`overflow-wrap`) en vez de desbordar.
- Imágenes, vídeo, `canvas` y `svg` `display: block` y `max-width: 100%`, e
  imágenes y vídeo con `height: auto` (no se deforman al estrecharse, también
  con `NgOptimizedImage`).
- Controles de formulario con la tipografía de la página (`font: inherit`).
- Lo que sigue siendo útil de normalize: tamaño de `small`, `sub`/`sup` sin
  alterar el interlineado y texto monoespaciado sin encogerse.

### `base/_globals.scss` — valores por defecto del documento

`:root` con los colores semánticos como _custom properties_ (`--color-text`,
`--color-background`…, generadas desde `$semantic-colors`) y
`color-scheme: light`; `body` con la tipografía (`$font-family-base`,
`$font-size-md`, `$line-height-base`) y los colores semánticos (`$color-text`
sobre `$color-background`), y títulos con `$line-height-tight`. Además,
`scroll-padding` en `html` con la altura de la cabecera fija: al tabular o
saltar a un ancla, el elemento no queda tapado por ella (WCAG 2.4.11). Si la
cabecera cambia de altura, se ajusta aquí.

**Deliberadamente no hay** estilos de diseño de elementos: tamaños y colores de
títulos, aspecto de inputs, selects, textareas y botones, estilo de foco
(`:focus-visible`), listas sin viñetas, clases de error de formulario… Eso lo
decide cada proyecto con su diseño: cuando se defina, sus reglas de elemento van
aquí y sus clases reutilizables en `ui/`. Recordatorio de accesibilidad: si se
cambia el foco por defecto del navegador, el nuevo debe seguir siendo claramente
visible.

### `ui/` — clases globales reutilizables

Estilos que se repiten mucho pero no justifican un componente:

- **`_grid.scss`**: rejilla de 12 columnas. `.grid-template` como contenedor;
  sus hijos ocupan la fila entera salvo que declaren su ancho con
  `.col-1`…`.col-12` (`.new-row` fuerza a empezar fila). Se colapsa a una
  columna desde tablet hacia abajo, o desde laptop con `.break-laptop`. Las
  columnas usan `minmax(0, 1fr)` para que un contenido ancho no las desborde.
- **`_layouts.scss`**: `.field-group` (label + control) y `.buttons-group`
  (barra de botones).
- **`_texts.scss`**: `.clamped-text` (recorte a N líneas).
- **`_accessibility.scss`**: `.visually-hidden` (texto solo para lectores de
  pantalla).

Estas clases **se usan, pero jamás se redefinen** en la hoja de un componente:
el componente solo añade sus espaciados y detalles propios.

### `utils/` — herramientas

- `rem($px)`: convierte píxeles a `rem` (`rem(24)` → `1.5rem`; acepta `24` o
  `24px`). Devuelve un **número**, así que admite aritmética: `rem(4) * 2`,
  `-$spacing-xs`, `$page-max-width + $spacing-xl * 2`.
- `breakpoint($device)`: media query hasta el ancho de un dispositivo de
  `$breakpoints` (enfoque _desktop-first_). Un dispositivo que no existe **rompe
  el build** con la lista de los disponibles.
- `page-container`: columna centrada con el ancho máximo de la página y márgenes
  laterales.
- `visually-hidden`, `motion-safe` (solo si el usuario no pidió reducir el
  movimiento), `flex-center`, `text-ellipsis`, `line-clamp($lines)`,
  `flex-wrap($gap)`.
- Animaciones: `fade-in` (desactivada con `prefers-reduced-motion`) y `spin`
  (más lenta con `prefers-reduced-motion`: el indicador de carga debe seguir
  viéndose).

## 3. Cómo se escribe la hoja de un componente

```scss
@use 'imports' as *; // primera línea: tokens, funciones y mixins

:host {
  display: flex;
  flex-direction: column;
  gap: $spacing-lg;

  @include breakpoint('tablet') {
    gap: $spacing-md;
  }
}

.summary {
  padding: $spacing-xs $spacing-md;
  font-size: $font-size-sm;
  color: $color-text-muted;
  border: $border-width-sm solid $color-border;
  border-radius: $border-radius-md;

  @include motion-safe {
    transition: box-shadow $transition-speed;
  }
}
```

- **Tokens y mixins siempre**: nunca colores, espaciados ni tamaños a pelo, ni
  estilos inline en la plantilla (lo comprueban Stylelint y ESLint).
- El aislamiento del componente lo da el framework (en Angular, la encapsulación
  por defecto y `:host`); nunca se desactiva para "filtrar" estilos a otros
  componentes: si algo debe ser global, va a `src/styles/`.

## 4. Dónde poner un estilo nuevo

| ¿Qué es?                                                       | Dónde                       |
| -------------------------------------------------------------- | --------------------------- |
| Solo lo usa un componente                                      | Su hoja, dentro de `:host`  |
| Un valor de diseño (color, espacio, tamaño, breakpoint…)       | `base/_variables.scss`      |
| El estilo por defecto de un elemento HTML (decisión de diseño) | `base/_globals.scss`        |
| Un patrón visual reutilizable que no es un componente          | `ui/` (un fichero por tema) |
| Una función o mixin para escribir estilos                      | `utils/`                    |

## 5. Reglas automáticas

**Stylelint** (`npm run lint:styles`, `stylelint.config.js`):

- **Tokens obligatorios** fuera de `base/_variables.scss`: prohibidos los
  colores en hexadecimal, por nombre o con funciones (`rgb()`, `hsl()`,
  `oklch()`…) y la unidad `px` (se usa `rem()` o un token). Además, estas
  propiedades solo aceptan variables (o un puñado de palabras clave neutras):
  - márgenes, `padding` y `gap`: variables (también negativas o `* n`), `0` o
    `auto`;
  - `z-index`: variables, `auto`, `0`, `1` o `-1` (apilamiento local);
  - `font-family`, `font-weight`, `line-height`, `box-shadow` y `border-radius`:
    variables, `inherit` y valores relativos (`bolder`, `0`, `50%`…);
  - `font-size`: variables o valores relativos (`80%`, `1em`, `smaller`).
- Anidamiento ≤ 3, ≤ 4 selectores compuestos, sin `!important` y sin selectores
  de id.
- Los comentarios `stylelint-disable` se ignoran. `npm run format` aplica los
  arreglos automáticos.

**Presupuesto** del build de producción: cada hoja de componente ≤ 3 kB (aviso)
/ 6 kB (error). Si un componente crece más, se divide.

## 6. Nota sobre el template

Las clases de `ui/` y los mixins son una base genérica y deliberadamente
sencilla. Si un proyecto adopta un design system o una librería de estilos, lo
que deje de usarse se elimina sin miedo; la estructura de dos niveles
(compartido + componente) se mantiene.

**Temas en tiempo de ejecución** (modo oscuro, un tema por cliente): los colores
semánticos ya son _custom properties_, y los componentes los consumen siempre
con su variable Sass (`$color-text`, que compila a `var(--color-text)`): una
sola forma de consumir cada token. Para añadir un tema:

1. Un mapa con los valores del tema en `base/_variables.scss` (p. ej.
   `$semantic-colors-dark`, con las mismas claves que `$semantic-colors`).
2. En `base/_globals.scss`, sus _custom properties_ dentro de
   `@media (prefers-color-scheme: dark)` (o de un selector como
   `[data-theme='dark']`), con `color-scheme: dark`.
3. Si un componente usa un color de la paleta que debe cambiar con el tema (p.
   ej. el fondo de la cabecera), se crea su color semántico (`'surface'`,
   `'brand'`…) y el componente pasa a usarlo.

El resto de tokens (espaciados, tipografía, breakpoints…) son variables Sass,
que se resuelven al compilar: no cambian con el tema.
