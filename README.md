# TechStore ERP

ERP omnicanal para una tienda de tecnología en Perú. Esta carpeta reúne tres repositorios (ADR-019): la **base** (esta carpeta), la **web** (`web/`, repositorio `techstore-web`) y la **app** (`mobile/`, repositorio `techstore-app`). La base ignora `web/` y `mobile/`.

Las reglas de trabajo están en [CLAUDE.md](CLAUDE.md) y los comandos del día a día, en [docs/manual-comandos.md](docs/manual-comandos.md).

## Mapa de carpetas

| Carpeta | Qué hay | Lo usa |
|---|---|---|
| [`backend/`](backend/) | Servidor: Spring Boot y Spring Modulith, con sus pruebas unitarias y de integración | Servidor |
| `web/` | ERP web en Angular (repositorio aparte) | Web |
| `mobile/` | App Kotlin para caja, inventario y proyecciones (repositorio aparte) | App |
| [`contracts/`](contracts/) | Contrato entre servidor, web y app: OpenAPI, eventos y ejemplos. En [`contracts/mocks/`](contracts/mocks/), los simuladores y la revisión del contrato | Los tres |
| [`docs/`](docs/) | Especificación, diseño, plan, dirección visual, decisiones (`adr/`), diagramas (`uml/`) y levantamiento de requisitos. Guía en [docs/README.md](docs/README.md) | Todos |
| [`specs/`](specs/) | Una carpeta por historia de Spec Kit (`spec.md`, `plan.md`, `tasks.md`) | Todos |
| [`prototipos-v2/`](prototipos-v2/) | Prototipos de pantallas en HTML: `web/`, `app/` y `compartido/`. El logo y sus variantes, en `compartido/marca/` | Diseño, web y app |
| [`infra/`](infra/) | Entorno y despliegue: Docker en esta PC (`docker-wsl/`), entorno local (`compose/`), ingreso (`keycloak/`) y respaldos (`backup/`) | Los tres |
| [`tests/`](tests/) | Pruebas del sistema completo (`e2e/`), del entorno y la imagen (`infra/`) y de los prototipos (`prototipos/`). Las demás pruebas viven junto a su código | Los tres |
| [`tools/`](tools/) | Herramientas del equipo: índice de documentos (`docs/`), ramas en paralelo (`git/`), avisos de Slack (`notify/`), piezas del logo (`marca/`), diagramas (`plantuml/`, el `.jar` se descarga aparte) y la baja temporal de cuentas (`usuarios/`, se quita en CU-19 US6) | Equipo |

## Lo que se queda en la raíz por convención

| Ruta | De quién es |
|---|---|
| `.claude/` | Agentes, skills, permisos y avisos de Claude Code. `frontend-design` y `webapp-testing` son copias de [anthropics/skills](https://github.com/anthropics/skills) (commit `6e83444`) |
| `.specify/` | Spec Kit: plantillas, scripts y la constitución (`memory/constitution.md`). Se actualiza con `specify`, no a mano |
| `.github/` | Verificación de cada PR (GitHub Actions) |
| `CLAUDE.md`, `CHANGELOG.md`, `.gitignore`, `.gitattributes` | Reglas, registro de versiones y configuración de git |

## Dónde va lo nuevo

- Código del servidor: `backend/`. Pantallas: `web/`. App: `mobile/`.
- Un endpoint, campo o evento: primero en `contracts/`.
- Una historia: `specs/<NNN>-<id>-<slug>/`. Un prototipo: `prototipos-v2/web/` o `prototipos-v2/app/`.
- Algo del entorno local, del despliegue o de Keycloak: `infra/`.
- Una prueba que cruza servidor y web: `tests/e2e/`.
- Un script que ayuda al equipo y no es del producto: `tools/`.
