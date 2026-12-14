# Historial de cambios

Formato [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [SemVer](https://semver.org/lang/es/).

## [Sin publicar]

### Añadido
- Pruebas de integración del catálogo y de configuración HTTP.
- Contrato OpenAPI, verificación en PR y comando /describir-pr.
- Scripts de lint, check e integración con cobertura.

### Seguridad
- Se omite la cabecera X-Powered-By.

Versión propuesta 1.0.1 respecto de los paquetes 1.0.0. La mejora de configuración es compatible y la automatización no amplía la API pública de M5. No se creó una etiqueta.

## M6 · Propuesta 2.0.0 sin publicar

### Añadido
- Gestión de productos, estados de pedidos y ventas mensuales.

### Cambiado
- Las rutas de catálogo y pedidos requieren sesión. El cambio rompe compatibilidad con clientes anónimos.
