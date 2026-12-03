---
name: historia
description: Lleva una historia de usuario de TechStore de principio a fin - lee el issue, verifica que esté lista para agente, crea rama y worktree, elige el agente y la skill según el área, implementa con pruebas, revisa y prepara el PR sin fusionarlo. Úsala cuando pidan trabajar una historia o issue concreto (por ejemplo /historia 142).
argument-hint: <id-del-issue>
disable-model-invocation: true
---

# /historia

Argumento: número del issue (`$ARGUMENTS`).

## 1. Leer y validar
1. `gh issue view <id> --comments`. Debe tener: historia, contexto (módulo, contrato, diagramas, RF), criterios Gherkin, fuera de alcance y checklist técnico (plantilla de §4 de `docs/03-plan-orquestacion.md`).
2. Etiqueta `human-only`: no implementes; resume lo que falta decidir y detente. `pair`: propone y deja el PR en borrador.
3. Si falta algo o toca más de un módulo o más de ~400 líneas, propone cómo dividirla (agente `spec-writer`) y detente.
4. Busca `specs/*-<id>-*/`. Sin `spec.md`, crea la especificación con `/speckit-specify` (agente `spec-writer`), avisa en Slack que está lista para aprobar y **detente hasta que una persona la apruebe**.

## 2. Preparar
- Rama `feat/<id>-<slug>` en un worktree propio. Nunca trabajes en `main`.
- Comprueba que nadie más tenga abierto trabajo sobre el mismo módulo (un agente por conjunto de archivos).
- Con la especificación aprobada: `/speckit-plan` (agentes `arquitecto` y `contract-designer`), `/speckit-tasks` y `/speckit-analyze`. Corrige toda contradicción antes de implementar.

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
- Agente `reviewer` y, si toca autenticación, permisos, PIN, firma o datos personales, `security-reviewer`.
- Corrige los hallazgos importantes antes de abrir el PR.

## 5. Commits
- Commits atómicos mientras avanzas: un cambio lógico por commit, que compila y pasa sus pruebas. No mezcles refactor, formato y funcionalidad.
- Conventional Commits con el id: `feat(sales): exigir verificación del vendedor (#<id>)`, `test(sales): ...`, `docs: ...`.

## 6. PR y CI
- `gh pr create --draft` con: issue, RF/CU/RN, qué cambió, cómo se probó (comandos y resultados), capturas, riesgos y lo que queda fuera.
- Si el CI falla: un solo intento más (corrección o reintento justificado). Si vuelve a fallar, detente, deja el diagnóstico en el PR y avisa en Slack. Nada de reintentos en bucle ni de desactivar pruebas.
- No fusiones: la aprobación es humana.

## 7. Avisar
- Al terminar, al quedar bloqueado o tras el segundo fallo de CI, publica en `#techstore-avisos` (`C0CP39JN1CM`): `powershell -NoProfile -File tools/notify/slack-notify.ps1 -Text "Historia #<id>: <estado> - <enlace al PR>"` o `slack_send_message` al canal. Sin secretos ni datos personales.
