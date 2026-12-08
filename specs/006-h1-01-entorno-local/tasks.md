---
description: "Tareas del entorno local (H1-01)"
---

# Tasks: Entorno local con los tres servicios (H1-01)

**Input**: `specs/006-h1-01-entorno-local/` ([plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/comandos.md](contracts/comandos.md), [quickstart.md](quickstart.md))

**Tests**: obligatorias por la constitución (principio IV). Cada prueba lleva su ID (`test_H1_01_E<n>_…`), se escribe primero y debe fallar antes de implementar.

**Organization**: un solo PR en la base, rama `feat/h1-01-entorno-local`, agente `devops-agent`. Las pruebas van en `tests/infra/test_h1_01_entorno.py` y el script en `infra/compose/entorno.ps1`: una tarea a la vez sobre cada archivo.

## Phase 1: Setup

- [X] T001 [P] Plantilla sin valores con las variables de `data-model.md` en `infra/compose/.env.example`
- [X] T002 [P] `pytest`, `psycopg[binary]` y `pymongo` con versión fija en `tests/infra/requirements.txt`, y la carpeta en `tests/README.md`

## Phase 2: Foundational (Blocking Prerequisites)

- [X] T003 Entorno de prueba aparte (proyecto `techstore-prueba-<proceso>`, distinto en cada corrida, puertos libres y contraseñas temporales) que se limpia al terminar y comprueba que `techstore-local` no cambió, en `tests/infra/conftest.py`
- [X] T004 Servicios, usuarios, bases, volúmenes, topes de memoria y comprobaciones de salud de research R1 a R7 en `infra/compose/compose.yml`
- [X] T005 Base del script en `infra/compose/entorno.ps1`: acciones, conexión a Docker, ubicación de `.env` en la carpeta principal (research R5), mensajes y códigos de salida de `contracts/comandos.md`

## Phase 3: User Story 1 - Iniciar el entorno con un comando (Priority: P1) 🎯 MVP

**Goal**: un comando deja los tres servicios sanos.

**Independent Test**: iniciar sin datos previos y pedir el estado.

- [X] T006 [US1] Pruebas E1 (tres sanos, con su nombre, y versiones fijas), E2 (consola y administrador de Keycloak) y E3 (repetir no duplica ni pierde datos) en `tests/infra/test_h1_01_entorno.py`
- [X] T007 [US1] Pruebas E4 (Docker apagado, simulado con otra dirección, y puerto ocupado), más sin descarga y servicio que no queda sano, comprobando qué contenedores quedan, en `tests/infra/test_h1_01_entorno.py`
- [X] T008 [US1] Generar `.env` con seis contraseñas distintas, legible solo por la persona, en `infra/compose/entorno.ps1`
- [X] T009 [US1] `iniciar` en el orden de research R7 y `estado` en `infra/compose/entorno.ps1`

**Checkpoint**: MVP. Los tres servicios quedan sanos con un comando.

## Phase 4: User Story 2 - Bases separadas y protegidas (Priority: P1)

**Goal**: cada servicio entra solo a lo suyo y ninguna contraseña llega a git.

**Independent Test**: cruzar los usuarios de las bases, leer MongoDB sin credenciales y revisar `git status`.

- [X] T010 [US2] Pruebas E5, E6 y E8 (los puertos responden en `127.0.0.1` y no en la dirección de red), y bases sin tablas del ERP (FR-012), en `tests/infra/test_h1_01_entorno.py`
- [X] T011 [US2] Pruebas E7 (tres inicios seguidos: `.env` ignorado, plantilla sin valores, nada nuevo en git, y ninguna contraseña en la salida ni en los registros) y E9 en `tests/infra/test_h1_01_entorno.py`
- [X] T012 [US2] Detenerse con `FALTAN_CLAVES` cuando hay volúmenes y falta `.env`, en `infra/compose/entorno.ps1`
- [X] T013 [US2] Ajustar lo que T010 y T011 encuentren en `infra/compose/compose.yml`

## Phase 5: User Story 3 - Detener, conservar y borrar los datos (Priority: P2)

**Goal**: retomar el trabajo con los mismos datos o empezar de cero.

**Independent Test**: crear un dato, detener, iniciar y verlo; borrar y comprobar que no queda.

- [X] T014 [US3] Pruebas E10, E11 (sin confirmar no borra) y E12 (con un contenedor y un volumen ajenos que siguen intactos; también con el entorno detenido) en `tests/infra/test_h1_01_entorno.py`
- [X] T015 [US3] `detener` y `borrar-datos`, limitados al proyecto, en `infra/compose/entorno.ps1`

## Phase 6: User Story 4 - Guía con los errores comunes (Priority: P3)

**Goal**: una persona nueva inicia el entorno sin ayuda.

**Independent Test**: seguir solo la guía.

- [X] T016 [US4] Pruebas E13 (ejecuta en orden los comandos de la guía contra el entorno de prueba) y E14 (cada mensaje de error tiene su entrada) en `tests/infra/test_h1_01_entorno.py`
- [X] T017 [US4] Guía de una página con los cuatro comandos, direcciones, errores y un lugar para el servidor, la web y la app en `infra/compose/README.md`

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T018 [P] PSScriptAnalyzer sin errores en `infra/compose/entorno.ps1`
- [X] T019 [P] Enlazar la guía en `infra/README.md` y agregar la historia a `CHANGELOG.md`
- [X] T020 Una persona valida `specs/006-h1-01-entorno-local/quickstart.md` y se anotan los tiempos (SC-001, SC-002)
- [X] T021 Marcar T001 en `specs/005-h1-esqueleto-andante/tasks.md`, abrir el PR con la salida de las pruebas y avisar a `#techstore-avisos`

## Dependencies & Execution Order

- Fase 1 → Fase 2 → US1 → US2 → US3 → US4 → Polish. Las historias comparten el script y el archivo de pruebas, así que van en serie.
- En paralelo: T001 con T002; T018 con T019.

## Implementation Strategy

MVP con US1. El PR se abre con las cuatro historias, porque US2 protege los datos desde el primer uso.

## Notes

- Requisitos: FR-001, 004, 005 y 010 en T004 a T009; FR-002, 003, 008, 009 y 012 en T004, T008 y T010 a T013; FR-006 y 007 en T014 y T015; FR-011 en T016 y T017.
- Criterios de éxito: SC-001 y 002 en T020; SC-003 en T010; SC-004 en T011; SC-005 en T006 a T016.
