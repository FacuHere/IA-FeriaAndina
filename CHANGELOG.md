# Changelog

Los cambios relevantes se registran según [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [SemVer](https://semver.org/lang/es/).

## [Sin publicar]

## [1.1.0] - 2026-12-14

### Añadido
- Creación de pedidos con descuento del 10 % desde diez unidades y control transaccional de stock.
- Pruebas de integración de pedidos y paginación del catálogo con PostgreSQL.
- README, contrato OpenAPI y flujo de integración continua.
- Scripts de lint, check y cobertura, y comando de IA /describir-pr.

### Corregido
- Validación de enteros fuera del rango de PostgreSQL en POST /pedidos.
- Selección exclusiva de pruebas TypeScript de src con Vitest 5.

### Seguridad
- Desactivada la identificación de Express en las respuestas.
- Actualizadas las dependencias vulnerables de testing. Ambas auditorías quedaron en cero.

La versión 1.1.0 corresponde a las funcionalidades compatibles agregadas respecto de main (1.0.0). Se prepara la versión localmente; aún no se publicó un tag ni una release.
