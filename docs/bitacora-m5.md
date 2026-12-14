# Bitácora M5 · Feria Andina se verifica sola

## README
Se probó una exportación limpia del código con npm ci. La caché aislada no tenía xtend. La caché local del usuario permitió instalar 249 paquetes de API y 174 de web sin red. Se separó la creación de bases de la carga de ejemplo y se documentó PowerShell 7.1 para MaskInput. El proyecto carecía de .env.example y no cargaba archivos de entorno. Se documentan variables de sesión. Falta comprobar el arranque interactivo en el equipo de destino.

## OpenAPI
El router exige cooperativaId en GET y aplica pagina 1 por omisión. POST recibe tres enteros y devuelve 201, 400, 404 o 409, además del 500 común. La fecha de PostgreSQL se serializa como cadena. El contrato no exige importes del cliente. JSON es sintaxis válida de YAML 1.2.

## PR y versión
[Borrador revisado con /describir-pr](pr-m5.md). La rama local no se publicó. Propuesta 1.0.1 sobre 1.0.0 por el ajuste de configuración compatible. Revisar SemVer si el PR incorpora pedidos por primera vez en una versión publicada.

## Pipeline
- [Rojo local](evidencia/rojo.txt) al invertir la aserción sobre la cabecera en una copia aislada.
- [Verde local](evidencia/verde.txt) al restaurar la prueba. No hay enlaces de Actions ni PR remoto.
- Se comprobó action.yml en [checkout](https://github.com/actions/checkout/blob/v6/action.yml), [setup-node](https://github.com/actions/setup-node/blob/v6/action.yml) y [upload-artifact](https://github.com/actions/upload-artifact/blob/v6/action.yml). La configuración limita permisos a lectura del contenido.
- Quedan pendientes las dos ejecuciones remotas y exigir el check en las reglas de main.

## Automatizaciones
| Tarea | Script o IA | Motivo |
|---|---|---|
| Lint, pruebas y compilación | npm run check | Controles deterministas. Se ejecutó en web. |
| Validar base de prueba y medir cobertura | npm run integracion | Evita informar éxito sin PostgreSQL. |
| Borrador de PR | /describir-pr aplicado por Codex | Sintetiza el diff y separa resultados de riesgos. No se ejecutó en Antigravity. |

La aprobación del cambio y la publicación quedan a cargo del responsable del proyecto.

## Repetición desde un clon local
Se clonó la rama desde un bundle de Git en una carpeta nueva. Con npm ci --offline y la caché del usuario se instalaron ambos proyectos. Las seis pruebas de web, los dos builds y los dos lint pasaron. El worker por procesos de Vitest falló una vez con ERR_IPC_CHANNEL_CLOSED. Con npm run integracion --prefix api -- --pool=threads --no-file-parallelism pasaron las [66 pruebas](evidencia/clon-m5.txt) sobre una base vacía inicializada con schema.sql. La cobertura de este clon fue 89,78 % de líneas. Se midió en un entorno distinto del primer reporte. No se atribuye la diferencia a una causa sin comprobarla.
