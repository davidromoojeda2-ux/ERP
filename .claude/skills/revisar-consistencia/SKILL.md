---
name: revisar-consistencia
description: Audita y normaliza la coherencia entre los entregables de TechStore - especificación, diseño, plan de orquestación, dirección visual, ADR, UML, specs/ de Spec Kit, contratos, CLAUDE.md, constitución, agentes y skills - revisando IDs, terminología del glosario, valores repetidos, calendario, versiones, comandos y diagramas; reporta los hallazgos clasificados y los corrige en commits atómicos. Úsala al cerrar un sprint, después de un levantamiento o de un cambio de diseño, o cuando pidan "uniformizar" o "buscar inconsistencias".
argument-hint: [alcance: todo | docs | specs/<carpeta> | archivo]
---

# /revisar-consistencia

Alcance: `$ARGUMENTS` (por defecto, todo el repositorio menos `.specify/scripts`, `.claude/skills/speckit-*`, `prototipos-v1/` y documentos marcados como antecedente).

## 1. Inventario
Lista los entregables y su versión/fecha: `docs/01..04`, `docs/README.md`, `docs/adr/*`, `docs/uml/*.puml` (y que cada SVG exista), `specs/*/`, `contracts/`, `CLAUDE.md`, `.specify/memory/constitution.md`, `.claude/agents/*`, `.claude/skills/*` (propias), `CHANGELOG.md`, `prototipos-v2/`, `tests/`.

## 2. Revisiones mecánicas (con Grep, nunca a ojo)
| Revisión | Cómo |
|---|---|
| IDs únicos y en orden | Cada `RF-*`, `RNF-*`, `CU-*`, `RN-*`, `ADR-*` y escenario `CU-NN-En` aparece definido una sola vez y en orden numérico; sin huecos sin explicar |
| Referencias que resuelven | Todo ID citado existe; toda ruta de archivo citada existe; todo enlace de Figma está en la tabla de `docs/README.md` |
| Glosario | Cada término del dominio usa la forma del glosario de `docs/01` §1 (por ejemplo "perfil", no "rol"); sinónimos sueltos son hallazgo |
| Valores repetidos | Cifras que viven en varios lugares coinciden: IGV 18 %, plazos (5 min, 12 h, 72 h, 60 s), intentos (5), tiempos de RNF, porcentajes, tamaños de pantalla |
| Calendario | Sprint de cada RF = fila del calendario = hitos = notas de riesgo = `plan.md`/`research.md` de cada spec |
| Matriz de trazabilidad | Cada CU tiene requisitos, diagrama y prototipo; cada requisito "M" está en algún CU |
| Comandos y reglas | Los comandos de verificación, tipos de rama, canal de avisos y reglas de commits coinciden entre `CLAUDE.md`, `docs/03`, constitución, agentes y skills |
| Diseño vs. especificación | Tablas, eventos, permisos y estados de `docs/02` y `docs/uml` coinciden con los RF/RN y con los `spec.md` aprobados |
| Specs | `spec.md`, `plan.md`, `tasks.md`, `data-model.md` y `contracts/` de cada carpeta coinciden entre sí y con `docs/` (rutas, nombres de campos, sprints) |
| Versiones | Cada documento cambiado tiene versión y fecha nuevas y su entrada en `CHANGELOG.md`; `docs/README.md` lista lo que existe |
| Agentes y skills | Cada skill citada en un agente existe; tablas de `CLAUDE.md`, `docs/03` §5 y `docs/README.md` cuentan lo mismo |
| Ramas integradas | En los tres repositorios (base, `git -C web` y `git -C mobile`), `git branch --merged develop` solo muestra `develop` y `main` (ADR-025); si aparece otra rama, se borra junto con su worktree, primero los de la web y la app (regla de `CLAUDE.md`) |
| Copias del contrato | Cada YAML de `web/contrato/` y `mobile/contrato/` es idéntico al de `contracts/openapi/` con la misma `info.version` (ADR-019) |
| Índice de la especificación | `python tools/docs/generar_indice.py --check` pasa; si falla, regenéralo en un commit `docs: ...` propio |

En scripts de PowerShell, usa variables explícitas en bucles anidados (no `$_` dentro de `Where-Object` anidado).

## 3. Revisión de contenido
Lee las secciones donde se cruzan los temas (seguridad ↔ casos de uso, offline ↔ calendario, remuneraciones ↔ ventas) y busca contradicciones de fondo: algo prometido en un sprint que depende de otro posterior, reglas que se anulan, un diseño que no cumple un RNF.

## 4. Informe
| # | Hallazgo | Documentos y sección | Tipo (ID, término, valor, calendario, diseño, comando, versión) | Severidad (crítica, alta, media, baja) | Corrección propuesta | ¿Decide una persona? |
|---|---|---|---|---|---|---|

- Crítica: contradice un `spec.md` aprobado, la constitución o una regla legal.
- Si la corrección cambia comportamiento o una decisión de negocio, márcala "decide una persona" y no la apliques sin aprobación.

## 5. Normalizar
1. Rama `chore/<tema>` desde `develop` (o sobre la rama abierta que corrige, avisando). En `specs/<carpeta>` trabaja en la rama de esa historia.
2. Un commit por tipo de inconsistencia (`docs: ...`, `docs(spec): ...`, `docs(design): ...`, `chore(skills): ...`), con el porqué en el cuerpo.
3. Regenera los SVG de cada `.puml` tocado: `java -jar tools/plantuml/plantuml.jar -charset UTF-8 -Playout=smetana -tsvg -o svg docs/uml/<archivo>.puml`.
4. Sube versión y fecha de cada documento cambiado y agrega la línea en `CHANGELOG.md` (sección "Cambiado").
5. Repite las revisiones mecánicas del paso 2 para confirmar que no quedan restos.
6. Aviso a `#techstore-avisos` con el número de hallazgos, ramas y decisiones pendientes. No fusiones a `develop` ni a `main`.
