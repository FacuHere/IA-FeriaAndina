# Bitácora M4 · Calidad antes del deploy

## Tests
- Regla elegida: descuento mayorista de `POST /pedidos` (desde 10 unidades, 10 %), junto con
  las validaciones del body y el control de stock del mismo endpoint. Es la regla del
  reporte de Rosa (el pedido de 10 ponchos sin descuento).
- Casos borde de la IA (✅ validados / ❌ descartados / ➕ sumados por mí):

**Función de descuento**
- ✅ 1×1000, 9, 10 y 11 unidades: son los límites de la regla; el 10 es el que habría
  detectado el error de `>` en lugar de `>=`.
- ✅ Redondeo del 10 % hacia abajo (1×14), en .5 (15×11) y hacia arriba (16×11).
- ✅ 99999×13 (descuento + total = subtotal) y precio 0 (el CHECK de la base lo permite).
- ❌ «Redondeo hacia abajo con precio 14×10»: estaba mal armado, 10 % de 140 es 14 exacto.
- ❌ precio 1×10: redundante con 1000×10.
- ❌ Entradas inválidas en la función (negativos, 0, decimales): esa validación vive en la
  capa de validaciones; la función recibe datos ya validados.

**Validaciones del body**
- ✅ JSON malformado, body que no es objeto, falta de cada campo, `null`, 0, negativos,
  decimales, número como texto (`"10"`), booleanos/arrays y campos extra (el servidor
  calcula `descuento` y `total`, no confía en el cliente).
- ✅ Entero fuera del rango de `INTEGER` de PostgreSQL (2147483648).
- ❌ «Body vacío» como caso aparte: ya queda cubierto por «falta cada campo».

**Stock y transacción**
- ✅ Producto inexistente (404), producto de otra cooperativa (404), stock 0 (409),
  cantidad = stock + 1 (409), agotar el stock exacto (201), secuencia 7-4-3 y concurrencia
  (dos pedidos simultáneos que no pueden dejar el stock negativo).
- ❌ cooperativaId inexistente: pasa por el mismo código que el producto inexistente.
- ❌ Agotar el stock con descuento: redundante con los dos casos de stock exacto.
- ❌ Fallo a mitad de la transacción (ROLLBACK): no lo probé; requeriría inyectar un
  cliente falso y cambiar la firma de la función solo para ese test; lo dejé fuera de alcance.

**Casos que agregué yo (la IA no los propuso)**
- ➕ Cantidad 9 y 10 pasando por HTTP: que el endpoint realmente devuelva el descuento.
- ➕ Que el pedido válido deje en la base la fila correcta y descuente el stock.
- ➕ Petición sin `Content-Type: application/json`: tiene que dar 400, no 500.

**Resultado**
- Los tests de integración usan la base PostgreSQL real `feria_andina_test` (sin simular
  `pg`) y se saltean solos si `PGDATABASE` no termina en `_test`, para no tocar la base de la demo.
- Primera corrida: 61 de 64 pasaron. Fallaron los tres casos de `2147483648`:
  `cooperativaId` y `productoId` devolvían 500 (la base rechazaba el valor) y `cantidad`
  devolvía 409. Esperaba 400 en los tres.
- Causa: la validación aceptaba cualquier entero seguro de JavaScript, pero la columna es
  `INTEGER` de PostgreSQL (máximo 2147483647).
- Corrección (commit `bf4b839`): constante con nombre `MAX_ENTERO_POSTGRES` y rechazo
  con 400 si se supera. Después del fix: 64 de 64 pasan.
- Decisión sobre el redondeo: evalué cambiar `Math.round(subtotal * 0.1)` por
  `Math.round(subtotal / 10)` por si había errores de decimales. Lo comprobé con un script
  y da el mismo resultado, así que no cambié nada.
- Qué mostró la cobertura: 93,9 % de líneas y 93,2 % de ramas (comando, dentro de `api/`:
  `npx vitest run --coverage --coverage.include="src/**/*.ts"`). No estaba probado:
  - `server.ts` (líneas 1-8): el arranque del servidor con `app.listen`. Los tests usan
    `app` directamente y no levantan el puerto; no es lógica de negocio.
  - `pedidos.controller.ts` (líneas 34-35): el `catch` que llama a `next(err)`, es decir,
    el camino del 500 inesperado.
  - `pedidos.service.ts` (líneas 116-121): el `catch` con el `ROLLBACK` cuando falla algo
    a mitad de la transacción. No lo probé a propósito (ver arriba).
  - `pedidos.service.ts` (líneas 79-81): la segunda verificación de stock después del
    `UPDATE`. Es inalcanzable: la fila ya está bloqueada con `FOR UPDATE` y el stock se
    comprobó antes, así que esa rama nunca se ejecuta.
  Lectura: `productos.validaciones.ts` tiene 100 % de cobertura y aun así acepta
  `cooperativaId` fuera del rango de INTEGER (observación de la validación por lectura del código). La cobertura
  mide qué líneas se ejecutan, no qué casos se probaron.
- Dependencia nueva: `@vitest/coverage-v8` (devDependency, misma versión que Vitest),
  necesaria para medir cobertura según la consigna.

```text
----------------------------|---------|----------|---------|---------|-------------------
File                        | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
----------------------------|---------|----------|---------|---------|-------------------
All files                   |   93.86 |    93.22 |    90.9 |   93.86 |
 src                        |      76 |    85.71 |      50 |      76 |
  app.ts                    |     100 |      100 |     100 |     100 |
  server.ts                 |       0 |        0 |       0 |       0 | 1-8
 src/controladores          |      95 |    88.88 |     100 |      95 |
  pedidos.controller.ts     |    92.3 |    83.33 |     100 |    92.3 | 34-35
  productos.controller.ts   |     100 |      100 |     100 |     100 |
 src/rutas                  |     100 |      100 |     100 |     100 |
  pedidos.routes.ts         |     100 |      100 |     100 |     100 |
  productos.routes.ts       |     100 |      100 |     100 |     100 |
 src/servicios              |   91.66 |    84.61 |     100 |   91.66 |
  db.ts                     |     100 |      100 |     100 |     100 |
  descuentos.ts             |     100 |      100 |     100 |     100 |
  pedidos.service.ts        |   86.66 |       75 |     100 |   86.66 | 79-81,116-121
  productos.service.ts      |     100 |      100 |     100 |     100 |
 src/validaciones           |     100 |      100 |     100 |     100 |
  pedidos.validaciones.ts   |     100 |      100 |     100 |     100 |
  productos.validaciones.ts |     100 |      100 |     100 |     100 |
----------------------------|---------|----------|---------|---------|-------------------
```

## Refactors
Diagnóstico de la IA sobre `api/src/servicios/pedidos.service.ts` (sin cambios de código):

| Smell de la IA | Veredicto | Motivo |
|---|---|---|
| `ROLLBACK` repetido 4 veces | 🟢 el smell / 🟡 el refactor | La repetición es real, pero su solución (un helper que hace `COMMIT` solo si `estado === 'creado'`) mezcla infraestructura con una regla de negocio. Lo dejé para más adelante |
| Función larga (`crearPedido`, ~90 líneas) | 🟢 | Mezcla conexión, transacción, tres consultas SQL y reglas de negocio. Riesgo bajo si se mantiene el orden del SQL |
| Validación de stock duplicada / rama inalcanzable | 🟡 | La rama es inalcanzable, pero quitarla dejando `AND stock >= $1` en el `UPDATE` haría que un `UPDATE` sin filas pasara en silencio y se insertara el pedido sin descontar stock. La IA lo marcó «riesgo bajo» y no lo es. Lo descarté |
| Acoplamiento al `pool` global | 🟡 | Es cierto, pero cambiar la firma de la función solo para poder testearla agrega más complejidad de la necesaria ahora |
| `creadoEn: string` pero `pg` devuelve `Date` | 🟢 | Hallazgo real: la interfaz miente sobre el tipo en memoria; en el JSON sale igual, por eso los tests no lo notan |

| Smell | Archivo | Commit |
|---|---|---|
| Función larga (`crearPedido`, ~90 líneas) | `api/src/servicios/pedidos.service.ts` | `267e994` |
| Tipo que no coincide con el valor real (`creadoEn`) | `api/src/servicios/pedidos.service.ts` | `dceac71` |

- Refactor 1: extraje `bloquearProductoParaPedido`, `descontarStockProducto` e
  `insertarPedido`; `crearPedido` quedó como orquestador de la transacción. Los 64 tests
  (incluidos los 42 de integración) pasaron antes y después. Observación: los tres
  parámetros numéricos de `descontarStockProducto` van en distinto orden que en
  `bloquearProductoParaPedido` y es fácil mezclarlos; lo acepté pero lo anoto.
- Refactor 2: en lugar de convertir el valor con `.toISOString()` como proponía la IA,
  corregí el tipo a `Date`, que es lo que devuelve `pg`. Es un cambio de una línea que no
  altera el JSON de salida. Los 64 tests siguieron en verde.

  
## Code review del [PR 1 del módulo 3](https://github.com/KROMA-networking/IA-FeriaAndina/pull/1)

Antigravity revisó el diff f32632e..349d5df de api/src y api/sql. Evaluación propuesta con asistencia de Codex, pendiente de validación personal.

| Comentario de la IA | Veredicto | Motivo |
|---|---|---|
| 1. Rango de enteros y OFFSET | 🟡 Discutible | Un entero seguro en JavaScript puede superar INTEGER. El cálculo de página también puede perder precisión, pero eso por sí solo no demuestra que PostgreSQL devuelva 500. |
| 2. Errores del pool y tiempos de espera | 🟡 Discutible | Conviene manejar errores de conexiones inactivas. El tiempo de adquisición de conexión y el de ejecución de una consulta son distintos. |
| 3. Cabeceras ya enviadas | 🟢 Correcto | El manejador global intenta responder siempre. Si la respuesta ya comenzó, corresponde delegar el error a Express. |
| 4. Límites y aserciones SQL | 🟢 Correcto | Faltan casos como página repetida. Verificar los marcadores aislados no demuestra el orden ni el filtro. |
| 5. Identificación de Express y 404 | 🟢 Correcto | Se usa la configuración predeterminada. Ocultar el framework es una mejora menor. Un 404 en JSON mejora el contrato de la API. |
| 6. Puerto y cierre | 🟢 Correcto | Se controla que el puerto sea positivo pero falta el máximo de 65535. El inicio del servidor tampoco contempla su cierre ordenado. |
| 7. res.locals y ceros iniciales | 🟡 Discutible | El router registra primero la validación y el controlador documenta esa dependencia. La consigna no prohíbe ceros iniciales. |
| 8. Datos de prueba | 🟡 Discutible | La segunda carga falla por las claves repetidas. Como el script está dentro de una transacción, ese error impide duplicar los productos en esa ejecución. |

**Observación propia:** Durante la actualización de Vitest detecté que la configuración de TypeScript compilaba también los archivos de prueba dentro de `dist/`. Al ejecutar Vitest 5.1.2, se detectaron 79 tests en lugar de los 66 esperados.

Revisé el `tsconfig.json` original del PR #1 y comprobé que incluía toda la carpeta `src`. Para resolverlo, configuré Vitest para ejecutar únicamente los tests de `src/**/*.test.ts`.

Después del cambio, los 66 tests pasaron correctamente.

## Seguridad

- Control de acceso (OWASP A01:2025): se comprobó que las consultas utilizan parámetros y filtran por producto y cooperativa. Sin embargo, los endpoints todavía no verifican la identidad ni el rol del usuario autenticado.
  Se identificó este riesgo y se planificó incorporar autenticación y autorización por cooperativa en el módulo 6.
- Auditoría inicial (`npm audit`): 7 vulnerabilidades en API (5 moderadas y 2 críticas) y 3 en web (1 moderada y 2 críticas).
- La auditoría de dependencias de producción (`--omit=dev`) no encontró vulnerabilidades.
- Se actualizó Vitest a 5.1.2 en API y web, y @vitest/coverage-v8 a 5.1.2 en API.
- Después de la actualización, ambas auditorías informaron 0 vulnerabilidades.
- Categoría OWASP Top 10:2025: A03 Software Supply Chain Failures.
- La actualización provocó que Vitest detectara pruebas compiladas dentro de dist/. Se creó api/vitest.config.ts para ejecutar únicamente los tests de src/.
- Después de corregir la configuración, los 66 tests del backend y los 6 del frontend pasaron correctamente.
- Historial local. La búsqueda de nombres .env y de patrones comunes de claves no encontró coincidencias. Es un control parcial, no una garantía de ausencia de secretos.
- Mejora de configuración de baja severidad, relacionada con [A02:2025](https://owasp.org/Top10/2025/A02_2025-Security_Misconfiguration/). Se desactivó X-Powered-By siguiendo la [recomendación de Express](https://expressjs.com/en/advanced/best-practice-security.html). Reduce información expuesta y no sustituye controles de autorización.
- Evidencia en api/src/app.test.ts. La misma prueba falló [antes](evidencia/antes.txt) al recibir Express y pasó [después](evidencia/despues.txt). Confirmar con el mentor si esta mejora menor cumple el requisito de vulnerabilidad.

## Verificación posterior

Pasaron las 66 pruebas de API con PostgreSQL 18 (42 de pedidos y una de catálogo con base real), además de seis de web. [Reporte de cobertura](evidencia/cobertura.txt) con 94,77 % de líneas y 93,84 % de ramas. Revisar los caminos de error sin cubrir en servicios antes de generalizar este resultado.

## Verificación final con Vitest 5.1.2

| Métrica | Resultado |
|---|---:|
| Tests backend | 66/66 |
| Tests frontend | 6/6 |
| Statements | 92,36 % |
| Branches | 91,07 % |
| Functions | 93,33 % |
| Lines | 92,36 % |
| Vulnerabilidades API | 0 |
| Vulnerabilidades web | 0 |

La cobertura incluye todos los archivos fuente. server.ts
no está cubierto y quedan algunos caminos de error en
pedidos.service.ts y pedidos.controller.ts.
[Reporte de cobertura final](evidencia/cobertura-final-m4.txt)

## Reflexión final

- Una cobertura elevada no garantiza que estén contemplados todos los casos borde.
- Las sugerencias de la IA deben contrastarse con el código, los requerimientos y los resultados de las pruebas.
- Una actualización de dependencias puede resolver vulnerabilidades y generar incompatibilidades.
- Como mejora para AGENTS.md, propondría verificar las dependencias, los permisos de usuario y la pertenencia de los recursos a cada cooperativa.