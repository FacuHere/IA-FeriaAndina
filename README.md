# Feria Andina · Guía local

Catálogo de cooperativas y pedidos con descuento mayorista del 10 % desde diez unidades de un producto. API con Express y PostgreSQL, interfaz con React, Redux y Vite.

## Requisitos

- Node.js 24 y npm.
- Git y PowerShell (Windows).
- PostgreSQL 18, con pgAdmin si se desea. Debe estar iniciado el servidor y existir un usuario con permiso para crear bases de datos.
- Acceso a npm para instalar las dependencias.

## Instalación desde un clon limpio

~~~powershell
git clone https://github.com/KROMA-networking/IA-FeriaAndina.git
Set-Location IA-FeriaAndina
git switch modulo5-automatizacion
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
$basePrueba = 'feria_andina_m5_test'
$baseDemo = 'feria_andina_m5_demo'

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

Se esperan 66 pruebas de API y 6 de web, sin omisiones. El script integracion exige PGDATABASE con sufijo _test y genera api/coverage/index.html. El lint detecta any explícito y debugger recorriendo el árbol sintáctico de TypeScript y ejecuta el chequeo de tipos.

## Levantar la demo

En la misma terminal, configurar la base demo recién creada. Ejecutar datos-prueba.sql una sola vez sobre esa base vacía. Mantener PGCLIENTENCODING=UTF8 al importar para preservar acentos y eñes de los archivos SQL.

~~~powershell
$env:PGDATABASE = $baseDemo
& "$pgbin\psql.exe" -v ON_ERROR_STOP=1 -f api/sql/schema.sql
& "$pgbin\psql.exe" -v ON_ERROR_STOP=1 -f api/sql/datos-prueba.sql
npm.cmd run dev --prefix api
~~~

En otra terminal desde la raíz:

~~~powershell
npm.cmd run dev --prefix web
~~~

Abrir la dirección que imprime Vite. El backend escucha en el puerto 3000. Se puede consultar también http://localhost:3000/productos?cooperativaId=1. Finalizar cada servidor con Ctrl+C.

## Mantenimiento

- El contrato HTTP está en docs/openapi.yaml.
- CI ejecuta lint, tests, compilación y cobertura con PostgreSQL efímero por cada PR a main.
- Configurar la protección de main y exigir el check pruebas para bloquear fusiones fallidas.
- La versión M5 todavía no implementa login, gestión de productos ni estados de pedidos. Se trabajan en M6.
- Pagos, seguimiento de envíos, notificaciones y app nativa quedan fuera del MVP.
