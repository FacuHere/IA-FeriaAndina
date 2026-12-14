# PR local · Automatizar la verificación de Feria Andina

## Qué cambia
Se incorporan el control de calidad de M4, una prueba de catálogo contra PostgreSQL, documentación de instalación, contrato de API y CI con Node 24 y PostgreSQL 18. La rama parte de modulo4-calidad. Frente a main también incluye pedidos y descuentos.

## Por qué
Un test de HTTP con una consulta simulada no verifica el filtrado de PostgreSQL. El nuevo flujo exige base de pruebas y conserva la cobertura.

## Cómo probar
Seguir README en una carpeta nueva. Confirmar 66 pruebas API y seis de web. Comprobar los códigos del contrato con los tests y revisar el artefacto de cobertura.

## Riesgos
La carga demo no es repetible. La instalación requiere acceso a npm. Sin reglas de protección, un resultado rojo no impide por sí solo fusionar. Revisar que el equipo acepte la base de M4 antes de abrir el PR.
