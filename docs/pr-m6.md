# feat: proyecto integrador Feria Andina (v2.0.0)

## Qué cambia

- Login de demostración y autorización por rol y cooperativa.
- Publicación, edición y archivo de productos con stock.
- Confirmación de pedido, descuento mayorista y control transaccional de stock.
- Estados recibido, preparado y entregado; ventas por producto y mes.
- Interfaz de comprador y cooperativa adaptada a pantallas pequeñas.
- OpenAPI, README, CHANGELOG, plan, bitácora, impacto y cheatsheet.

## Por qué

Completar el MVP RF1-RF5 del brief de Alkemy. La versión 2.0.0 refleja que las rutas ahora requieren sesión, un cambio incompatible con los clientes anónimos de 1.1.0.

## Cómo verificar

Seguir README.md en un clon limpio, con PostgreSQL 18 y bases separadas; configurar las claves demo fuera del repositorio.

~~~powershell
npm ci --prefix api
npm ci --prefix web
npm run check --prefix api
npm run check --prefix web
npm run integracion --prefix api
npm audit --prefix api
npm audit --prefix web
~~~

Verificado localmente: 68 tests API y 7 web, 92,05 % de líneas de cobertura, lint y builds correctos. Recorrido manual: Puna publicó una manta a $1.000, editó stock a 10, comprador confirmó 10 por $9.000, el pedido pasó hasta entregado, la venta persistió tras archivar y Valle no vio dicha venta. Vista móvil en Chrome DevTools 440 × 956 verificada.

## Riesgos y límites

- Autenticación demo mediante cuentas fijas y sesiones temporales en memoria. Antes de producción es necesario endurecer la autenticación, habilitar HTTPS y revisar permisos.
- Una sola referencia de producto por pedido. No se incluyeron pagos, envíos, notificaciones ni carrito multiproducto.
- El manejo de respuestas vacías en frontend puede mejorarse. La recuperación mediante Actualizar funcionó durante la prueba de Valle.
- El PR debe aprobar el check pruebas de GitHub Actions antes del merge.

## Planificación

[Tablero Feria Andina - MVP](https://github.com/users/KROMA-networking/projects/1)

Closes #3
Closes #4
Closes #5
Closes #6
Closes #7
