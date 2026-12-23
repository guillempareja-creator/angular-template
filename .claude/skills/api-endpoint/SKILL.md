---
name: api-endpoint
description: >
  Use for a new backend operation or API: crear un endpoint, añadir una llamada al backend,
  crear un servicio de API, añadir una API, crear los tipos de un endpoint, crear el mock
  or crear el handler de MSW. Covers environment URLs, typed services, tests and shared MSW handlers.
user-invocable: true
---

# Conectar un endpoint

Lee [API](../../../docs/architecture/api.md) y el [stack activo](../../../docs/stack/README.md).
Comprueba contrato, método, rutas, parámetros, errores y cuerpos. No inventes un backend.

1. **Solo para una API nueva**: declara su nombre en `Environment['apis']` (para la primera
   sustituye el registro vacío por `apis: { billingApi: string }`). Añádela en los tres
   entornos: ruta local `/billing-api`, URL de test para el proxy y URL de producción.
   Para URLs pendientes usa `track-todos`. En `src/app/core/api/billing-api/billing-api.constants.ts`
   expón `export const BILLING_API_URL = environment.apis.billingApi;`.
2. **Tipos**: el primer segmento determina la familia. `PUT /orders/:id` vive en
   `core/api/billing-api/orders/`, no en una subcarpeta por id. Define `UpdateOrderRequest`
   y `UpdateOrderResponse` en `orders.types.ts` según el contrato. No mezcles tipos de UI.
3. **Servicio**: `updateOrder(id, body)` devuelve `Promise<UpdateOrderResponse>`.
   Usa el cliente del stack, URL de la constante + ruta, identificador codificado,
   parámetros y errores explícitos. Sin estado de pantalla ni imports del fake backend.
4. **Test**: intercepta en el límite HTTP con las herramientas del stack. Comprueba método,
   URL completa, parámetros, body, respuesta y rechazo; ninguna petición sin resolver.
5. **Mock**: en `src/fake-backend/handlers/billing-api/orders/` añade `mocks.ts` con datos
   tipados por respuesta, `handlers.ts` y reexporta ambos en `index.ts`. Por ejemplo:

   ```typescript
   http.put<{ id: string }, UpdateOrderRequest>(
     `${BILLING_API_URL}/orders/:id`,
     async ({ request }) => {
       const body = await request.json();
       return HttpResponse.json({ ...orderMock, ...body });
     },
   );
   ```

   Registra primero rutas específicas, luego parametrizadas, en el índice de la API y
   [registro común](../../../src/fake-backend/handlers/index.ts). No dupliques handlers entre
   navegador y Playwright. Errores puntuales: `network.use(...)` en el e2e.
6. Prueba el flujo con `e2e-testing` si cambia la UI y termina con `verify`.
