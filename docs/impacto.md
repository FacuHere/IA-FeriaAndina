# Impacto de la asistencia con IA

La duración completa de desarrollo de cada funcionalidad no se cronometró. Los intervalos reales que siguen se reconstruyeron de marcas de inicio/fin visibles en terminal y capturas enviadas durante las verificaciones (hora local de Argentina; nombres de captura en UTC convertidos a UTC-3). Incluyen intercambios y espera dentro de esos tramos, por lo que no son tiempo efectivo de programación. Los rangos sin IA son estimaciones retrospectivas orientativas para esas mismas tareas, no mediciones ni estimaciones realizadas antes del trabajo. No se atribuye una cifra causal de horas ahorradas.

| Tarea | Estimado sin IA (hipótesis) | Real con IA (tramo observado) | Errores encontrados | Retrabajo | ¿Valió la pena? |
|---|---|---|---|---|---|
| M4 · Diagnosticar pruebas tras actualizar Vitest | 20–40 min | 15 min 16 s (18:37:32 fallo → 18:52:48 corrida corregida) | 2: tests duplicados en dist, variables PostgreSQL ausentes | 2 ajustes: configuración Vitest y sesión PG | Sí, 66 pruebas aprobadas. |
| M5 · Instalación y verificación de clon limpio | 10–20 min | ≈5 min 22 s (19:24:53 clon → 19:30:14 + 1,27 s cobertura) | 0 fallos en la instalación final; 1 aviso deprecated | 0 reintentos en clon final | Sí, guía reproducible y cobertura. |
| M5 · Corregir caracteres en carga inicial | 10–25 min | ≈7 min 6 s (captura 19:32:02 → 19:39:08) | 1: lectura de SQL UTF-8 con codificación cliente distinta | 1 carga nueva con PGCLIENTENCODING=UTF8 | Sí, el fallo quedó visible y corregido. |
| M6 · Diagnosticar acceso a las tres cuentas | 15–30 min | ≈16 min 57 s (login visible 21:52:16 → Puna accede 22:09:13) | Variables vacías en terminal y clave inferior a 12 caracteres | Reconfiguración de sesión, clave Puna y conexión PG | Sí, aunque hubo que repetir pasos por uso de terminal distinta. |
| M6 · Verificar flujo completo e aislamiento | 10–20 min | ≈9 min 13 s (22:09:13 → 22:18:26) | 0 fallos funcionales observados en el recorrido | 0 correcciones de código durante la prueba | Sí, se comprobaron RF1-RF5 y separación de ventas. |

## Calidad técnica acumulada

- De M5 a M6, de 66 a 68 tests de API y de 6 a 7 tests web. El 92,05 % de líneas de cobertura corresponde a la ejecución local del MVP integrado. Los resultados no demuestran ausencia total de defectos.
- El análisis con IA propuso recomendaciones que se descartaron (refactor de stock, redondeo) o se ajustaron (Vitest, README, tipo Date). Las auditorías finales de los dos proyectos informaron cero vulnerabilidades conocidas.
- No se midió el tiempo total de diseño o implementación de login, ABM, estados ni SQL de ventas. Registrarlo en una siguiente iteración sería necesario para estimar ahorro de desarrollo.

## Conclusión

La asistencia facilitó estructurar las pruebas, detectar causas y documentar decisiones. La verificación limpia evidenció problemas que una lectura estática del README no mostró. La tarea de login exigió reconfiguraciones y no permite afirmar un ahorro exacto. Para un sprint futuro, registrar estimación previa, inicio, revisión y fin de cada issue en el tablero; revisar los errores y el retrabajo antes de declarar una ganancia de productividad.
