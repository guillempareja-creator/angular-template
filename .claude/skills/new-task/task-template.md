# T-000 · Título corto en español

| Campo        | Valor                                                    |
| ------------ | -------------------------------------------------------- |
| Estado       | 📝 Borrador                                              |
| Tipo         | Funcionalidad · Bug · Técnica                            |
| Tamaño       | S · M · L                                                |
| Depende de   | — · `[T-NNN](T-NNN-slug.md)`                             |
| Ref. externa | — · enlace a la issue de Jira, Trello o GitHub si la hay |

## 1. Objetivo

Como {rol}, quiero {acción} para {beneficio}.

Contexto: qué problema resuelve, quién lo usa y de dónde sale la petición. En un **bug**: pasos
para reproducirlo, resultado actual y resultado esperado.

<!-- Solo con diseño: sustituye este comentario por una fila por pantalla y estado.
| Pantalla y estado | Enlace relativo al HTML | Ruta del estudio y variante | CA |
| ----------------- | ----------------------- | --------------------------- | -- |
Sin diseño, elimina el comentario sin dejar una sección vacía. -->

## 2. Criterios de aceptación

Comportamiento **observable** por el usuario (o por quien consume el código, en una tarea técnica),
verificable con un test. Sin detalles de implementación.

### CA-1 · Nombre del escenario

- **Dado** estado de partida
- **Cuando** acción del usuario o evento
- **Entonces** resultado observable

### CA-2 · Nombre del escenario

- **Dado** …
- **Cuando** …
- **Entonces** …

## 3. Fuera de alcance

- Lo que explícitamente no entra (y, si se sabe, en qué tarea irá).

## 4. Restricciones técnicas

Solo lo que impone el humano: librería a usar o a evitar, contrato de API ya acordado, patrón,
rendimiento… Si no hay ninguna: "Sin restricciones adicionales a la arquitectura del proyecto".

## 5. Preguntas abiertas

- [ ] Duda pendiente. Las de **negocio** impiden pasar a 🟢 Lista; las marcadas `(técnica)` se
      resuelven en el plan.

## 6. Plan

> Lo rellena la IA con la skill `implement-task` y lo aprueba el humano antes de escribir código.

**Encaje en la arquitectura:** qué se reutiliza, qué se crea, dónde y por qué según las guías
y los patrones del proyecto.

### Decisiones

| Decisión | Opciones | Elegida | Por qué |
| -------- | -------- | ------- | ------- |
| …        | …        | …       | …       |

### Pasos

1. …

## 7. Trazabilidad

<!-- Para CA visuales añade la comparación con la referencia de §1: estado, anchos y resultado. -->

| Criterio | Test                                                    |
| -------- | ------------------------------------------------------- |
| CA-1     | `e2e/specs/{domain}/{flow}.spec.ts` › "nombre del test" |
