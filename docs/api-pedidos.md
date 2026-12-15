# API · Pedidos

Documentación del endpoint para registrar pedidos de productos pertenecientes a una cooperativa.

## Pedidos del día

`GET /pedidos?periodo=hoy` devuelve los pedidos creados hoy en Jujuy para
la cooperativa autenticada. Muestra primero los recibidos, después los preparados
y al final los entregados. Dentro de cada estado aparecen primero los más recientes.
`GET /pedidos?periodo=todos` conserva el listado completo ordenado por identificador
descendente. Omitir `periodo` equivale a `todos`. Un período inválido devuelve 400.

## `POST /pedidos`

### Carrito multiproducto

Además del cuerpo de un producto descrito abajo, el comprador puede enviar
`{ "cooperativaId": 1, "items": [{ "productoId": 3, "cantidad": 10 }, { "productoId": 4, "cantidad": 2 }] }`.
Se admiten de 1 a 20 productos distintos, todos activos y de la misma cooperativa.
La API calcula el descuento mayorista por producto y registra un solo pedido.
Devuelve 400 ante un cuerpo inválido, 404 si algún producto no pertenece a la
cooperativa o no está activo, y 409 si falla la disponibilidad. Ante un fallo
se conserva todo el stock y se revierte el pedido completo.

### Historial del comprador

`GET /mis-pedidos` devuelve hasta 50 compras propias, de la más reciente a la
más antigua, con cooperativa, fecha, estado, total y detalle de los productos.
El propietario se toma de la sesión. Devuelve 401 sin sesión y 403 para cuentas
de cooperativa. Los pedidos anteriores a esta mejora siguen visibles para la
cooperativa y preservan sus ventas. No se asignan a un comprador sin evidencia
de quién los hizo.

Crea un pedido para un producto de una cooperativa y descuenta la cantidad solicitada del stock dentro de una transacción en PostgreSQL.

### Cuerpo de la petición (`application/json`)

| Campo | Tipo | Obligatorio | Descripción |
| --- | --- | --- | --- |
| `cooperativaId` | entero | Sí | Identificador de la cooperativa. Entero positivo (`>= 1`). |
| `productoId` | entero | Sí | Identificador del producto. Entero positivo (`>= 1`). |
| `cantidad` | entero | Sí | Unidades solicitadas. Entero positivo (`>= 1`). |

Ejemplo:

```json
{
  "cooperativaId": 1,
  "productoId": 1,
  "cantidad": 10
}
```

### Regla de descuento mayorista

- Si `cantidad >= 10`, se aplica un **10 % de descuento** sobre el `subtotal` (`precio * cantidad`), redondeado al peso entero más cercano (`Math.round`), y `total = subtotal - descuento`.
- Si `cantidad < 10`, `descuento = 0` y `total = subtotal`.

### Respuestas

#### `201 Created`

Devuelve el pedido creado junto con `subtotal`, `descuento` y `total` (enteros en pesos).

```json
{
  "id": 1,
  "cooperativaId": 1,
  "productoId": 1,
  "cantidad": 10,
  "subtotal": 32000,
  "descuento": 3200,
  "total": 28800,
  "creadoEn": "2026-12-06T01:50:00.000Z"
}
```

#### `400 Bad Request`

Cuando el cuerpo no es un objeto JSON válido o alguno de los campos (`cooperativaId`, `productoId`, `cantidad`) falta o no es un entero positivo.

```json
{
  "error": "cantidad es obligatorio y debe ser un entero positivo"
}
```

#### `404 Not Found`

Cuando el producto no existe o no pertenece a la cooperativa indicada.

```json
{
  "error": "Producto no encontrado para esa cooperativa"
}
```

#### `409 Conflict`

Cuando el producto no tiene stock suficiente para cubrir `cantidad`. El stock nunca queda negativo.

```json
{
  "error": "Stock insuficiente"
}
```

#### `500 Internal Server Error`

Ante errores inesperados del servidor o de la base de datos. El detalle técnico se registra únicamente en los logs del servidor y nunca se envía al cliente.

```json
{
  "error": "Error interno del servidor"
}
```

### Estructura de implementación

- Ruta: `api/src/rutas/pedidos.routes.ts`
- Validación: `api/src/validaciones/pedidos.validaciones.ts`
- Controlador: `api/src/controladores/pedidos.controller.ts`
- Servicio transaccional: `api/src/servicios/pedidos.service.ts`
- Regla de descuento (función pura): `api/src/servicios/descuentos.ts`
- Tabla SQL: `pedido` en `api/sql/schema.sql`

### Cómo probarlo localmente

1. Crear una base PostgreSQL y ejecutar `api/sql/schema.sql` y luego `api/sql/datos-prueba.sql`.
2. Definir las variables de conexión de `pg` en la terminal (no se guardan en el repo):
   `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`.
3. Levantar el servidor con `npm --prefix api run dev` (puerto 3000 por defecto, o `PORT`).
4. Enviar un `POST http://localhost:3000/pedidos` con encabezado `Content-Type: application/json` y cuerpo `{"cooperativaId": 1, "productoId": 1, "cantidad": 10}`.
