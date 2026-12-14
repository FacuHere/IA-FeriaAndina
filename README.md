# Feria Andina · MVP del módulo 6

Catálogo para cooperativas y pedidos con descuento del 10 % desde diez unidades. La API usa Express y PostgreSQL. La interfaz usa React, Redux y Vite. El repositorio no incluye un archivo .env.example. La configuración se pasa mediante variables de sesión de PowerShell.

## Preparación en Windows

Usá Node 24, npm, Git y PostgreSQL 18 con psql y createdb disponibles en PATH. Partí de la raíz de la rama que quieras comprobar. Se requieren permisos para crear dos bases nuevas. Si ya existen, usá nombres nuevos y modificá los comandos. Nunca cargues datos de ejemplo sobre una base en uso.

~~~powershell
npm.cmd ci --prefix api
npm.cmd ci --prefix web
$env:PGHOST='127.0.0.1'
$env:PGPORT='5432'
$env:PGUSER=Read-Host 'Usuario local de PostgreSQL'
$env:PGPASSWORD=Read-Host 'Clave local de PostgreSQL' -MaskInput
createdb feria_andina_test
createdb feria_andina_demo
$env:PGDATABASE='feria_andina_test'
psql -v ON_ERROR_STOP=1 -f api/sql/schema.sql
npm.cmd run integracion --prefix api -- --pool=threads --no-file-parallelism
npm.cmd run check --prefix web
npm.cmd run lint --prefix api
npm.cmd run build --prefix api
~~~

Usá PowerShell 7.1 o posterior para -MaskInput. Detenete si falla un comando. Las pruebas de integración escriben y limpian datos. El script integracion exige el sufijo _test. Un npm test común puede omitir las pruebas de PostgreSQL. Abrí api/coverage/index.html para consultar la cobertura.

## Demo local

En la misma terminal, cambiá a la base de demo. La carga inicial se hace una sola vez.

~~~powershell
$env:PGDATABASE='feria_andina_demo'
psql -v ON_ERROR_STOP=1 -f api/sql/schema.sql
psql -v ON_ERROR_STOP=1 -f api/sql/datos-prueba.sql
$env:CLAVE_VALLE=Read-Host 'Clave demo para valle (12 caracteres como mínimo)' -MaskInput
$env:CLAVE_PUNA=Read-Host 'Clave demo para puna (12 caracteres como mínimo)' -MaskInput
$env:CLAVE_COMPRADOR=Read-Host 'Clave demo para comprador (12 caracteres como mínimo)' -MaskInput
npm.cmd run dev --prefix api
~~~

En otra terminal desde la raíz ejecutá npm.cmd run dev --prefix web y abrí la dirección que imprime Vite. La API escucha en el puerto 3000. Usá claves distintas y exclusivas para esta demo. Ingresá como valle, puna o comprador. Cada vez que abras la terminal de la API volvé a configurar las variables. Consultá docs/bitacora-m6.md para la demo. Las rutas de negocio requieren sesión. Para terminar usá Ctrl+C y cerrá las terminales.

## Mantenimiento

El lint recorre el árbol sintáctico de TypeScript para rechazar any explícito y debugger. Después ejecuta el chequeo de tipos. El flujo de Actions ejecuta las pruebas con una base efímera. Para impedir la fusión de un PR fallido hay que exigir el check pruebas en las reglas de main. El workflow solo informa el resultado.

El contrato está en docs/openapi.yaml. Quedan fuera del MVP los pagos, seguimiento de envíos, notificaciones y aplicación nativa.


