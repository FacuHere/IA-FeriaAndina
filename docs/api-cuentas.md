# Cuentas y acceso

`POST /registro` crea una cuenta sin requerir una sesión.

| Campo | Regla |
| --- | --- |
| `usuario` | De 3 a 32 letras minúsculas, números o guiones bajos. Debe ser único. |
| `clave` | Al menos 12 caracteres y hasta 128 bytes en UTF-8. |
| `rol` | `comprador` o `cooperativa`. |
| `nombreCooperativa` | Obligatorio para el rol `cooperativa`, con un máximo de 100 caracteres. Se omite para comprador. |

Las pruebas de registro rechazan claves de 11 caracteres y de 129 bytes UTF-8.
Las pruebas de integración aceptan exactamente 12 caracteres y 128 bytes; para
ejecutarlas, `PGDATABASE` debe apuntar a una base de prueba cuyo nombre termine
en `_test`.

Devuelve **201** con `usuario`, `rol` y `cooperativaId`. El identificador es nulo
para compradores y se asigna al crear una cooperativa nueva. La operación
crea la cuenta y su cooperativa en una transacción. Devuelve **400** para
datos inválidos y **409** para un usuario ocupado o reservado.

`POST /sesion` recibe `usuario` y `clave` y devuelve el mismo token Bearer
de la demo, el rol y el identificador de cooperativa. Las cuentas nuevas
guardan un hash scrypt con una sal propia. `comprador`, `valle` y `puna`
siguen siendo cuentas reservadas de demostración que se configuran por
variables de entorno.

Aplicá `api/sql/schema.sql` sobre la base local para crear la tabla
`cuenta`. Los compradores registrados empiezan con un historial propio
vacío. El historial anterior de la cuenta de demo conserva sus pedidos.
