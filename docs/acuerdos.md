# Acuerdos de trabajo remoto · Feria Andina

Fecha: 15/12/2026 · Revisión posterior a la retrospectiva del proyecto integrador

## Modalidad

Proyecto realizado individualmente con autorización del mentor. Los siguientes acuerdos se plantean para una futura colaboración remota y, mientras tanto, se aplican como reglas de trabajo individual. No representan una disponibilidad confirmada de otras personas ni una revisión humana realizada por un equipo.

## Horarios y respuestas

- Franja propuesta de superposición: lunes a viernes de 19:00 a 20:00 (Argentina, UTC-3), a confirmar con los integrantes si se incorpora un equipo. En la modalidad actual se reserva para planificar, revisar avances o resolver bloqueos.
- Consultas no urgentes: responder o dejar una actualización dentro de un día hábil.
- Bloqueos que impidan avanzar: dejar un mensaje en el canal de coordinación durante la jornada de trabajo y registrar el problema en el issue. Si hace falta, acordar una llamada durante la franja compartida.
- Review de PR: máximo un día hábil desde que está listo para revisión. En el trabajo individual, autorrevisar el diff antes de fusionar, con asistencia de IA si es útil; la IA no sustituye la responsabilidad del desarrollador.

## Canales

| Canal | Uso |
|---|---|
| GitHub Issues | Requisitos, errores, criterios de aceptación, bloqueos y decisiones de cada tarea. |
| GitHub Projects | Estado y prioridad: Todo, In Progress, In Review y Done. Actualizar al cambiar de estado. |
| Pull requests | Descripción del cambio, motivo, forma de probarlo, revisión y enlace al issue cuando corresponda. |
| Chat de coordinación (a acordar si hay equipo) | Consultas breves, avisos y coordinación de horarios. Las decisiones que afecten el proyecto se registran también en el repositorio. |
| Llamada o videollamada | Resolver dudas complejas o conflictos y comunicar cambios importantes. Registrar los acuerdos después. |
| Documentación del repositorio | Decisiones, acuerdos, guías reproducibles y evidencia técnica, sin credenciales ni información privada. |

## Definición de terminado (DoD)

Una tarea se considera terminada cuando:

- El alcance y los criterios de aceptación están definidos en el issue correspondiente, si es un cambio funcional.
- Se verificaron dichos criterios con datos de prueba.
- Las comprobaciones aplicables de lint, tests y build están en verde; no se fusiona si falla el control obligatorio de GitHub Actions.
- Se revisó el diff y se actualizó la documentación cuando corresponde, sin introducir secretos ni datos personales.
- Los cambios funcionales se integraron a main mediante un PR vinculado al issue; el estado del tablero refleja la integración.
- Si afecta a la experiencia de la cooperativa, se documentó el impacto en lenguaje claro. Para una entrega exclusivamente documental, verificar enlaces y contenido antes del merge.

## Cambios propuestos tras la retro

Además de los acuerdos ya previstos en [plan.md](plan.md), se incorporan tres prácticas para el próximo sprint: lista de comprobación previa a la demo, issue y seguimiento desde el inicio de cada cambio, y registro de tiempos reales e interrupciones por tarea. Los responsables y momentos de revisión se detallan en [retro-sprint.md](retro-sprint.md).

Revisar los acuerdos al finalizar el siguiente sprint y ajustar horarios o tiempos de respuesta según la disponibilidad real.
