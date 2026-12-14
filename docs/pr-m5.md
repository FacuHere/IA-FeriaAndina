# feat: pedidos mayoristas y automatización del desarrollo (v1.1.0)

## Qué cambia

- Incorpora POST /pedidos con descuento mayorista, validación de entradas, transacción y control de stock.
- Agrega pruebas unitarias y de integración de pedidos y catálogo con PostgreSQL real.
- Actualiza Vitest a 5.1.2, elimina la cabecera X-Powered-By y verifica la cobertura.
- Agrega README, OpenAPI, CHANGELOG, scripts de verificación, workflow /describir-pr y CI con PostgreSQL 18 y Node 24.

## Por qué

Completar las funcionalidades compatibles incorporadas desde main (1.0.0), facilitar la instalación reproducible y verificar los cambios antes de fusionarlos.

## Cómo probar

Seguir README.md en un clon limpio, crear bases independientes y configurar PostgreSQL con PGCLIENTENCODING=UTF8.

~~~powershell
npm ci --prefix api
npm ci --prefix web
npm run check --prefix api
npm run check --prefix web
npm run integracion --prefix api
npm audit --prefix api
npm audit --prefix web
~~~

Resultados verificados localmente en el clon de 1.1.0: 66 tests de API y 6 de web aprobados, 92,36 % de cobertura de líneas, lint y compilación correctos y cero vulnerabilidades informadas. Se comprobó el catálogo en el navegador tras corregir la codificación.

## Riesgos

- GET /productos admite enteros seguros de JavaScript fuera del rango INTEGER de PostgreSQL. POST /pedidos sí acota los valores.
- La carga de datos demo se ejecuta una sola vez en una base vacía y requiere UTF-8.
- El backend depende de variables de sesión. La autenticación y autorización por rol están previstas en M6.
- La ejecución remota de CI y la protección de main todavía deben verificarse. No fusionar antes de completar las corridas de fallo y recuperación.
