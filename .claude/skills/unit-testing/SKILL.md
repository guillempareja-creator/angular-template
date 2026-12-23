---
name: unit-testing
description: >
  Use for unit tests of components, services, API clients, routes, guards, validators or utils.
  Also use for crear tests, añadir tests, testear un componente, testear un servicio, cobertura,
  specs or tests unitarios. Covers Vitest, mocks, UI states, per-file coverage and node:test.
user-invocable: true
---

# Tests unitarios

Lee [testing](../../../docs/architecture/testing.md) y el [stack activo](../../../docs/stack/README.md)
para el montaje, estabilización del DOM, router y cliente HTTP.

- `*.spec.ts` junto a cada unidad. Describe comportamiento observable en inglés, prepara,
  actúa y comprueba. Parametriza casos límite con `it.each`. Sin aserciones condicionales,
  `.only`, `.skip`, `.todo` ni debilitamiento de pruebas existentes.
- Componentes: monta con los proveedores mínimos, cambia entradas como lo haría el padre,
  interactúa con el DOM y comprueba eventos, foco y claves i18n. Espera al render real,
  nunca a un tiempo arbitrario.
- Lecturas: prueba promesa pendiente (pinta una vez sin esperar a que se estabilice),
  vacío, éxito y error con reintento. Por ejemplo:

  ```typescript
  const load = vi.fn().mockRejectedValueOnce(new Error('Unavailable')).mockResolvedValueOnce(items);
  ```

  Comprueba el aviso, pulsa reintentar, espera los datos y verifica que desapareció el error.
  Para guardados comprueba validación, envío único y recuperación.
- Servicios: sustituye dependencias con `vi.fn()` o `vi.spyOn()`. Para HTTP, comprueba la
  petición y la propagación de errores con `api-endpoint`. En rutas prueba redirección y título.
  Restaura mocks y temporizadores (`vi.useRealTimers()`) tras cada caso que los use.
- Tooling: `node:test` y `node:assert/strict` en `{script}.test.mjs` junto al script.
  Prueba transformaciones puras con muestras, sin tocar el repositorio del usuario.
- Bucle: `npm run test:file -- <ruta>` o `npm run test:scripts`. `npm run test:ci` exige
  90/85/90/90 por fichero (sentencias/ramas/funciones/líneas). Termina con `verify`.
