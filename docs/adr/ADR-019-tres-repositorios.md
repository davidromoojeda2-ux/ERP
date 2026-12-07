# ADR-019 Tres repositorios en una misma carpeta de trabajo: base con el backend, web y app

| Campo | Valor |
|---|---|
| Estado | **Aceptada** el 2026-12-07 por la persona responsable del proyecto |
| Fecha | 2026-12-07 |
| Requisitos | RNF-15, RNF-24, RNF-29 |
| Relacionados | ADR-002 (Angular), ADR-003 (Kotlin), ADR-013 (Spec Kit), ADR-015 (imágenes construidas en GitHub) |

## Contexto
El plan de orquestación (`docs/03` §2) preveía un solo repositorio. La persona responsable decidió que la web y la app vayan en repositorios distintos.

- `web/` y `mobile/` solo tienen su `CLAUDE.md` y todavía no hay nada en GitHub: separar ahora no obliga a mover código ni historial.
- Las cuatro historias ya planificadas (`specs/001` a `004`) tocan el backend y además la web, la app o ambas. Sus tareas citan rutas como `web/libs/...` y `mobile/feature/...`.
- Los agentes necesitan ver juntos la especificación, los contratos y el código.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| 1. Un solo repositorio | Un cambio de contrato, backend, web y app sale en un solo PR; lo más simple para una persona con agentes | Todos ven todo el código; web y app comparten permisos, CI y versiones | Ninguno; era el plan anterior |
| **2. Tres repositorios, con la web y la app clonadas dentro de la carpeta de la base** | Permisos, CI y versiones propios para la web y la app; las rutas de documentos y tareas no cambian; los agentes ven todo desde una sola carpeta | Una historia deja 2 o 3 PR; hay que cuidar el orden y los worktrees | Medio; se controla con las reglas de abajo |
| 3. Tres repositorios unidos con submódulos de git | La base registra qué commit usa de cada parte | Cada cambio pide un segundo commit en la base; los worktrees de los agentes se complican | Alto para un equipo pequeño |
| 4. Cuatro repositorios, con el backend aparte | Permisos propios para el backend | El contrato y el backend, que cambian juntos, quedarían en PR distintos | Medio, sin beneficio hoy |

## Decisión
Se elige la **opción 2**.

| Repositorio | Carpeta | Contenido |
|---|---|---|
| `techstore` (base) | `D:\Proyecto-ERP` | `docs/`, `specs/`, `contracts/`, `backend/`, `infra/`, `prototipos-v2/`, `tests/`, `tools/`, `.claude/`, `.specify/` |
| `techstore-web` | `web/` | Workspace Angular |
| `techstore-app` | `mobile/` | App Android |

- **La base ignora `web/` y `mobile/`** en su `.gitignore`. Cada una es un clon normal con su propio `.git`.
- **Claude se abre siempre en la carpeta de la base**, donde están los agentes, las skills, los hooks y los documentos.
- **Especificaciones, contratos, prototipos y pruebas E2E viven solo en la base.**
- **Contrato con versión.** Todo cambio en un YAML de `contracts/openapi/` sube su `info.version`. La web y la app guardan en `contrato/` una copia sin editar del YAML que usan y generan su cliente desde ella. Así su CI no necesita acceso a la base.
- **Orden de integración de una historia:** primero la base (contrato y backend) y después la web y la app. El backend mantiene compatible lo que usan la web y la app ya publicadas: las tablets no se actualizan todas a la vez.
- **Misma rama en cada repositorio que toca la historia:** `feat/<id>-<slug>`, con un PR por repositorio, enlazados entre sí.
- **Un worktree por historia con la misma forma que la carpeta principal.** El de la web y el de la app se crean dentro del worktree de la base:
  ```powershell
  git worktree add .claude/worktrees/<id> -b feat/<id>-<slug>
  git -C web worktree add ../.claude/worktrees/<id>/web -b feat/<id>-<slug>
  git -C mobile worktree add ../.claude/worktrees/<id>/mobile -b feat/<id>-<slug>
  ```
- **Para borrarlo, primero la web y la app, y al final la base.** Probado el 2026-12-07: `git worktree remove` sobre el de la base no avisa y borra el trabajo sin guardar de la web que tenga dentro, porque para la base es una carpeta ignorada.
- **Versiones:** cada repositorio lleva sus etiquetas `vX.Y.Z` y su `CHANGELOG.md`. Cada versión del ERP anota en el de la base qué versión de la web y de la app incluye.

## Consecuencias
- **Más fácil:** dar acceso solo a la web o solo a la app; publicar la app a su propio ritmo; un CI más corto en cada repositorio.
- **Más difícil:** una historia que cruza capas deja 2 o 3 PR; la copia del contrato se puede atrasar; las etiquetas, los secretos y la protección de `main` se configuran tres veces.
- **Vigilar:**
  - Que la copia de `contrato/` sea idéntica a una versión publicada en la base.
  - Que las pruebas E2E de la base corran contra staging después de desplegar la web.
- **Pendiente:**
  - Crear los tres repositorios en GitHub, cuando se confirme la cuenta.
  - Ordenar `prototipos-v2/` en `web/`, `app/` y `compartido/`, cuando se integre `feat/mkt-prototipo-mis-leads`.
- **Revisar la decisión** al cerrar el Sprint 4. Si una sola persona sigue llevando las tres partes y los PR enlazados frenan las historias, volver a un solo repositorio.
