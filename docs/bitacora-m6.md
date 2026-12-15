# M6 · Feria Andina en cinco minutos

## Recorrido de demo

1. Ingresar como valle, de la cooperativa Valle Calchaquí. Publicar Manta de prueba, precio 100, stock 10. Buscarla en la última página. Probar Editar antes de recibir pedidos.
2. Cerrar sesión y entrar como comprador. Elegir Valle Calchaquí. Pedir las diez mantas y confirmar el total de 900 pesos. El stock debe quedar en cero.
3. Volver como valle. El pedido figura recibido. Marcar preparado y después entregar. El panel muestra 10 unidades y 900 pesos en el mes de la entrega. Archivar la manta conserva las ventas.
4. Entrar como puna y confirmar que no se comparte el pedido ni su venta. Las cuentas de la demo corresponden a las dos cooperativas de datos-prueba.sql.
5. Explicar cómo se verificaron estos resultados y abrir los informes locales. Para repetir la demo usar un producto nuevo.

## Decisiones y alcance

| Historia | Solución local | Evidencia |
|---|---|---|
| RF1 · Ingresar por rol | Tres cuentas fijas, claves externas de 12 caracteres o más y sesión en memoria por una hora | Login real por el proxy Vite con los tres usuarios |
| RF2 · Publicar y mantener stock | Alta, edición y archivo lógico. Solo se modifica la cooperativa de la sesión | Prueba de gestión con dos cooperativas |
| RF3 · Confirmar sin exceder stock | Un producto por pedido con cantidad. El servidor calcula el descuento y actualiza en transacción | Pruebas de pedidos y confirmación del comprador |
| RF4 · Preparar y entregar | Cada cambio exige el estado previo y la cooperativa correcta | Se rechazan saltos, repeticiones y cambios ajenos |
| RF5 · Ver ventas | Unidades e importe neto agrupados por mes de entrega en Jujuy y producto | Prueba antes y después de entregar y archivar |

## Uso de IA e impacto observado

- El brief se transformó con Codex en un recorrido de cinco pasos. Se reutilizó el cálculo de descuentos existente y se evitó introducir un carrito multiproducto sin una necesidad explícita.
- Se contrastaron los ocho comentarios previos de Antigravity con el diff del PR 1. La comprobación de marcadores SQL se complementó con una prueba de paginación real, sin sustituir las pruebas anteriores.
- El login cambió el contrato. Los tests existentes ahora obtienen una sesión de comprador para seguir verificando las reglas de negocio. Las claves de prueba se generan durante la ejecución.
- Resultado medido de M5 a M6: 66 a 68 pruebas de API y 6 a 7 de interfaz. [API](evidencia/api-m6.txt) y [web](evidencia/web-m6.txt). No se midieron horas ahorradas. La prueba de interfaz simula HTTP. La prueba de gestión usa PostgreSQL.
- Con Vite y PostgreSQL reales, el comprador obtuvo dos cooperativas y las cuentas valle y puna una cada una. La primera página de valle devolvió 20 productos y la de puna 4. La vista móvil fue verificada posteriormente en Chrome DevTools.

## Límites y próximos pasos

La versión es para demostración local. No hay registro, recuperación de claves, persistencia de sesiones tras reiniciar ni historial del comprador. Al recargar la pestaña hay que volver a entrar. Los nombres de productos en ventas son los actuales. El panel suma solo entregados. La rama main conserva la protección configurada en M5. El [PR #8](https://github.com/KROMA-networking/IA-FeriaAndina/pull/8) pasó CI y está pendiente de fusión. Para usar fuera de la demo se requiere una revisión de autenticación y despliegue. No se atribuyen roles ni aportes de equipo sin evidencia.

Se recibió la rúbrica de Entrega y Sergio confirmó autorización del mentor para entrega individual. Pendientes: fusionar el PR, verificar la corrida de main y completar la demo evaluada. Consultar [plan](plan.md), [bitácora de decisiones](bitacora.md), [impacto](impacto.md) y [cheatsheet](cheatsheet.md).

## Verificación de la versión integrada 2.0.0

Instalación limpia con npm ci en API y web (0 vulnerabilidades informadas). Se crearon dos bases independientes, feria_andina_m6_test y feria_andina_m6_demo. El esquema se aplicó correctamente con PostgreSQL 18 y PGCLIENTENCODING=UTF8.

| Verificación | Resultado |
|---|---|
| npm run check --prefix api | 68/68 tests, lint y build correctos |
| npm run check --prefix web | 7/7 tests, lint y build correctos |
| npm run integracion --prefix api | 68/68 tests, sin omisiones |
| Cobertura API | 91,36 % statements, 89,06 % ramas, 90,62 % funciones y 92,05 % líneas |

## Recorrido manual realizado

Se verificó el MVP en el navegador con backend y frontend 2.0.0. Al iniciar, el puerto 3000 estaba ocupado por el backend anterior y se detuvo ese proceso. Al principio el frontend correspondía al clon de M5, por lo que se levantó Vite desde el repositorio original. Se reconfiguraron las variables de sesión en la terminal del backend y se confirmó el mínimo de 12 caracteres de las claves sin guardarlas en el repositorio.

| Requisito | Acción comprobada | Resultado observado |
|---|---|---|
| RF1 | Iniciar sesión como puna, valle y comprador | Los tres accedieron. Cada cooperativa vio su propio panel y el comprador pudo elegir cooperativa. |
| RF2 | Desde puna publicar Manta artesanal de prueba a $1.000 con stock 12; editar a 10 | Producto publicado y stock actualizado a 10. |
| RF3 | Desde comprador confirmar 10 mantas de Puna Viva | Subtotal $10.000, descuento $1.000, total $9.000, stock agotado. |
| RF4 | Desde puna abrir pedido #1 y marcar preparado, luego entregar | Estados recibido, preparado y entregado observados. |
| RF5 | Consultar ventas de Puna y archivar el producto | Diciembre 2026, 10 unidades y $9.000. La venta permaneció visible tras archivar. |
| Seguridad | Cerrar sesión y entrar como valle | El pedido y la venta de Puna no aparecieron en el panel de Valle. |

El aislamiento también está cubierto por los tests de gestión contra PostgreSQL. La comprobación manual demuestra el recorrido observado, no una auditoría completa de seguridad. Se contrastaron los entregables con la rúbrica. Los documentos y el tablero quedaron preparados.

## Verificación móvil (15/12/2026)

Se usó Chrome DevTools en modo iPhone 16 Pro Max (440 × 956 píxeles). Se observaron el login, el formulario y las ventas de Puna Viva, el panel de Valle y las tarjetas del comprador en una columna con selector y botones disponibles. Se pudo recuperar una solicitud vacía de Valle pulsando Actualizar. El mensaje de JSON inesperado evidenció una mejora pendiente en el manejo de respuestas vacías del frontend. No se reprodujo después de actualizar, según la comprobación del estudiante. La prueba se realizó en emulación, no en un dispositivo físico.

## Clon limpio definitivo y CI del PR (15/12/2026)

Se clonó el commit 98e8d39 de modulo6-mvp en una carpeta vacía a partir de un bundle Git del mismo historial publicado. Se empleó npm ci con caché local (172 paquetes API y 156 web; sin red en el entorno de asistencia) y PostgreSQL 18 aislado, con bases nuevas de prueba y demo, encoding UTF8 y claves demo generadas en la sesión.

- Ambos check aprobaron lint, TypeScript, 68 tests API y 7 web sin omisiones, y los dos builds.
- Integracion volvió a aprobar 68 tests. Cobertura: 91,36 % statements, 89,06 % ramas, 90,62 % funciones y 92,05 % líneas.
- Se cargaron 2 cooperativas y 30 productos de ejemplo. Se comprobó HTTP a través de Vite y Express en puertos locales aislados: los tres logins respondieron 200; Valle y Puna recibieron solo su cooperativa, comprador recibió las dos; los catálogos devolvieron registros. La comprobación HTTP terminó bien; se interrumpió el proceso auxiliar al cerrar Vite. La verificación visual en el equipo del estudiante figura arriba.
- Auditoría npm: cero vulnerabilidades en la instalación del estudiante. No se repitió npm audit con red en la copia aislada. El listado de Git solo incluye api/.env.example como plantilla vacía y la búsqueda básica de patrones comunes de secretos no encontró coincidencias.
- [CI en verde del PR #8](https://github.com/KROMA-networking/IA-FeriaAndina/actions/runs/49538772146). El PR incluye Closes #3 a #7 para vincular las historias. Tras fusionarlo, comprobar main y el tablero.
