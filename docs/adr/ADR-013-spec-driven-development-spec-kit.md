# ADR-013 Desarrollo guiado por especificaciones con GitHub Spec Kit

| Campo | Valor |
|---|---|
| Estado | Aceptada |
| Fecha | 2026-12-03 |
| Requisitos | Todos los RF y CU; RNF de calidad y trazabilidad |

## Contexto
El proyecto se desarrolla con agentes de IA (`.claude/agents/`) y ya trabaja con especificación de producto, contrato primero y criterios Gherkin. La historia "lista para agente" vivía en el issue de GitHub, fuera del repositorio. Así la especificación se separa del código, la trazabilidad se mantiene a mano y no hay un paso formal de aprobación de la especificación antes de implementar. En un dominio regulado (SUNAT, IGV, garantías, comisiones, datos personales), los desvíos entre especificación y código son caros.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Seguir con historias en issues | Sin herramientas nuevas | Especificación fuera del repo, trazabilidad manual, sin puerta de aprobación | Desvíos entre lo pedido y lo construido |
| OpenSpec (Fission-AI) | Ligero, especificaciones por diferencias, bueno para código existente | Controles y trazabilidad más básicos; depende de Node | Habría que construir más controles propios |
| **GitHub Spec Kit** | Fases claras (especificar, planificar, tareas, implementar) con puertas de calidad; constitución del proyecto; `/speckit-analyze` y `/speckit-checklist` para coherencia; integración con Claude Code como skills; MIT | Más Markdown por funcionalidad; cambiar una fase obliga a regenerar las siguientes; CLI en Python con `uv`; PowerShell 5.1 en vías de deprecación | Burocracia si las especificaciones crecen sin control |

## Decisión
Se adopta **GitHub Spec Kit v1.4.7** (`specify-cli`, integración `claude`, scripts PowerShell), elegido por la persona responsable del proyecto el 3 de diciembre de 2026.

- Constitución en `.specify/memory/constitution.md`, derivada de `CLAUDE.md`.
- Una carpeta por historia en `specs/<NNN>-<id>-<slug>/` (`spec.md`, `plan.md`, `tasks.md` y artefactos de diseño), creada con `/speckit-specify -ShortName <id>-<slug>`.
- La rama sigue siendo `feat/<historia>` (Spec Kit no crea ramas sin su extensión de git, que no se instala).
- `docs/01` y `docs/02` siguen siendo la visión de producto y de arquitectura; `contracts/` sigue siendo la fuente de verdad de las API.
- Una persona aprueba `spec.md` antes de `/speckit-plan`.

## Consecuencias
- Más fácil: trazabilidad entre RF/CU, escenarios, tareas, commits y pruebas dentro del repo; los agentes trabajan con contexto durable; la revisión compara código contra una especificación concreta.
- Más difícil: escribir y mantener tres documentos por historia; hay que contener el tamaño (una `spec.md` debería caber en una o dos pantallas).
- Vigilar: actualizaciones de Spec Kit (fijar la versión y revisar los cambios en `.specify/` y `.claude/skills/speckit-*`); la deprecación de PowerShell 5.1 (instalar PowerShell 7 cuando se requiera); que las skills de Spec Kit no reemplacen las propias (`historia`, `endpoint`, `nuevo-caso-uso`).
- Revisar la decisión tras el piloto con CU-17 (antes del Sprint 1) y al cierre del Sprint 4.
