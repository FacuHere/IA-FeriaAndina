# Cheatsheet · Feria Andina (una página)

## Cinco pedidos reutilizables

| Prompt / skill | Aplicación en el proyecto |
|---|---|
| nuevo-endpoint | GET /productos y POST /pedidos: contrato, validación, SQL parametrizado, casos 400/404/409/500. [M3](bitacora-m3.md) |
| debug-error | Pedir causa antes de arreglo: test duplicado en dist con Vitest 5, error de conexión y configuración. [M4](bitacora-m4.md) |
| refactor-seguro | Diagnosticar primero y luego extraer helpers de crearPedido, sin alterar transacción. [M4](bitacora-m4.md) |
| /describir-pr | Comparar rama con main; qué, por qué, cómo probar y riesgos. Usado en Antigravity para [PR #2](https://github.com/KROMA-networking/IA-FeriaAndina/pull/2). |
| Revisión crítica de PR | Pedir diff, archivo, problema, severidad y sugerencia sin modificar código; validar cada comentario. [PR #1 / M4](bitacora-m4.md) |

Las tres skills se copiaron antes de M3 y sus procedimientos se aplicaron en las tareas documentadas. No hay registro de invocación nominal de las tres por el agente; sí del workflow /describir-pr.

## Comandos (desde raíz)

- npm ci --prefix api / npm ci --prefix web
- npm run check --prefix api / npm run check --prefix web
- npm run integracion --prefix api (PGDATABASE con sufijo _test; cobertura)
- npm audit --prefix api / npm audit --prefix web
- npm run dev --prefix api / npm run dev --prefix web (terminales separadas; base demo, claves externas, UTF-8)

## Reglas de AGENTS.md

TypeScript estricto sin any; nombres en español; validar parámetros; SQL con $1, $2; 500 genérico; agregar tests de bordes; justificar dependencias; Conventional Commits; nunca leer ni versionar .env. No cambiar tests para forzar verde.

## Errores típicos y cómo detectarlos

- Mock que no comprueba SQL real: ejecutar integración con PostgreSQL.
- Configuración que compila/ejecuta tests duplicados: limitar include a src.
- README correcto en apariencia: clon limpio y carga UTF-8.
- Credenciales o entorno en otra terminal: comprobar longitudes y PGDATABASE sin imprimir claves.
- Cambios sugeridos que rompen stock o seguridad: revisar diff y reproducir casos de error.

## Cuándo no conviene usar IA

Scripts fijos, instalación reproducible, lint y tests se automatizan con npm y CI. La aprobación del PR, decisiones de producto, acceso a secretos y publicación requieren supervisión humana.
