# Contrato del framework

El proyecto elige framework al arrancar. La implementación ejecutable de la
plantilla es [Angular](angular.md); sus paquetes, CLI y reglas de plantillas
siguen instalados hasta sustituirla. No es una elección para el producto. Al
crear la app, deja aquí un enlace a **una sola** implementación activa.

## Qué se mantiene

- `src/main.ts` espera al fake backend y después llama a `startApp()` de
  `src/app/app.config.ts`. El adaptador monta la UI y propaga errores. Nada de
  HTTP de negocio al importar módulos.
- Contratos TypeScript, URLs por entorno, handlers MSW y sus pruebas no dependen
  de componentes ni del cliente HTTP. No añadas clientes, APIs ni dominios hasta
  necesitarlos.
- El diccionario, los tokens Sass, los flujos de Playwright, las tareas y el
  estudio se comparten. El estudio no forma parte de la aplicación.
- Conserva los comandos, [controles de calidad](../architecture/quality.md),
  umbrales, presupuestos y comprobaciones de accesibilidad. No montes otro
  sistema de verificación al lado.

## Qué decide cada implementación

| Área             | Resultado verificable                                                                                    |
| ---------------- | -------------------------------------------------------------------------------------------------------- |
| UI y navegación  | Montaje, estado y composición idiomáticos; ruta inicial y desconocida, título traducido, foco y teclado. |
| Datos            | Cliente HTTP tipado, errores, cancelación o descarte de cargas obsoletas y reintento cuando proceda.     |
| Textos y estilos | Traducciones antes del primer render, estilos locales aislados y una entrada global de Sass.             |
| Herramientas     | Compilador, lint de vistas y a11y, detección de textos y claves, tests de componentes y cobertura.       |
| Entornos         | MSW en desarrollo; proxy real sin worker; Playwright intercepta en e2e; sin mocks en test ni producción. |

Para cambiar de tecnología usa
[new-project](../../.claude/skills/new-project/SKILL.md) durante el arranque. No
crees envoltorios para imitar las APIs de otro framework.
