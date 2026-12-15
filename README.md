# Feria Andina · Guía local

Catálogo de cooperativas, gestión de stock, pedidos, estados de preparación y entrega, y panel de ventas mensuales. Descuento mayorista del 10 % desde diez unidades de un producto. API con Express y PostgreSQL, interfaz con React, Redux y Vite.

## Caso de estudio · Portfolio

**Problema.** Feria Andina es un proyecto formativo que busca facilitar a las cooperativas regionales la publicación de sus productos y la organización de pedidos y ventas en un único sistema. La aplicación ofrece distintos permisos para cooperativas y compradores.

**Mi rol.** Implementé e integré el MVP de forma individual, con autorización del mentor y asistencia de IA. Trabajé en la interfaz React/TypeScript, la API Express, PostgreSQL, pruebas automatizadas, documentación y CI en GitHub Actions.

**Decisión técnica.** Elegí confirmar los pedidos mediante una transacción de base de datos, validando las existencias y actualizándolas como una sola operación. Esto evita confirmar un pedido sin descontar correctamente el stock. También limité las consultas de ventas a la cooperativa autenticada.

**Uso de IA con criterio.** Utilicé Antigravity y Codex como apoyo para identificar casos borde, revisar código y preparar documentación. Contrasté sus sugerencias con las reglas del sistema y con pruebas: mantuve la comprobación defensiva de existencias, corregí problemas de configuración y comprobé el fallo de carga de catálogo antes de corregirlo con una prueba de regresión ([PR #11](https://github.com/KROMA-networking/IA-FeriaAndina/pull/11)).

**Resultados comprobados.** En el MVP del M6 aprobaron 68 pruebas de API y 7 de interfaz, con 92,05 % de cobertura de líneas en la API. En la demo local se verificaron los tres roles y el recorrido del pedido: diez unidades de ejemplo por $1.000 cada una, descuento de $1.000, total de $9.000 y stock agotado. Se comprobó la separación de ventas entre cooperativas. En M7, una prueba adicional de interfaz verificó la recuperación del catálogo y las ocho pruebas web aprobaron. Son resultados de pruebas con datos ficticios, no ventas reales ni métricas de producción.

### Demo, pitch y evidencia

- [Demo local reproducible: recorrido, pasos y resultados](docs/bitacora-m6.md). El proyecto no está desplegado públicamente; se ejecuta con las instrucciones de este README.
- [Pitch de 58,47 segundos y bitácora del M8](docs/bitacora-m8.md) (incluye el enlace a la grabación).
- [Medición de impacto y decisiones de IA](docs/impacto.md).
- [Tablero de gestión del MVP](https://github.com/users/KROMA-networking/projects/1).
- [Plan personal de aprendizaje: automatización e IA](https://github.com/KROMA-networking/plan-de-aprendizaje/blob/main/plan-de-aprendizaje.md).

## Requisitos

- Node.js 24 y npm.
- Git y PowerShell (Windows).
- PostgreSQL 18, con pgAdmin si se desea. Debe estar iniciado el servidor y existir un usuario con permiso para crear bases de datos.
- Acceso a npm para instalar las dependencias.

## Instalación desde un clon limpio

~~~powershell
git clone https://github.com/KROMA-networking/IA-FeriaAndina.git
Set-Location IA-FeriaAndina
git switch modulo6-mvp
npm.cmd ci --prefix api
npm.cmd ci --prefix web
~~~

La rama debe estar disponible en GitHub. Para comprobar los cambios antes de publicarlos también se puede clonar el repositorio local con Git y seleccionar la misma rama. Detener el proceso si falla un comando.

## Configurar PostgreSQL

En la terminal de la API, configurar las variables descritas en api/.env.example. El backend lee el entorno del proceso. No carga automáticamente archivos .env. No guardar claves reales en el repositorio.

~~~powershell
$pgbin = 'C:\Program Files\PostgreSQL\18\bin'
$env:PGHOST = 'localhost'
$env:PGPORT = '5432'
$env:PGCLIENTENCODING = 'UTF8'
$credencial = Get-Credential -UserName postgres -Message 'PostgreSQL local'
$env:PGUSER = $credencial.UserName
$env:PGPASSWORD = $credencial.GetNetworkCredential().Password
~~~

Ajustar la ruta de PostgreSQL y el usuario según la instalación. Si psql y createdb están en PATH, también pueden ejecutarse directamente. No enviar la contraseña por chat ni registrarla en informes.

## Crear bases nuevas para verificar el proyecto

Usar nombres libres y una base exclusiva de pruebas cuyo nombre termine en _test. La base de demo es independiente. Si ya existen estas bases, elegir otros nombres y ajustar las variables. Alternativamente, pueden crearse desde pgAdmin antes de aplicar el esquema con Query Tool.

~~~powershell
$basePrueba = 'feria_andina_m6_test'
$baseDemo = 'feria_andina_m6_demo'

& "$pgbin\createdb.exe" --maintenance-db=postgres $basePrueba
& "$pgbin\createdb.exe" --maintenance-db=postgres $baseDemo

$env:PGDATABASE = $basePrueba
& "$pgbin\psql.exe" -v ON_ERROR_STOP=1 -f api/sql/schema.sql
npm.cmd run check --prefix api
npm.cmd run check --prefix web
npm.cmd run integracion --prefix api
npm.cmd audit --prefix api
npm.cmd audit --prefix web
~~~

Se esperan 68 pruebas de API y 7 de web, sin omisiones. El script integracion exige PGDATABASE con sufijo _test y genera api/coverage/index.html. El lint detecta any explícito y debugger recorriendo el árbol sintáctico de TypeScript y ejecuta el chequeo de tipos.

## Levantar la demo

Si ya tenés una base local de Feria Andina, volvé a aplicar
`api/sql/schema.sql` antes de iniciar esta versión. El esquema agrega el
detalle del carrito, el historial y las cuentas sin borrar pedidos, existencias ni ventas.
El esquema también agrega el campo opcional de técnica a los productos existentes.
Ejecutá este paso en la terminal que ya apunta a tu base de demo.

~~~powershell
& "$pgbin\psql.exe" -v ON_ERROR_STOP=1 -f api/sql/schema.sql
~~~

Para probar el carrito, entrá como comprador, elegí una cooperativa y
agregá dos productos con stock. Confirmá un solo pedido y abrí **Historial
de compras**. Desde la cuenta de la cooperativa, prepará y entregá el pedido.

Para probar el registro, elegí **Crear cuenta**. Una cuenta de comprador
tiene su propio historial. Una cuenta de cooperativa crea un catálogo nuevo
al que puede agregar productos desde **Publicar producto**. Entrá con la cuenta
compradora y elegí esa cooperativa para ver el catálogo. El flujo está
documentado en [Cuentas y acceso](docs/api-cuentas.md).

Al publicar o editar un producto, indicá su técnica para que aparezca como
opción en el filtro del catálogo. Los productos sin técnica aparecen al elegir
**Todas las técnicas**. En **Pedidos**, la cooperativa puede alternar entre
**Hoy**, con los pedidos recibidos primero, y **Todos los pedidos**.
En **Ventas por mes y producto** aparecerá el importe de cada artículo.

En la misma terminal, configurar la base demo recién creada. Ejecutar datos-prueba.sql una sola vez sobre esa base vacía. Mantener PGCLIENTENCODING=UTF8 al importar para preservar acentos y eñes de los archivos SQL.

~~~powershell
$env:PGDATABASE = $baseDemo
& "$pgbin\psql.exe" -v ON_ERROR_STOP=1 -f api/sql/schema.sql
& "$pgbin\psql.exe" -v ON_ERROR_STOP=1 -f api/sql/datos-prueba.sql
$env:CLAVE_VALLE = (Get-Credential -UserName valle -Message 'Clave demo de valle (12 caracteres o más)').GetNetworkCredential().Password
$env:CLAVE_PUNA = (Get-Credential -UserName puna -Message 'Clave demo de puna (12 caracteres o más)').GetNetworkCredential().Password
$env:CLAVE_COMPRADOR = (Get-Credential -UserName comprador -Message 'Clave demo de comprador (12 caracteres o más)').GetNetworkCredential().Password
npm.cmd run dev --prefix api
~~~

En otra terminal desde la raíz:

~~~powershell
npm.cmd run dev --prefix web
~~~

Abrir la dirección que imprime Vite. El backend escucha en el puerto 3000. Iniciar sesión con valle, puna o comprador y las claves distintas de al menos 12 caracteres configuradas en la sesión del backend. Consultar docs/bitacora-m6.md para el guion de demostración. Finalizar cada servidor con Ctrl+C.

## Mantenimiento

- El contrato HTTP está en docs/openapi.yaml.
- CI ejecuta lint, tests, compilación y cobertura con PostgreSQL efímero por cada PR a main.
- Configurar la protección de main y exigir el check pruebas para bloquear fusiones fallidas.
- Las cuentas registradas se guardan en PostgreSQL y conviven con las cuentas de demostración. Las sesiones duran una hora en memoria y se reinician con el servidor. Las ventas se registran por mes de entrega.
- Pagos, seguimiento de envíos, notificaciones y app nativa quedan fuera del MVP.
