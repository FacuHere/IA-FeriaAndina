# Retro · Sprint del proyecto integrador

Fecha: 15/12/2026 · Formato: Empezar · Dejar · Seguir

## Contexto

Retrospectiva individual del sprint de integración (M6), con autorización del mentor para realizar el proyecto individualmente. Se reconstruye a partir de los commits, las pruebas, los issues y las notas del sprint; no hubo una reunión grupal ni se registró una duración de 45–60 minutos. Las observaciones se refieren a hechos de trabajo, no a personas. La asistencia con IA sirvió para ordenar la documentación, y los compromisos se proponen para revisión y adopción por el responsable del proyecto.

## Empezar

- Comprobar el entorno antes de cada demo. En M6 hubo que resolver un puerto ocupado, levantar el frontend desde el repositorio correcto y revisar las variables de sesión del backend.
- Abrir los issues con criterios de aceptación al iniciar cada tarea y actualizar su estado al terminar cada bloque. El tablero del MVP se consolidó durante el cierre, y cinco historias se integraron juntas en el PR #8.
- Registrar inicio, fin y resultado de cada tarea. El documento de impacto pudo reconstruir intervalos a partir de capturas, pero no medir todo el tiempo efectivo de desarrollo.

## Dejar

- Dejar de iniciar una prueba integral sin verificar qué versión de frontend y backend está ejecutándose.
- Evitar concentrar la planificación y el registro de la evidencia al final del sprint. No esperar a que todo el MVP esté integrado para hacer visibles los avances.
- No atribuir causas no verificadas a los fallos ni presentar estimaciones como mediciones. En la prueba móvil apareció un aviso técnico temporal y el catálogo se recuperó al actualizar; se documentó y abordó posteriormente en el M7.

## Seguir

- Mantener las verificaciones automáticas y manuales: el MVP pasó 68 pruebas de API y 7 de interfaz; se verificaron los tres roles y el recorrido desde el catálogo hasta la venta, con aislamiento entre cooperativas.
- Conservar los PR pequeños cuando el alcance lo permita y exigir CI correcto antes de fusionar a main. El PR #8 integró el MVP y cerró las historias RF1–RF5 mediante sus issues vinculados.
- Mantener la revisión humana de las sugerencias de IA, la documentación de decisiones y las pruebas de regresión. En el M7, la corrección del aviso técnico se abordó con un issue y un PR específicos, y el nuevo test verificó la recuperación del catálogo.

## Acuerdos de acción

Compromisos propuestos para la siguiente iteración, sujetos a la revisión del responsable individual:

| Acuerdo | Responsable | Se revisa |
|---|---|---|
| Antes de iniciar cada demo, verificar rama y versión, puertos, variables requeridas sin exponer sus valores y base de datos de prueba. Registrar el resultado en la bitácora. | Responsable de desarrollo y QA | Antes de la próxima demo y al cierre del siguiente sprint. |
| Crear un issue con criterios de aceptación antes de implementar cada cambio; moverlo a In Progress y vincular el PR que lo resuelve. | Responsable de planificación y desarrollo | Al inicio de cada tarea y al cierre del siguiente sprint: revisar que todos los cambios funcionales tengan issue y PR vinculados. |
| Registrar inicio, fin, interrupciones y resultado de cada tarea, distinguiendo tiempos medidos de estimaciones. | Responsable de documentación | Al finalizar cada tarea y en la siguiente retrospectiva: comprobar que cada tarea cerrada tenga sus tiempos registrados. |

## Evidencia del sprint

- [Plan de trabajo](plan.md)
- [Bitácora M6](bitacora-m6.md)
- [Medición de impacto](impacto.md)
- [PR del MVP #8](https://github.com/KROMA-networking/IA-FeriaAndina/pull/8)
- [Bitácora M7](bitacora-m7.md): seguimiento posterior del hallazgo móvil.
