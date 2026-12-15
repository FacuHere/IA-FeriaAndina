# Bitácora M7 · Antes y después

## Issue ([#10](https://github.com/KROMA-networking/IA-FeriaAndina/issues/10))

- Mi reporte inicial, durante la prueba móvil: «con valle me aparece este mensaje al entrar / con puna no vi nada».
- Apoyo de IA para la revisión: «Revisá este issue como si lo tuvieras que resolver vos. Marcá qué falta para poder reproducirlo y qué frases son ambiguas. No lo reescribas: devolveme una lista de preguntas».
- Preguntas que surgieron en la revisión: ¿en qué pantalla y después de qué acción ocurrió? ¿Cuál era el mensaje exacto? ¿Los datos volvieron después de Actualizar? ¿Qué se espera si vuelve a suceder?
- Mi aclaración: «fue algo momentaneo el mensaje de error que al actualizar todo volvio a la normalidad corriendo correctamente todos los usuarios tanto valle como puna y comprador».
- Qué sumé: contexto de la prueba móvil, rol, pasos observados, mensaje Unexpected end of JSON input, recuperación con Actualizar, comportamiento esperado y cuatro criterios de aceptación. Se distinguió el fallo observado de su reproducción artificial mediante una respuesta HTTP 502 vacía en el test.
- Qué descarté y por qué: describir el error como permanente, afirmar que el usuario Valle no podía entrar o atribuir definitivamente la causa al servidor. La experiencia real mostró recuperación y no se verificó el estado HTTP del fallo original.
- Versión final: issue #10 publicado. Las plantillas correspondientes se incorporaron con [PR #9](https://github.com/KROMA-networking/IA-FeriaAndina/pull/9).

## PR ([#11](https://github.com/KROMA-networking/IA-FeriaAndina/pull/11))

- Qué cambia: captura errores de conexión o de lectura de una respuesta vacía y muestra avisos en español. Actualizar limpia el aviso anterior y vuelve a solicitar el catálogo.
- Qué tuve que aclarar para que se entienda sin mí: qué se observó realmente, por qué afecta la experiencia del usuario y cómo reproducir de forma controlada una respuesta vacía, sin depender de que vuelva a ocurrir espontáneamente.
- Verificación: el nuevo test de App.test.tsx falló antes del cambio (1 fallo, 1 aprobado en ese archivo). Después, npm run check --prefix web aprobó los 8 tests, lint y compilación. Se confirmó la ejecución en el entorno del estudiante.
- El cambio técnico toca únicamente App.tsx y App.test.tsx. La bitácora documenta el mismo propósito. Closes #10 vincula el issue.

## Mensaje a Rosa

### Borrador de partida (explicación del estudiante)

«si me parece poner al respecto ya que fue algo momentaneo el mensaje de error que al actualizar todo volvio a la normalidad corriendo correctamente todos los usuarios tanto valle como puna y comprador».

Esta fue mi explicación al confirmar el alcance del issue, no un mensaje enviado a Rosa.

### Prompt de revisión

Marcá palabras técnicas y frases confusas de esta explicación para Rosa. Conservá el hecho de que el fallo fue momentáneo y se recuperó con Actualizar. No agregues promesas ni plazos. Señalá qué necesita saber una cooperativa.

### Revisión

- «Mensaje de error» es demasiado genérico. Conviene decir qué verá y qué puede hacer.
- «Corriendo correctamente» es lenguaje de desarrollo; se puede expresar como «la información volvió a aparecer».
- Los nombres de las cuentas de prueba Valle, Puna y comprador no son necesarios para explicar el beneficio a Rosa.
- No afirmar que la mejora elimina todas las interrupciones. La corrección mejora los avisos y el reintento, no garantiza disponibilidad permanente.
- Aclarar que no debe volver a cargar sus productos y que verá la mejora cuando se incorpore la actualización, sin indicar una fecha que no se acordó.

### Versión final para revisar antes de entregar

Hola, Rosa. Cuando el catálogo tenga dificultades para cargar, vas a ver un aviso claro en español y podrás intentar cargarlo de nuevo con el botón Actualizar. No necesitás volver a cargar tus productos ni cambiar tus datos. Vas a ver esta mejora cuando se incorpore la actualización de Feria Andina.

### Criterio editorial

Se conserva el sentido de la explicación original: hubo un fallo temporal y se pudo recuperar la información. Se aceptó simplificar el lenguaje y explicar la acción concreta. Se descartó prometer que el problema no puede repetirse. La versión final tiene menos de 120 palabras y no comunica fechas de despliegue no acordadas.
