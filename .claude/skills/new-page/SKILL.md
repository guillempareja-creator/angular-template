---
name: new-page
description: >
  Use when creating a new screen (page) or component in this Angular project, or a new business
  domain under pages/. Also use when the user asks in Spanish to crear una pantalla, crear una
  página, añadir una vista, crear un componente, nuevo dominio, nueva ruta, listado, detalle or
  formulario. Covers where the files go (vertical slices, lowest level possible), the strict
  component anatomy (readonly inject, resource() with loading/error/data states, input/output,
  OnPush, section order), templates with ids, i18n and a11y, component SCSS with shared tokens,
  lazy routes with AppPath and a translated title, the unit spec and the e2e spec of the new flow.
user-invocable: true
---

# Skill: Crear una pantalla o un componente

## 1. Cuándo usar esta skill

Al crear una pantalla, un componente o un dominio nuevo. Reglas y razones:
[`docs/architecture/overview.md`](../../../docs/architecture/overview.md) (dónde va cada cosa) y
[`docs/stack/angular.md`](../../../docs/stack/angular.md) (anatomía del componente y datos con
`resource()`).

## 2. Dónde va

| Qué                                              | Dónde                                             |
| ------------------------------------------------ | ------------------------------------------------- |
| Pantalla de un dominio                           | `pages/{domain}/{screen}/` (o `pages/{domain}/` si el dominio tiene una sola) |
| Componente que solo usa una pantalla             | `pages/{domain}/{screen}/components/{name}/`      |
| Componente compartido por pantallas del dominio  | `pages/{domain}/components/{name}/`               |
| Componente que usan 2+ dominios                  | `shared/components/{name}/`                       |

Cada componente en su carpeta: `{name}.component.ts`, `.html`, `.scss` y `.spec.ts`. Sin prefijos
redundantes (`components/form/`, no `expedient-form/`). Un dominio nunca importa otro.
`npx ng generate component <ruta>` ya los crea con SCSS y `OnPush`.

## 3. Ejemplo: listado de expedientes (`pages/expedients/list/`)

Supone un servicio de API ya creado con la skill `api-endpoint`.

### `list.component.ts`

```typescript
import { ChangeDetectionStrategy, Component, inject, resource } from '@angular/core';

import { TranslatePipe } from '@ngx-translate/core';

import { ExpedientsService } from '@core/api/main-api/expedients/expedients.service';

@Component({
  selector: 'app-expedients-list',
  imports: [TranslatePipe],
  templateUrl: './list.component.html',
  styleUrl: './list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class ListComponent {
  // Injections
  private readonly expedientsService = inject(ExpedientsService);

  // Data
  public readonly expedients = resource({
    loader: () => this.expedientsService.getExpedients(),
    defaultValue: [],
  });

  // Methods
  public handleRefresh(): void {
    this.expedients.reload();
  }
}
```

- Secciones en orden estricto (`Injections` → `ViewChilds` → `Models` → `Inputs` → `Outputs` →
  `Data` → `Computeds` → `Effects` → `Methods`); solo las que se usan.
- `private` por defecto, `public` si lo usa la plantilla; todo lo que no se reasigna, `readonly`
  (inyecciones incluidas); páginas con `export default`; hooks nunca `async`.
- **Leer datos = `resource()`** sobre el método del servicio (ya devuelve `Promise`); `reload()` para
  refrescar o reintentar. Con filtros o un `:id`, `params: () => ({ … })` y `loader: ({ params }) =>`
  recargan solas al cambiar. Escribir (guardar, borrar) = handler `async` con `try/catch` y
  `reload()` al terminar.
- Componentes que no son página: `export class`, datos por `input()` y eventos por `output()`; no
  llaman a la API si el padre puede hacerlo.

### `list.component.html`

```html
<h1>{{ 'expedients.list.title' | translate }}</h1>

<div class="buttons-group">
  <button id="expedients-list-btn-refresh" type="button" (click)="handleRefresh()">
    {{ 'expedients.list.buttons.refresh' | translate }}
  </button>
</div>

<p role="status">
  @if (expedients.isLoading()) {
    {{ 'expedients.list.loading' | translate }}
  }
</p>

@if (expedients.error()) {
  <p role="alert">{{ 'expedients.list.error' | translate }}</p>
} @else if (!expedients.isLoading()) {
  <table id="expedients-list-table-results">
    <thead>
      <tr>
        <th scope="col">{{ 'expedients.list.columns.number' | translate }}</th>
        <th scope="col">{{ 'expedients.list.columns.holder' | translate }}</th>
      </tr>
    </thead>
    <tbody>
      @for (expedient of expedients.value(); track expedient.id) {
        <tr>
          <td>{{ expedient.number }}</td>
          <td>{{ expedient.holder }}</td>
        </tr>
      } @empty {
        <tr>
          <td colspan="2">{{ 'expedients.list.noResults' | translate }}</td>
        </tr>
      }
    </tbody>
  </table>
}
```

- **Los tres estados siempre**: cargando (región `role="status"` **siempre presente**, solo cambia
  su texto: si aparece ya con el texto, no siempre se anuncia), error (`role="alert"`, con forma de
  reintentar) y datos (con su estado vacío). `value()` lanza si el recurso está en error: se lee
  solo después de descartar la carga y el error (o dentro de `@if (x.hasValue())`).
- `id="{domain}-{component}-{type}-{element}"` en todo lo interactuable; `type` en los botones.
- Todo texto con `| translate` (claves literales en `es.json`, skill `i18n`); `@if`/`@for` con
  `track` y `@empty`.
- Derivados con `computed`, no en la plantilla.
- Clases globales de `src/styles/ui/` (`buttons-group`, `grid-template`…) se usan, no se redefinen.

### `list.component.scss`

```scss
@use 'imports' as *;

:host {
  display: flex;
  flex-direction: column;
  gap: $spacing-md;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: $spacing-3xs $spacing-xs;
  text-align: left;
  border-bottom: $border-width-sm solid $color-border;
}

th {
  font-weight: $font-weight-semibold;
  background-color: $color-primary-50;
}
```

Siempre tokens y mixins (`$spacing-*`, `$color-*`, `$font-*`, `rem()`,
`@include breakpoint(...)`): Stylelint rechaza colores, `px` y espaciados a pelo.

### `list.component.spec.ts`

```typescript
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { provideTranslateService } from '@ngx-translate/core';

import { ExpedientsService } from '@core/api/main-api/expedients/expedients.service';

import ListComponent from './list.component';

describe('ListComponent', () => {
  const expedientsService = { getExpedients: vi.fn() };

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideTranslateService(),
        { provide: ExpedientsService, useValue: expedientsService },
      ],
    });
  });

  async function render(): Promise<ComponentFixture<ListComponent>> {
    const fixture = TestBed.createComponent(ListComponent);
    await fixture.whenStable();
    return fixture;
  }

  function hostOf(fixture: ComponentFixture<ListComponent>): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  it('renders one row per expedient', async () => {
    expedientsService.getExpedients.mockResolvedValue([
      { id: 1, number: 'EXP-1', holder: 'Ana' },
      { id: 2, number: 'EXP-2', holder: 'Luis' },
    ]);

    const host = hostOf(await render());

    expect(
      host.querySelectorAll('#expedients-list-table-results tbody tr'),
    ).toHaveLength(2);
  });

  it('shows the empty state when there are no expedients', async () => {
    expedientsService.getExpedients.mockResolvedValue([]);

    const host = hostOf(await render());

    expect(host.textContent).toContain('expedients.list.noResults');
  });

  it('shows the loading text until the API answers', () => {
    expedientsService.getExpedients.mockReturnValue(new Promise(() => undefined));
    const fixture = TestBed.createComponent(ListComponent);

    // A pending resource keeps the app unstable: render once instead of whenStable()
    fixture.detectChanges();

    expect(hostOf(fixture).textContent).toContain('expedients.list.loading');
  });

  it('shows the error when the API fails', async () => {
    expedientsService.getExpedients.mockRejectedValue(new Error('Server error'));

    const host = hostOf(await render());

    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      'expedients.list.error',
    );
  });

  it('reloads the list on refresh', async () => {
    expedientsService.getExpedients.mockResolvedValue([]);
    const fixture = await render();

    hostOf(fixture).querySelector<HTMLButtonElement>('#expedients-list-btn-refresh')?.click();
    await fixture.whenStable();

    expect(expedientsService.getExpedients).toHaveBeenCalledTimes(2);
  });
});
```

Más patrones (inputs, outputs, rutas, timers): skill `unit-testing`.

## 4. Ruta

1. Path en `AppPath` (`shared/enums/app-path.enum.ts`): `EXPEDIENTS = 'expedientes'`.
2. Cada ruta con su **`title`**: una clave i18n que se convierte en el título del documento
   (`Expedientes · {app}`, WCAG 2.4.2).
3. Dominio con varias pantallas → `pages/expedients/expedients.routes.ts`:

   ```typescript
   import type { Routes } from '@angular/router';

   const routes: Routes = [
     {
       path: '',
       title: 'expedients.list.title',
       loadComponent: () => import('./list/list.component'),
     },
     {
       path: ':id',
       title: 'expedients.detail.title',
       loadComponent: () => import('./detail/detail.component'),
     },
   ];

   export default routes;
   ```

   y en `app.routes.ts`:
   `{ path: AppPath.EXPEDIENTS, loadChildren: () => import('./pages/expedients/expedients.routes') }`.
   Dominio de una sola pantalla → `loadComponent` directo (con su `title`) en `app.routes.ts`.
   El `:id` llega a la pantalla como `input()` (`withComponentInputBinding()`):
   `public readonly id = input.required<string>();`.
4. Actualizar `app.routes.spec.ts` con la navegación nueva.

## 5. E2E del flujo

Todo flujo de usuario nuevo o modificado tiene su `e2e/specs/{domain}/{flujo}.spec.ts` y cada
pantalla nueva, su Page Object en `e2e/pages/{domain}/{screen}.page.ts` (skill `e2e-testing`), con
los textos de `TEXTS` (`e2e/support/i18n.ts`); axe comprueba la accesibilidad de la pantalla en
cada e2e.

## Checklist

- [ ] Carpeta en el nivel más bajo posible; sin imports entre dominios
- [ ] Anatomía: orden de secciones, visibilidad, `readonly`, `inject()`, `OnPush`
- [ ] Datos con `resource()` y los tres estados en la plantilla (cargando, error, datos/vacío)
- [ ] Plantilla con ids, `| translate`, `@if`/`@for`, accesibilidad (`type`, `alt`, `<label>`,
      `role="status"`/`role="alert"`, [`accessibility.md`](../../../docs/architecture/accessibility.md))
- [ ] SCSS con `@use 'imports' as *;` + `:host` y tokens
- [ ] Ruta lazy con `AppPath` y `title` + test de rutas
- [ ] Test unitario de cada estado (cobertura por fichero) y e2e del flujo
- [ ] Claves en `es.json` (skill `i18n`)
- [ ] **`npm run check` en verde** (skill `verify`)
