---
name: i18n
description: >
  Use for any user-visible text including labels, titles, placeholders, button texts, aria-labels,
  alt text, validation or notifications. Also use for traducciones, i18n, internacionalización,
  textos traducibles, claves de traducción, añadir texto, cambiar un texto visible, etiquetas,
  títulos or mensajes. Covers literal keys, shared actions and testing.
user-invocable: true
---

# Textos visibles

Consulta [i18n](../../../docs/architecture/i18n.md) y el [stack activo](../../../docs/stack/README.md)
para la sintaxis de plantillas y el helper tipado. Para prototipos usa solo el diccionario
del [estudio](../../../docs/architecture/design.md).

1. Busca antes en `common.*`. En `src/assets/i18n/es.json` añade solo las claves necesarias
   en inglés y camelCase, valores en español. Usa `{domain}.{component}.{grupo}.{clave}`,
   por ejemplo `orders.list.columns.number`. Para el layout, `app.*`. Mantén paridad de idiomas.
2. Traduce textos, `placeholder`, `title`, `alt`, nombres accesibles, mensajes y títulos
   de rutas. Una imagen decorativa lleva `alt=""`. Sin literales visibles en la vista ni en TS.
3. Usa claves literales completas, parámetros para datos y mapas tipados para estados,
   no concatenaciones. Un cambio de nombre elimina también la clave anterior.
4. En unitarios usa el proveedor de prueba y comprueba claves; en e2e, `TEXTS` de
   `e2e/support/i18n.ts` e `interpolate()` para `{{param}}`. Comprueba también el nombre accesible.
5. Ejecuta `npm run lint:i18n` y cierra con `verify`.
