# Accesibilidad

> Objetivo: **WCAG 2.2 nivel AA**. Lo que se puede comprobar automáticamente se
> comprueba en los gates; el resto es una checklist manual de revisión.

## 1. Qué se comprueba automáticamente

| Capa               | Herramienta                                  | Qué detecta                                                                                                                                         | Cuándo                                         |
| ------------------ | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Plantillas         | ESLint (accesibilidad de angular-eslint)     | `alt`, `<label>` asociado, eventos de teclado junto a los de clic, foco en lo interactivo, ARIA válido, sin `tabindex` positivo…                    | `npm run lint`, `pre-commit`, `pre-push` y CI  |
| Página renderizada | **axe** (`@axe-core/playwright`) en cada e2e | Reglas WCAG 2.0/2.1/2.2 A y AA sobre el DOM real: contraste, nombres accesibles de botones y enlaces, `lang`, jerarquía y uso de ARIA, formularios… | `npm run e2e` (dentro de `npm run check`) y CI |

### axe en los e2e (`e2e/fixtures/accessibility.fixture.ts`)

- Todo spec importa `test` y `expect` de `e2e/fixtures`, no de
  `@playwright/test` (lo exige ESLint).
- **Automático**: cuando un test pasa, axe analiza el **estado final** de la
  página y el test falla si hay alguna violación WCAG A/AA. El error lista la
  regla, su impacto y el selector de cada elemento afectado.
- **Estados intermedios** (un modal abierto, un error de validación pintado…):
  `await checkAccessibility()` en ese punto del test.

```typescript
import { expect, test } from '../../fixtures';

test('shows the validation errors', async ({ page, checkAccessibility }) => {
  await page.goto('/expedientes/nuevo');
  await page.locator('#expedients-form-btn-save').click();

  await expect(page.getByText('El nombre es obligatorio')).toBeVisible();
  await checkAccessibility(); // the error state, not only the final one
});
```

Una violación se arregla en el componente (etiqueta, texto alternativo, token de
color con contraste suficiente…), nunca excluyendo reglas ni elementos del
análisis.

**Por qué no en `pre-commit`/`pre-push`**: axe necesita navegador y la app
levantada (como los e2e) y haría lento cada push. Va donde van los e2e: el DoD
(`npm run check`) y la CI, que no se pueden saltar. **Por qué no en los tests
unitarios**: jsdom no calcula estilos ni layout (no ve contraste ni
visibilidad), aportaría poco sobre ESLint.

## 2. Mínimos en el código

- `type` en todo `<button>`, `alt` en toda imagen (vacío si es decorativa) y
  `<label>` asociado a cada control.
- Todo lo clicable es usable con teclado (elementos nativos: `<button>`, `<a>`)
  y tiene **foco visible**. El estilo de foco es decisión de cada proyecto
  ([`styles.md`](styles.md)), pero nunca se elimina sin sustituto.
- Landmarks semánticos (`<header>`, `<main>`, `<footer>`, `<nav>`) y un solo
  `<h1>` por pantalla, sin saltos de nivel.
- `lang` en `<html>` acorde al idioma de la app.
- Textos (incluidos `alt` y `aria-label`) vía i18n, como cualquier texto
  visible.
- Colores siempre desde tokens: el contraste se decide una vez en los tokens
  (4.5:1 texto normal, 3:1 texto grande y componentes de interfaz).

## 3. Checklist manual (lo que no detecta ninguna herramienta)

Las herramientas automáticas detectan una parte de los problemas. Antes de dar
por buena una pantalla nueva:

- [ ] Se puede completar el flujo **solo con teclado** (`Tab`, `Shift+Tab`,
      `Enter`, `Espacio`, `Esc` en modales) en un orden lógico.
- [ ] El foco es siempre visible y, al abrir/cerrar un modal, va y vuelve a un
      sitio razonable.
- [ ] Con **zoom al 200 %** no se pierde contenido ni aparece scroll horizontal.
- [ ] Los mensajes dinámicos (errores, avisos) se anuncian a lectores de
      pantalla (`role="alert"` o `aria-live`).
- [ ] La información no depende solo del color.
- [ ] Revisión rápida con un lector de pantalla (NVDA o VoiceOver) en los flujos
      principales.
