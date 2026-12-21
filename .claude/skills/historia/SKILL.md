---
name: historia
description: Lleva una historia de usuario de TechStore de principio a fin - lee su carpeta specs/ (y el issue, si existe), verifica que esté lista para agente, crea rama y worktree, elige el agente y la skill según el área, implementa con pruebas, revisa y prepara el PR sin fusionarlo. Úsala cuando pidan trabajar una historia o issue concreto (por ejemplo /historia cu-17 o /historia 142).
argument-hint: <id-de-historia o número de issue>
disable-model-invocation: true
---

# /historia

Argumento: id de la historia (`cu-17`) o número del issue (`$ARGUMENTS`). La fuente de verdad es `specs/<NNN>-<id>-<slug>/`; el issue de GitHub, cuando exista, solo resume y enlaza (ADR-013).

## 1. Leer y validar
1. Si hay repositorio en GitHub, `gh issue view <id> --comments`; si no, la carpeta de la historia. Entre ambos debe haber: historia, contexto (módulo, contrato, diagramas, RF), criterios Gherkin, fuera de alcance y checklist técnico (plantilla de §4 de `docs/03-plan-orquestacion.md`).
2. Etiqueta `human-only`: no implementes; resume lo que falta decidir y detente. `pair`: propone y deja el PR en borrador.
3. Si falta algo o toca más de un módulo o más de ~400 líneas, propone cómo dividirla (agente `spec-writer`) y detente.
4. Busca `specs/*-<id>-*/`. Si la necesidad no está clara o faltan datos del negocio, pide primero el levantamiento a `analista-requisitos` (`/levantar-requisitos`). Sin `spec.md`, crea la especificación con `/speckit-specify` (agente `spec-writer`), avisa en Slack que está lista para aprobar y **detente hasta que una persona la apruebe**.

## 2. Preparar
- Rama `feat/<id>-<slug>` (la misma del nombre de la carpeta de `specs/`) en un worktree propio, creada desde `develop` (ADR-025). Nunca trabajes en `develop` ni en `main`.
- Tres repositorios (ADR-019): crea el worktree de la base y, solo si la historia los toca, los de la web y la app dentro de él, con la misma rama. Así las rutas de `tasks.md` no cambian.
  ```powershell
  git worktree add .claude/worktrees/<id> -b feat/<id>-<slug>
  git -C web worktree add ../.claude/worktrees/<id>/web -b feat/<id>-<slug>
  git -C mobile worktree add ../.claude/worktrees/<id>/mobile -b feat/<id>-<slug>
  ```
- Ejecuta `python tools/git/revisar_paralelo.py`. Si otra rama abierta ya cambia el mismo módulo o los mismos archivos, detente y pregunta (un agente por conjunto de archivos).
- Con la especificación aprobada: `/speckit-plan` (agentes `arquitecto`, `disenador-sistema` para `data-model.md` y diagramas, y `contract-designer`), `/speckit-tasks` y `/speckit-analyze`. Corrige toda contradicción antes de implementar.

## 3. Implementar según el área
| Área | Agente | Skill |
|---|---|---|
| Contrato OpenAPI o evento | `contract-designer` | `endpoint` |
| Módulo backend nuevo | `backend-implementer` | `nuevo-modulo` |
| Caso de uso backend | `backend-implementer` | `nuevo-caso-uso` |
| Pantalla web | `angular-implementer` | `pantalla-crud` |
| App Kotlin | `android-implementer` | `feature-android` |
| Infraestructura o CI | `devops-agent` | — |
El contrato va primero; backend, web y app pueden avanzar en paralelo contra mocks.
Ejecuta las tareas con `/speckit-implement` en el orden de `tasks.md`, marcando cada una al terminarla. Si una tarea obliga a cambiar el comportamiento, detente y actualiza primero `spec.md`.

## 4. Verificar
- Agente `qa-engineer`: completa pruebas faltantes, ejecuta E2E y capturas.
- Si la historia cambió documentos o diagramas, `/revisar-consistencia` sobre lo tocado.
- Agente `reviewer` y, si toca autenticación, permisos, PIN, firma o datos personales, `security-reviewer`.
- Corrige los hallazgos importantes antes de abrir el PR.

## 5. Commits
- Cada cambio se confirma en su repositorio: `git -C web ...` y `git -C mobile ...` para la web y la app; `tasks.md` y lo demás, en la base.
- Commits atómicos mientras avanzas: un cambio lógico por commit, que compila y pasa sus pruebas. No mezcles refactor, formato y funcionalidad.
- Conventional Commits con el id: `feat(sales): exigir verificación del vendedor (CU-17)`, `test(sales): ...`, `docs: ...`.

## 6. PR y CI
- Antes del PR, que va a `develop`: `git merge develop`, repite las pruebas y ejecuta `python tools/git/revisar_paralelo.py`. Agrega ahí tu línea de `CHANGELOG.md`.
- `gh pr create --draft` (si aún no hay remoto, deja la rama lista y avisa) con: carpeta de la historia, issue si existe, RF/CU/RN, qué cambió, cómo se probó (comandos y resultados), capturas, riesgos y lo que queda fuera.
- Un PR por repositorio tocado, enlazados entre sí. Se integra primero la base (contrato y backend) y después la web y la app.
- Si el CI falla: un solo intento más (corrección o reintento justificado). Si vuelve a fallar, detente, deja el diagnóstico en el PR y avisa en Slack. Nada de reintentos en bucle ni de desactivar pruebas.
- No fusiones: la aprobación es humana.
- Cuando todos los PR de la historia estén en `develop`, limpia en cada repositorio:
  - Confirma con `git merge-base --is-ancestor feat/<id>-<slug> develop`.
  - Quita los worktrees (`git worktree remove`) en este orden: web y app primero, la base al final. Al revés, git borra sin avisar lo que la web o la app tengan sin guardar. Nunca uses `--force`.
  - Borra la rama en local (`git branch -d`) y en el remoto (`git push origin --delete feat/<id>-<slug>`), si GitHub no la borró solo.

## 7. Avisar
- Al terminar, al quedar bloqueado o tras el segundo fallo de CI, publica en `#techstore-avisos` (`C0CP39JN1CM`): `powershell -NoProfile -File tools/notify/slack-notify.ps1 -Text "Historia <id>: <estado> - <enlace al PR o rama>"` o `slack_send_message` al canal. Sin secretos ni datos personales.
