---
name: i18n
description: >
  Use when adding, updating or reviewing any user-visible text: labels, titles, placeholders,
  button texts, aria-labels, alt texts, table headers, modal texts, validation or notification
  messages. Also use when the user asks in Spanish about traducciones, i18n, internacionalización,
  textos traducibles, claves de traducción, añadir texto, cambiar un texto visible, etiquetas,
  títulos or mensajes. Covers the key convention {domain}.{component}.{grupo}.{clave}, the JSON in
  src/assets/i18n/es.json, common.* for shared actions, TranslatePipe in templates, the typed
  translateText() helper in TypeScript and how to assert texts in unit and e2e tests.
user-invocable: true
---

# Skill: Textos visibles (i18n)

## 1. Cuándo usar esta skill

Siempre que aparezca texto visible para el usuario, incluidos `placeholder`, `aria-label`, `alt`,
`title` y mensajes. **Cero texto hardcodeado** en plantillas o TypeScript. Reglas y razones:
[`docs/architecture/i18n.md`](../../../docs/architecture/i18n.md).

Stack (Angular): `@ngx-translate/core` con un cargador propio (`BundledTranslateLoader`), configurado
en `provideI18n()` (`core/i18n/`): mete `src/assets/i18n/es.json` en el bundle como un chunk con
hash (sin textos cacheados tras un despliegue) y bloquea el primer render hasta tener las
traducciones.

## 2. Claves (`src/assets/i18n/es.json`)

```json
{
  "common": { "accept": "Aceptar", "cancel": "Cancelar", "close": "Cerrar", "retry": "Reintentar" },
  "app": { "name": "App Template", "skipToContent": "Saltar al contenido principal" },
  "main": {
    "title": "Inicio",
    "welcomeMessage": "¡Hola! Bienvenido a {{appName}}",
    "exampleTitle": "Llamada de ejemplo a la API",
    "exampleLoading": "Cargando…",
    "exampleError": "No se han podido cargar los datos de ejemplo."
  },
  "expedients": {
    "list": {
      "title": "Expedientes",
      "columns": { "number": "Número", "holder": "Titular" },
      "noResults": "No hay expedientes",
      "error": "No se han podido cargar los expedientes."
    }
  }
}
```

- Formato `{domain}.{component}.{grupo}.{clave}`, solo los niveles necesarios; claves en inglés y
  camelCase, valores en español; interpolación `{{param}}`.
- `common.*` para acciones compartidas: **reutilizar antes de crear**.
- Componentes de `shared/` usan su nombre como raíz (`header.*`); el layout, `app.*`.
- `title` de cada pantalla: es también el **título del documento** (va en su ruta, §3).
- Al borrar un componente o dominio, borrar sus claves (`npm run lint:i18n` avisa de las que sobran).

## 3. En plantillas

```html
<h1>{{ 'main.welcomeMessage' | translate: { appName: 'app.name' | translate } }}</h1>

<input
  id="expedients-list-input-search"
  type="search"
  [placeholder]="'expedients.list.searchPlaceholder' | translate"
/>

<button id="expedients-list-btn-close" type="button" [attr.aria-label]="'common.close' | translate">
  &times;
</button>
```

- El componente importa `TranslatePipe` de `@ngx-translate/core` (solo si la plantilla lo usa).
- En atributos, siempre _binding_ (`[placeholder]="… | translate"`): ESLint prohíbe la
  interpolación en atributos, y `lint:i18n` rechaza texto fijo en la plantilla y en `placeholder`,
  `title`, `alt` o `aria-label` (`alt=""` sí: imagen decorativa).
- **Título de la pantalla**: en la ruta, `{ path: …, title: 'expedients.list.title', … }`
  (`TranslatedTitleStrategy` lo traduce y añade el nombre de la app).
- **Claves siempre literales y completas**: si dependen de un valor, mapa tipado de claves, nunca
  concatenación (`'status.' + x` haría que el gate no viera la clave):

  ```typescript
  const STATUS_KEYS: Record<ExpedientStatus, string> = {
    [ExpedientStatus.OPEN]: 'expedients.list.status.open',
    [ExpedientStatus.CLOSED]: 'expedients.list.status.closed',
  };
  ```

## 4. En TypeScript: `translateText()`

`TranslateService.instant()` devuelve `any` (prohibido por el lint estricto). Usa siempre el helper
tipado de `@shared/utils/i18n.utils`, que devuelve `string` (la clave si falta la traducción):

```typescript
// Injections
private readonly translate = inject(TranslateService);

// Data
public readonly columns = [
  { field: 'number', header: translateText(this.translate, 'expedients.list.columns.number') },
  { field: 'holder', header: translateText(this.translate, 'expedients.list.columns.holder') },
];
```

## 5. Tests

- **Unitarios**: `provideTranslateService()` sin cargador → el pipe y `translateText()` devuelven
  la **clave**: se aserta `'main.exampleLoading'`, no el texto.
- **E2E**: ven el texto real en español, leído del propio `es.json` tipado:
  `TEXTS.main.exampleTitle` (`e2e/support/i18n.ts`), nunca copiado.

## Checklist

- [ ] Ningún texto visible hardcodeado (incluye `placeholder`, `aria-label`, `alt`, mensajes)
- [ ] Claves literales con la convención, en camelCase, en `es.json`; `common.*` reutilizado
- [ ] `| translate` en plantillas (binding en atributos), `translateText()` en TS y `title` en las
      rutas
- [ ] Claves huérfanas eliminadas
- [ ] `npm run lint:i18n` y **`npm run check` en verde** (skill `verify`)
