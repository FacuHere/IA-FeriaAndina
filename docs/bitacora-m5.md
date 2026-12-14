# Bitácora M5 · Feria Andina se verifica sola

## README
Se probó una exportación limpia del código con npm ci. La caché aislada no tenía xtend. La caché local del usuario permitió instalar 249 paquetes de API y 174 de web sin red. Se separó la creación de bases de la carga de ejemplo y se documentó PowerShell 7.1 para MaskInput. El proyecto carecía de .env.example y no cargaba archivos de entorno. Se documentan variables de sesión. El arranque interactivo se verificó en el clon de la versión 1.1.0, como se detalla más abajo.

## OpenAPI
El router exige cooperativaId en GET y aplica pagina 1 por omisión. POST recibe tres enteros y devuelve 201, 400, 404 o 409, además del 500 común. La fecha de PostgreSQL se serializa como cadena. El contrato no exige importes del cliente. JSON es sintaxis válida de YAML 1.2.

## PR y versión
[Borrador revisado con /describir-pr](pr-m5.md). Se publicó la rama y se abrió el [PR #2 hacia main](https://github.com/KROMA-networking/IA-FeriaAndina/pull/2). Versión 1.1.0 sobre main (1.0.0). El PR incorpora una funcionalidad compatible, POST /pedidos, además de cambios de calidad y automatización. Se actualizó el número de versión de ambos paquetes, sus locks y el contrato OpenAPI. No se publicó una etiqueta.

## Pipeline
- [Rojo local](evidencia/rojo.txt) al invertir la aserción sobre la cabecera en una copia aislada.
- [Verde local](evidencia/verde.txt) al restaurar la prueba. Estos archivos conservan el ensayo local anterior a las pruebas remotas.
- Se comprobó action.yml en [checkout](https://github.com/actions/checkout/blob/v6/action.yml), [setup-node](https://github.com/actions/setup-node/blob/v6/action.yml) y [upload-artifact](https://github.com/actions/upload-artifact/blob/v6/action.yml). La configuración limita permisos a lectura del contenido.
- [Primera corrida en verde](https://github.com/KROMA-networking/IA-FeriaAndina/actions/runs/49412845111).
- [Corrida en rojo](https://github.com/KROMA-networking/IA-FeriaAndina/actions/runs/49413786660) (commit a2c4b50). Se eliminó temporalmente .not de la aserción sobre x-powered-by en api/src/app.test.ts. El job pruebas falló en npm run integracion --prefix api e impidió ejecutar las etapas posteriores.
- [Corrida en verde](https://github.com/KROMA-networking/IA-FeriaAndina/actions/runs/49414070818) (commit 57327fb). Se revirtió el cambio intencional. Las etapas de instalación, esquema, lint, tests, builds y publicación de cobertura finalizaron correctamente.
- Se creó la protección de main. Exige Pull Request y el check pruebas de GitHub Actions, sin omitir las reglas como administrador. No se exigen aprobaciones de terceros porque el repo es individual.

## Automatizaciones
| Tarea | Script o IA | Motivo |
|---|---|---|
| Lint, pruebas y compilación | npm run check | Controles deterministas. Se ejecutó en API y web. |
| Validar base de prueba y medir cobertura | npm run integracion | Evita informar éxito sin PostgreSQL. |
| Borrador de PR | /describir-pr en Antigravity | El agente comparó modulo5-automatizacion (788c7f5) con main (349d5df). |

Se decidió no automatizar la aprobación de funcionalidades ni la publicación de versiones. El pipeline verifica requisitos técnicos, mientras el responsable evalúa los riesgos y decide cuándo fusionar.

## Repetición desde un clon local
Se clonó la rama desde un bundle de Git en una carpeta nueva. Con npm ci --offline y la caché del usuario se instalaron ambos proyectos. Las seis pruebas de web, los dos builds y los dos lint pasaron. El worker por procesos de Vitest falló una vez con ERR_IPC_CHANNEL_CLOSED. Con npm run integracion --prefix api -- --pool=threads --no-file-parallelism pasaron las [66 pruebas](evidencia/clon-m5.txt) sobre una base vacía inicializada con schema.sql. La cobertura de este clon fue 89,78 % de líneas. Se midió en un entorno distinto del primer reporte. No se atribuye la diferencia a una causa sin comprobarla.

## Revisión después de integrar M4 definitivo

- Se conservaron Vitest 5.1.2 y api/vitest.config.ts. En la terminal del estudiante, check pasó en API y web con compilaciones correctas y 72 pruebas aprobadas. Integracion ejecutó 66 pruebas de API con PostgreSQL y 92,36 % de cobertura de líneas. npm audit informó cero vulnerabilidades en ambos proyectos.
- El README usa Get-Credential y la ruta de PostgreSQL 18 de Windows. Se agregó api/.env.example sin claves reales como referencia de variables de sesión. Se repitió la instalación y el arranque con la versión final desde un clon limpio.
- Al contrastar OpenAPI con el código de GET /productos, se precisó el rango de enteros seguros que acepta la validación. El límite de INTEGER de PostgreSQL es un riesgo conocido documentado; POST /pedidos sí limita los tres campos al rango de la base.
- Se ejecutó el workflow /describir-pr en Antigravity. El agente informó 20 commits y 37 archivos modificados en el estado revisado. Se contrastó el diff y se precisó que integracion es un script de la API, mientras que lint y check existen en ambos proyectos. Se resumió la descripción en docs/pr-m5.md y se agregaron los resultados observados en el clon limpio. Se abrió el PR #2 y se registraron las corridas reales arriba.

## Verificación definitiva del README (1.1.0)

- Se clonó el commit a1a3d26 de la rama modulo5-automatizacion en una carpeta temporal nueva. npm ci instaló 172 paquetes de API y 156 de web. Se obtuvieron 0 vulnerabilidades en ambas instalaciones.
- Se crearon feria_andina_m5_test y feria_andina_m5_demo en PostgreSQL 18, con el esquema SQL del repositorio. Se ejecutaron los dos comandos check y el script integracion. Pasaron 66 tests de API y 6 de web, lint y ambos builds. Cobertura de líneas 92,36 %, ramas 91,07 %, funciones 93,33 %.
- Qué falló al seguir el README en limpio. Al cargar los 30 productos de ejemplo, la web mostraba nombres como orgÃ¡nica, cardÃ³n y OrÃ©gano. El primer README no fijaba la codificación de cliente de psql.
- Qué corregí. Se estableció PGCLIENTENCODING=UTF8 y se repitió la carga en una base nueva feria_andina_m5_demo_utf8. El catálogo en localhost:5173 mostró correctamente orgánica, cardón, Orégano y muña muña. Se agregó esta variable al README y al archivo de ejemplo. Se conservaron las bases anteriores.

## Verificación antes de entregar

- El workflow de CI usa permisos contents: read. La contraseña fija del servicio PostgreSQL efímero es exclusiva de esa ejecución y no corresponde a una cuenta real. El comando de IA no incluye tokens.
- Se mantiene api/.env.example como referencia sin contraseña. No se versionan archivos .env con credenciales.
- La actualización de la codificación del cliente fue un error detectado al seguir el README en limpio. El próximo paso de automatización propuesto es medir la cobertura y revisar dependencias en cada PR. La aprobación de producto y la decisión de publicar deben permanecer bajo criterio humano.
