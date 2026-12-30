# TechStore, reglas para agentes

ERP omnicanal para una tienda de tecnología en Perú. Fase 1: sistema interno (ERP web Angular, app Kotlin para POS, inventario y proyecciones, backend Spring Boot + Spring Modulith). El e-commerce viene después.

Mapa de carpetas y dónde va cada cosa nueva: [README.md](README.md).

## Documentos que mandan
- `docs/01-especificacion-tecnica.md`: requisitos (RF, RNF), casos de uso (CU), reglas (RN), calendario.
- `docs/02-diseno-sistema.md`: módulos, eventos, datos, seguridad, offline, ADRs.
- `docs/03-plan-orquestacion.md`: streams, agentes, skills, definición de historia lista para agente.
- `docs/04-direccion-visual-v2.md` y `prototipos-v2/`: diseño visual y prototipos (enlaces Figma en `docs/README.md`). Todo prototipo nuevo va en `prototipos-v2/web/` (ERP web) o `prototipos-v2/app/` (app y caja); lo común, en `compartido/`. Nunca suelto en `prototipos-v2/`.
- `docs/uml/`: diagramas PlantUML; regenera el SVG al editar uno.
- **Lectura por índice:** no leas `docs/01` a `04` completos. Busca el ID con Grep en `docs/indice-spec.md` (o usa su mapa de secciones) y lee solo ese rango de líneas. Leer un documento entero solo vale para auditar su coherencia. Si cambias `docs/01` a `04` o `docs/adr/`, regenera el índice con `python tools/docs/generar_indice.py` en el mismo commit.

## Tres repositorios en una carpeta (ADR-019)
- Base `techstore` (esta carpeta): documentos, specs, contratos, backend, infraestructura, prototipos y agentes. `web/` es el repositorio `techstore-web` y `mobile/` es `techstore-app`; la base los ignora.
- Abre Claude siempre en la carpeta de la base. Los commits de la web y la app se hacen con `git -C web ...` y `git -C mobile ...`.
- Orden: primero se integra la base (contrato y backend); después la web y la app. Misma rama `feat/<historia>` y un PR por repositorio.
- La web y la app generan su cliente desde su copia `contrato/`, que nunca se edita a mano.

## Agentes (`.claude/agents/`) y skills (`.claude/skills/`)
| Necesidad | Agente | Skills |
|---|---|---|
| Levantar requisitos (cuestionarios, entrevistas, talleres), revisar y normalizar la coherencia de los documentos | `analista-requisitos` | `levantar-requisitos`, `revisar-consistencia` |
| Arquitectura de un proyecto o fase, decisión técnica, módulo nuevo, dividir trabajo | `arquitecto` | `disenar-arquitectura`, `adr`, `dominio-techstore` |
| Modelo de dominio y de datos, eventos, estados, secuencias y UML | `disenador-sistema` | `modelar-sistema`, `revisar-consistencia` |
| Historia con criterios Gherkin | `spec-writer` | `dominio-techstore` |
| Contrato OpenAPI o evento | `contract-designer` | `endpoint` |
| Backend | `backend-implementer` | `nuevo-modulo`, `nuevo-caso-uso`, `endpoint` |
| Web Angular | `angular-implementer` | `pantalla-crud`, `frontend-design`, `webapp-testing` |
| App Kotlin | `android-implementer` | `feature-android` |
| Pruebas y bugs | `qa-engineer` | `webapp-testing` |
| Revisión de código | `reviewer` | `dominio-techstore` |
| Revisión de seguridad | `security-reviewer` | `dominio-techstore` |
| Infraestructura y CI/CD | `devops-agent` | `dominio-techstore` |
| Prototipos y Figma | `ux-designer` | `frontend-design`, `design:design-critique`, `design:ux-copy`, `design:accessibility-review`, `webapp-testing` |
Una historia de punta a punta: `/historia <id>`.

**Skills obligatorias.** Cada tarea se hace con las skills de su agente: las de su fila y las del campo `skills:` de su archivo.
- Ábrelas antes de empezar, también si haces el trabajo sin lanzar al agente (herramienta `Skill`).
- Ábrelas de nuevo en cada tarea y cada vez que rehagas algo: haberlas abierto antes en la sesión no cuenta.
- Usa las que tocan a lo que vas a hacer; si dejas una fuera, di por qué.
- Al entregar, di qué skills usaste.

## Desarrollo guiado por especificaciones (Spec Kit)
- Rige la constitución `.specify/memory/constitution.md` (ADR-013). Ningún comportamiento se implementa sin `specs/<NNN>-<id>-<slug>/spec.md` aprobado por una persona.
- Flujo: `/speckit-specify` (con `-ShortName <id>-<slug>`) → aprobación humana → `/speckit-plan` → `/speckit-tasks` → `/speckit-analyze` → `/speckit-implement` dentro de `/historia`. Opcionales: `/speckit-clarify`, `/speckit-checklist`.
- Si el comportamiento debe cambiar, primero cambia `spec.md` y después el código. Cada escenario lleva su ID y su prueba.
- Spec Kit v1.4.7 se ejecuta con `specify` (en `%USERPROFILE%\.local\bin`); no edites `.specify/scripts` ni `.claude/skills/speckit-*` a mano: se actualizan con `specify`.

## Reglas que no se negocian
- Contrato primero: nada de endpoints o campos que no estén en `contracts/`.
- Límites de módulo: solo API pública o eventos; el dominio no depende de Spring ni JPA.
- Dinero con `BigDecimal`/`Money`, IGV 18 % incluido en el precio, zona `America/Lima`.
- Permiso en la capa de aplicación, filtro por sucursal, auditoría en acciones sensibles, idempotencia en lo reintentable.
- Validación en dos capas (RNF-29, `docs/02` §11.2): la web y la app validan para avisar al instante; el servidor revalida todo, también lo sincronizado, y responde `422` con errores por campo. Las reglas de forma salen del contrato; ninguna regla existe solo en el cliente.
- Cada perfil ve solo los módulos y acciones que el Administrador le asigna (CU-19, ADR-014): todo caso de uso declara su permiso `recurso:acción` del catálogo de su módulo; la interfaz oculta lo no permitido y el servidor decide. Nunca compares nombres de perfil en el código.
- Vistas con componentes reutilizables: `ui` en la web y `:core:designsystem` en la app, solo con tokens v2; lo repetido pasa a la librería. Buenas prácticas y puertas de calidad de RNF-24 (`docs/02` §11.1).
- Cada venta exige la autenticación de cada vendedor atribuido (RF-SEC-13); el PIN nunca se dicta por voz ni se guarda en claro.
- La app es offline-first: lee de Room y escribe operaciones sincronizables.
- Un agente por conjunto de archivos; cada uno en su rama `feat/<historia>`. A `main` nada entra sin aprobación humana; a `develop`, solo lo que toca rutas críticas (`.github/CODEOWNERS`, ADR-026).
- Secretos fuera del repo; no leas ni copies archivos `.env` reales.

## Trabajo en paralelo
- La carpeta principal se queda en `develop` y solo sirve para coordinar. Todo cambio, también de documentos, va en su worktree: `git worktree add .claude/worktrees/<id> -b <rama> develop`.
- Antes de empezar y antes de cada PR ejecuta `python tools/git/revisar_paralelo.py`: muestra las ramas abiertas, los archivos que cambian dos a la vez y el siguiente número libre de `specs/`. Usa ese número en `/speckit-specify`, que solo mira su propia carpeta.
- Si otra rama ya cambia un archivo que necesitas, detente y pregunta. Van en una sola rama a la vez: `contracts/`, cada módulo, los archivos de dependencias y la misma sección de `docs/01` a `04`.
- `CHANGELOG.md` se une solo: agrega tu línea al final del trabajo y no edites las de otra rama. `docs/indice-spec.md` se regenera, no se une a mano.
- Migraciones con fecha y hora (`V<yyyyMMddHHmm>__...`), porque el historial de Flyway es uno solo. Si otra más nueva entró antes, renombra la tuya antes de integrar.
- Máximo dos historias y dos suites con base de datos a la vez. Usa puertos libres y no cierres procesos ni contenedores de otra sesión.
- No uses `git stash`: todos los worktrees comparten la misma pila. Guarda con un commit en tu rama.
- Se integra de una en una. Después, cada rama abierta hace `git merge develop` y repite sus pruebas.

## Versionado, CI/CD y avisos
- **Todo va versionado en git.** Estas reglas valen en los tres repositorios.
- **Flujo con `develop` (ADR-025).**
  - Ramas `feat/<historia>`, `fix/<id>`, `chore/<tema>` desde `develop`; cada una entra a `develop` por PR con `verificar` en verde. Si no toca rutas críticas se integra sola (`gh pr merge --auto`, ADR-026); si toca alguna (`.github/`, `contracts/`, `infra/`, la seguridad del backend, `CLAUDE.md`, la constitución, `docs/adr/`; lista en `.github/CODEOWNERS`), necesita además la aprobación del dueño.
  - En cada versión, un PR de `develop` a `main` y la etiqueta `vX.Y.Z` en `main`.
  - Arreglo urgente de lo ya publicado: `fix/<id>` desde `main`, PR a `main` y después PR de `main` a `develop`. Tras cada versión también se trae `main` a `develop` por PR.
  - `develop` y `main` protegidas: solo reciben PR con `verificar` en verde; `main` siempre con aprobación de una persona y `develop` con la del dueño del código cuando hay rutas críticas.
- **Rama integrada en `develop`, rama eliminada.** En cuanto una rama entra en `develop` (o en `main`, si era un arreglo urgente):
  - Borra la rama local y la remota (`git push origin --delete <rama>`, o el borrado automático de GitHub).
  - Borra también su worktree, si tiene uno. Si dentro hay worktrees de `web/` o `mobile/`, bórralos antes: al quitar el de la base, git elimina sin avisar lo que tengan sin guardar.
  - Antes de borrar, comprueba que está integrada con `git merge-base --is-ancestor <rama> develop`. Si su trabajo vive en otra rama, primero fusiónala ahí.
  - No borres nunca una rama con commits que no estén en `develop`, en `main` ni en otra rama sin preguntarle a una persona.
- Versiones con SemVer y etiquetas `vX.Y.Z`; cada versión agrega su entrada en `CHANGELOG.md`.
- **Commits atómicos.** Un commit = un cambio lógico que compila y pasa sus pruebas; no mezcles refactor, formato y funcionalidad. Mensajes con Conventional Commits (`feat(sales): ...`, `fix(sync): ...`, `docs: ...`, `test: ...`, `chore: ...`) e id de historia cuando exista. Un PR por historia; si crece, divídelo.
- **CI/CD: máximo dos intentos.** Si un pipeline falla, haz como mucho dos intentos en total (el original y una corrección o reintento justificado). Si el segundo también falla: detente, no reintentes en bucle, deja el diagnóstico en el PR y avisa en Slack para que decida una persona. Nunca desactives pruebas ni verificaciones para que pase.
- **Avisos siempre por Slack**, estés o no conectado, al canal privado `#techstore-avisos` (ID `C0CP39JN1CM`): fin de una tarea o historia, bloqueo o pregunta pendiente, PR listo para revisar, CI fallido tras el segundo intento, despliegue hecho o fallido. Los hooks `Notification` y `Stop` de `.claude/settings.json` ya avisan con `tools/notify/slack-notify.ps1`; para un aviso propio: `powershell -NoProfile -File tools/notify/slack-notify.ps1 -Text "..."` (o `slack_send_message` al canal). Mensajes cortos, sin secretos, tokens ni datos personales.
- **Resumen de sprint:** cada cierre de sprint (viernes, cada dos semanas desde el 15/01/2027) la tarea programada de Windows "TechStore - resumen de sprint" ejecuta `tools/notify/resumen-sprint.ps1`: objetivo del sprint, commits por tipo, versiones etiquetadas, destacados y objetivo del siguiente. Para verlo sin enviar: `-DryRun`; para un sprint concreto: `-Sprint <n>`.

## Definición de terminado
- `spec.md`, `plan.md` y `tasks.md` de la historia al día y todas las tareas marcadas.
- Cada tarea se marca `[X]` en `tasks.md` en el mismo PR que la termina, sin esperar al cierre de la historia; si necesita la aprobación de una persona, al recibirla.
- Criterios Gherkin cubiertos por pruebas que pasan; comandos ejecutados y su salida en el PR.
- Backend: `mvn test` (o `mvn verify` con puertas de calidad) y verificación de módulos. Web: `pnpm lint`, `pnpm test`. App: `./gradlew testDebugUnitTest ktlintCheck detekt`.
- Si se tocaron pantallas: `python tests/prototipos/verificar_prototipos.py` o la prueba de navegador equivalente.
- Documentación y diagramas actualizados cuando cambia el comportamiento o el diseño; `python tools/docs/generar_indice.py --check` en verde.
- Historia en commits atómicos con Conventional Commits, CI en verde (máximo dos intentos) y aviso enviado a `#techstore-avisos`.

## Versiones y paquetes
- Tecnologías: la última LTS si existe; si no, una versión estable con soporte que cubra la salida a producción (`docs/02` §11.1).
- Node: solo pnpm (ADR-021), nunca `npm install`. La web usa SCSS con los tokens v2, y Angular CDK solo dentro de `ui`; sin Angular Material ni Tailwind (ADR-020).

## Entorno local
Windows con PowerShell y Git Bash; usa `gradlew.bat` si `./gradlew` no corre en `mobile/` y `mvn` para `backend/`. Git está en `D:\dev\git` (si `git` no aparece en el PATH de la sesión, usa `D:\dev\git\cmd\git.exe`). El backend usa el JDK 25 (Temurin) de `D:\dev\jdk\temurin-25`; `D:\dev\jdk\use-jdk.ps1 -Version 25` lo activa en la sesión y en `JAVA_HOME`. El webhook de Slack va en la variable de usuario `TECHSTORE_SLACK_WEBHOOK_URL`, nunca en el repo. Pruebas de navegador: `pip install playwright` y `playwright install chromium`.
