# Plan de trabajo · Feria Andina

## Equipo y roles

Modalidad individual autorizada por el mentor, según confirmación de Sergio. Repositorio de entrega: [IA-FeriaAndina](https://github.com/KROMA-networking/IA-FeriaAndina). El repositorio grupal inicial se conserva como antecedente; no se atribuyen contribuciones de M6 a quienes no participaron. Este plan se reconstruyó durante el cierre a partir del brief, los commits y las verificaciones reales. La fecha original de entrega fue 4/12/2026; el avance posterior no se presenta como realizado antes del vencimiento.

| Persona | Rol(es) y responsabilidad | Herramienta de IA principal |
|---|---|---|
| Sergio Nicolás Sánchez | Tech lead, front, back, QA, DevOps y documentación. Integración, decisión de alcance, validación de resultados y publicación. | Antigravity en M3-M5, Codex en calidad, integración y documentación de M6. |

Los agentes se usaron como asistencia al desarrollo; la responsabilidad de aprobar y entregar es de Sergio.

## Backlog priorizado

La IA ayudó a traducir RF1-RF5 a historias. Se priorizaron autenticación, productos, pedido, estados y ventas por dependencia funcional. S, M y L son estimaciones relativas de complejidad, no horas registradas.

| # | Historia (link al issue) | Estimación | Responsable | Sprint |
|---|---|---|---|---|
| RF1 | Como cooperativa o comprador, quiero iniciar sesión para acceder a las operaciones de mi rol.  [Issue #3](https://github.com/KROMA-networking/IA-FeriaAndina/issues/3). | M | Sergio | 2 |
| RF2 | Como cooperativa, quiero publicar, editar y archivar productos con stock para mantener mi catálogo.  [Issue #4](https://github.com/KROMA-networking/IA-FeriaAndina/issues/4). | M | Sergio | 1-2 |
| RF3 | Como comprador, quiero confirmar un pedido de un producto y una cantidad para obtener el precio correspondiente al stock disponible.  [Issue #5](https://github.com/KROMA-networking/IA-FeriaAndina/issues/5). | L | Sergio | 1-2 |
| RF4 | Como cooperativa, quiero avanzar el estado de mis pedidos para organizar preparación y entrega.  [Issue #6](https://github.com/KROMA-networking/IA-FeriaAndina/issues/6). | M | Sergio | 2 |
| RF5 | Como cooperativa, quiero consultar las ventas por producto y mes para saber qué se vendió.  [Issue #7](https://github.com/KROMA-networking/IA-FeriaAndina/issues/7). | M | Sergio | 2 |

### Criterios de aceptación de las historias (texto para los issues)

**RF1 · Login y roles**
- Las tres cuentas demo válidas pueden iniciar sesión; una solicitud sin sesión recibe 401.
- El comprador recibe 403 si intenta publicar un producto o consultar ventas.
- Una cooperativa recibe 403 al consultar el catálogo de otra cooperativa.

**RF2 · ABM y stock**
- Alta válida devuelve 201; edición válida devuelve 200; valores inválidos devuelven 400.
- Editar un producto de otra cooperativa devuelve 404.
- Archivar un producto propio lo excluye del catálogo sin borrar ventas anteriores.

**RF3 · Confirmar pedido**
- Con stock suficiente, POST /pedidos devuelve 201 y descuenta el stock de manera transaccional.
- Si la cantidad supera el stock, devuelve 409 y conserva los datos.
- Cantidad 9 no aplica descuento; cantidad 10 aplica 10 %, calculado por servidor.

**RF4 · Estados**
- Solo se avanza de recibido a preparado y de preparado a entregado.
- Un salto de estado, una repetición o un cambio ajeno se rechazan con 409 según el contrato implementado.
- Se conserva la fecha y hora de entrega para las ventas (entregado_en). No se implementó historial separado de cada transición.

**RF5 · Ventas mensuales**
- Un pedido recibido o preparado no aparece en las ventas.
- Al entregar, aparece la cantidad y el importe neto agrupados por producto y mes de entrega en Jujuy.
- Una cooperativa no consulta ventas de otra y el archivo de producto conserva información histórica.

## Sprints y checkpoints (reconstrucción)

- Sprint 1 (trabajo de módulos 3 y 4; refactors registrados el 6/12/2026): catálogo, pedidos, descuentos, transacción y pruebas de calidad.
- Sprint 2 (14/12/2026 y cierre posterior): protección de main y CI, login, ABM, estados, ventas, documentación y validación integral. Se verificó el MVP en vista móvil y se abrió el PR #8. Pendiente: fusión, corrida en main y cierre de los issues.
- El cronograma anterior registra etapas efectivas; no hubo reuniones grupales de sprint documentadas ni un PR separado por cada RF. Se integró el PR #2 de M5 y se abrió el [PR #8 de M6](https://github.com/KROMA-networking/IA-FeriaAndina/pull/8) con la versión consolidada.

## Acuerdos de trabajo

- Ramas futuras: feature/<issue>-<nombre>. Ramas históricas: modulo3-catalogo, modulo4-calidad, modulo5-automatizacion y modulo6-mvp.
- PR enlazado al issue; revisar el diff y los tests antes de aprobar. En modalidad individual se realiza autorrevisión asistida por IA; no se afirma aprobación de otra persona.
- Nada se fusiona con el check pruebas en rojo. main está protegida desde M5.
- Seguimiento individual al terminar cada bloque, registrando observaciones en la bitácora. No se simulan reuniones.

## Tablero

Se crearon los cinco issues #3 a #7 y se incorporaron al [tablero público Feria Andina - MVP](https://github.com/users/KROMA-networking/projects/1). Vista Board, columnas Todo, In Progress, In Review y Done. Los cinco items pasaron a In Review tras la validación local y están vinculados al PR #8 mediante Closes #3 a #7. Se verificó el workflow Item closed activo (Status: Done). Después del PR, CI verde y cierre de los issues, deben pasar a Done.

## Riesgos y cómo los manejamos

| Riesgo | Qué hacemos si pasa |
|---|---|
| Demora de entrega | Informar al mentor y entregar por modalidad individual autorizada; no afirmar entrega en fecha. |
| Filtrado insuficiente de datos | Validar sesión y rol en servidor; tests de dos cooperativas. |
| Stock inconsistente | Transacción y bloqueo de producto, prueba concurrente. |
| Contrato y UI desalineados | Comparar OpenAPI y handlers; ejecutar tests y demo. |
| Variables de sesión vacías o puerto ocupado | Verificar longitud de claves, PGDATABASE y terminales; separar demo de prueba. |
| Carga de texto con codificación incorrecta | Configurar PGCLIENTENCODING=UTF8, utilizar base nueva. |
| Alcance excesivo | Dejar fuera pagos, envíos, notificaciones, app nativa y ampliaciones sin requisito. |
| Seguridad de producción | Login demo con claves externas y sesión temporal; se requiere endurecimiento antes de un despliegue público. |
