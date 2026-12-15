# Bitácora de prompts y decisiones · Feria Andina

Responsable: Sergio Nicolás Sánchez. Herramientas reales: Antigravity y Codex. Los prompts se resumen a partir de las actividades documentadas; no se inventan conversaciones ni se afirma que una plantilla fue ejecutada exactamente cuando no existe registro. La modalidad de entrega individual fue autorizada por el mentor según Sergio.

## M3 · Catálogo y documentación

- Quién: Sergio, con Antigravity.
- Prompt resumido: implementar GET /productos, tests y documentación siguiendo AGENTS.md y la biblioteca de prompts. Después, ajustes de API y frontend.
- Propuesta: endpoint por capas, SQL parametrizado y pruebas con mocks de pg, catálogo con Redux Toolkit.
- Decisión: 🟢 aceptado. 🟡 ajustada la documentación para explicar instalación, entero en pesos y paginación. Se aceptaron cambios de tsconfig tras probarlos.
- Por qué: respeta el contrato original y permite comprobar el catálogo desde la interfaz.
- Verificación: PR [#1](https://github.com/KROMA-networking/IA-FeriaAndina/pull/1), 13 tests de API y 6 de web; [bitácora M3](bitacora-m3.md).

## 2026-12-06 · Descuento, stock y refactor

- Quién: Sergio, con Antigravity.
- Prompt resumido: proponer casos borde de POST /pedidos y diagnosticar code smells sin cambiar código.
- Propuesta: bordes de descuento, transacción y varios refactors; convertir creadoEn con toISOString y quitar una comprobación de stock.
- Decisión: 🟡 ajustado. Separar funciones auxiliares y corregir el tipo a Date. 🔴 descartado quitar la comprobación defensiva de stock y casos de redondeo redundantes.
- Por qué: conservar semántica y evitar insertar un pedido sin descontar stock.
- Verificación: commits 267e994 y dceac71, 64 pruebas en verde; [bitácora M4](bitacora-m4.md).

## 2026-12-14 · Code review y seguridad

- Quién: Sergio, con Antigravity y Codex.
- Prompt real resumido: revisar PR #1, diff f32632e..349d5df sobre api/src y api/sql, sin modificar código, con problema, severidad y sugerencia.
- Propuesta: ocho observaciones sobre validaciones, pool, errores HTTP, tests, cabecera, puerto, res.locals y seed.
- Decisión: 🟡 ajustado. Clasificar cuatro correctas y cuatro discutibles. Desactivar X-Powered-By y agregar prueba real de aislamiento/paginación. Actualizar Vitest tras npm audit; configurar tests únicamente en src tras detectar duplicados en dist.
- Por qué: comprobar el comportamiento y evitar aceptar severidades generalizadas sin evidencia.
- Verificación: prueba de cabecera roja/verde, commits 1668104 y 569dd28, 66 tests API y 6 web; 0 vulnerabilidades tras auditoría.

## 2026-12-14 · Automatización, README y CI

- Quién: Sergio, con Codex y Antigravity.
- Prompt resumido: preparar README a partir del repositorio, OpenAPI, lint, script y workflow; luego ejecutar /describir-pr para comparar main y modulo5-automatizacion.
- Propuesta: workflow con PostgreSQL y cobertura, comandos de instalación y descripción del PR.
- Decisión: 🟡 ajustado. Se probó un clon real y se corrigió PGCLIENTENCODING=UTF8. Se cambió versión propuesta a 1.1.0 por la funcionalidad compatible de pedidos; se resumió el borrador.
- Por qué: documentación reproducible y comprobaciones obligatorias antes de integrar.
- Verificación: [PR #2](https://github.com/KROMA-networking/IA-FeriaAndina/pull/2), [fallo intencional](https://github.com/KROMA-networking/IA-FeriaAndina/actions/runs/49413786660), [recuperación](https://github.com/KROMA-networking/IA-FeriaAndina/actions/runs/49414070818), protección de main y [CI exitoso en main](https://github.com/KROMA-networking/IA-FeriaAndina/actions/runs/49424185981). Ver [bitácora M5](bitacora-m5.md).

## 2026-12-14 · Diseño, implementación e integración del MVP

- Quién: Sergio, con Codex.
- Prompt resumido: avanzar hasta M6 respetando el brief RF1-RF5, mantener el repo original y preparar cambios localmente para verificar antes de publicar.
- Propuesta: autenticación demo por rol, ABM archivando productos, confirmación transaccional de un producto, transiciones validadas y panel por mes de entrega.
- Decisión: 🟢 aceptado el recorrido. 🟡 ajustada la integración para preservar Vitest, UTF-8, CI y documentación de M5. 🔴 descartado anticipar carrito multiproducto, pagos y envíos sin exigencia explícita del brief.
- Por qué: alcance pequeño, funcionalidades conectadas y corrección de stock. El cambio de acceso requiere versión 2.0.0 por incompatibilidad con clientes anónimos.
- Verificación: commits ba1c129, 448f45b, 52c6946, 8d5b876; 68 tests API y 7 web, pruebas de acceso cruzado y compilaciones. La implementación concentra rutas de gestión en un archivo y usa CSS propio; queda como decisión de simplificación de demo, no como diseño final de producción.

## 2026-12-14 · Validación manual

- Quién: Sergio, con guía de Codex.
- Prompt resumido: probar los tres usuarios y el recorrido completo de publicación, pedido, entrega, venta y aislamiento de cooperativas.
- Propuesta: configurar variables de sesión y bases independientes, ejecutar tests y probar con datos de demostración.
- Decisión: 🟡 ajustada. Resolver puerto 3000 ocupado, frontend antiguo en el clon de M5 y claves configuradas en otra terminal o con menos de 12 caracteres. No se alteró la política de acceso.
- Por qué: los problemas fueron de entorno, no se corrigieron relajando la validación.
- Verificación: los tres usuarios ingresaron. Puna publicó una manta de $1.000 con stock 12, editó a 10; comprador confirmó 10 por $9.000 con descuento, stock agotado. Pedido #1 recibido, preparado y entregado. Venta persistió tras archivar; Valle no vio el pedido ni la venta. [Bitácora M6](bitacora-m6.md). Verificación móvil realizada el 15/12/2026 en emulador de Chrome. CI de M6 pendiente.
