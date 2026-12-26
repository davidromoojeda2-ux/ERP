# Tasks: Acceso según los paquetes contratados (RF-LIC-01 a 04)

**Input**: `spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/` y `quickstart.md` de esta carpeta

**Tests**: obligatorios y antes del código (constitución IV). En Java, `RFLIC01_E<n>_…`.

**Rutas**: `main/` es `backend/src/main/java/com/techstore/`, `test/` es `backend/src/test/java/com/techstore/` y `web/app/` es `web/projects/erp-admin/src/app/`.

## Phase 1: Setup

- [X] T001 Agregar `availableModules` a `MyAuthorization` y a su ejemplo en `contracts/openapi/admin-api.yaml`, según `contracts/admin-api.packages.md` (agente `contract-designer`)
- [X] T002 [P] Poner `licensing` en el nivel 3 y las columnas y la vista nuevas en `docs/02-diseno-sistema.md` §2.1, §2.4 y §3.2, y actualizar `docs/uml/02-componentes.puml` con su SVG

## Phase 2: Foundational

**Bloquea todas las historias.**

- [X] T003 [P] Prueba de migración sobre una base con datos de CU-19: Usuarios y Perfiles quedan en `BASIC` y disponibles, y las vistas devuelven lo mismo que antes, en `test/identity/infrastructure/persistence/PackageSchemaIT.java`
- [X] T004 Migración `backend/src/main/resources/db/migration/identity/V<fecha>__identity_packages.sql` según `data-model.md` `app_module.package_code` y `data-model.md` `app_module.available`, con `v_permission` y el cambio de `v_user_access`
- [X] T005 `PackageCode` y `ContractedPackages` en `main/identity/api/`, y el paquete obligatorio en `main/identity/api/AppModuleDefinition.java`, `main/identity/api/IdentityPermissions.java` y `test/fixtures/SampleModules.java`
- [X] T006 [P] Agregar `licensing` a los niveles de `test/architecture/ModuleOrderTest.java`

**Checkpoint**: todo compila y las pruebas de CU-19 siguen pasando.

## Phase 3: User Story 2 - El proveedor elige los paquetes (P1)

Va primero porque la historia 1 necesita saber qué se contrató.

**Goal**: cada instalación arranca con sus paquetes. **Independent Test**: arrancar con distintos valores.

- [X] T007 [P] [US2] Pruebas de lectura: vacío, uno, varios, repetido, con espacios y desconocido (E6, E7, E8) en `test/licensing/infrastructure/config/ConfiguredPackagesTest.java`
- [X] T008 [P] [US2] Prueba de que ninguna operación del contrato cambia paquetes (E10) en `test/licensing/NoPackageOperationTest.java`
- [X] T009 [US2] Módulo `licensing` (skill `nuevo-modulo`, sin esquema propio): `main/licensing/package-info.java` y `main/licensing/infrastructure/config/ConfiguredPackages.java`, que implementa `ContractedPackages` y siempre incluye `BASIC`
- [X] T010 [US2] `TECHSTORE_PACKAGES` en `backend/src/main/resources/application.yml`, y todos los paquetes en `backend/src/main/resources/application-local.yml`

## Phase 4: User Story 1 - Nadie usa lo que no se contrató (P1) MVP

**Goal**: contratado y permitido, o no existe. **Independent Test**: Compras sin contratar, con Elena y Jorge.

- [X] T011 [P] [US1] Pruebas de decisión con módulos de ejemplo, por sesión web y token de la app, con intento registrado y 403 que no nombra el módulo (E2, E3, E4, E5) en `test/identity/infrastructure/security/AccessDecisionIT.java`, que ya tiene la web y la app
- [X] T012 [P] [US1] Prueba de contrato de `availableModules` y del menú (E1, E5) en `test/identity/infrastructure/web/MyAuthorizationContractTest.java`
- [X] T013 [P] [US1] Prueba de arquitectura: solo la sincronización lee `identity.permission` e `identity.app_module`; el resto usa las vistas, en `test/architecture/PermissionViewArchTest.java`
- [X] T014 [US1] Guardar paquete y disponibilidad al sincronizar, según `data-model.md` `app_module.available`, en `main/identity/application/SyncPermissionCatalog.java`, `main/identity/application/port/out/PermissionCatalogStore.java` y `main/identity/infrastructure/persistence/JdbcPermissionCatalogStore.java`
- [X] T015 [US1] Pasar las consultas a `v_permission` en `JdbcProfileAssignments.java`, `JdbcMenuModules.java`, `JdbcProfileListing.java`, `JdbcUserAccountStore.java` y `UserSummaries.java` de `main/identity/infrastructure/persistence/`
- [X] T016 [US1] `availableModules` en `main/identity/application/port/in/MyAuthorization.java`, `main/identity/application/GetMyAuthorization.java` y `main/identity/infrastructure/web/MyAuthorizationController.java`
- [X] T017 [US1] En el repositorio web, traer el contrato y regenerar `web/libs/api-client/`
- [X] T018 [P] [US1] Pruebas de rutas: no contratado va a Inicio, contratado sin permiso ve «Sin acceso», y un módulo quitado con la pantalla abierta vuelve a Inicio (E3, E4 y casos borde) en `web/app/shell.spec.ts`, que ya prueba las rutas, y `web/libs/auth/src/access.spec.ts`
- [X] T019 [US1] Módulos disponibles en `web/libs/auth/src/access.ts` y su guarda en las rutas de `web/app/modules.ts` (R6)

**Checkpoint**: la regla rige en el servidor y en la web.

## Phase 5: User Story 3 - Quitar y devolver un paquete sin perder nada (P1)

**Goal**: volver a contratar recupera todo. **Independent Test**: quitar, cambiar otra parte del perfil y devolver.

- [X] T020 [P] [US3] Pruebas de quitar y devolver: acciones, límites y datos iguales, y ningún cambio de perfil en la auditoría (E11) en `test/identity/application/PackageRoundTripIT.java`. Los datos de un módulo (E13) se prueban con el primero que se venda aparte
- [X] T021 [P] [US3] Prueba de que al encender un paquete con acciones delicadas se pide el código del celular a quien corresponde, con reintento si Keycloak falla, en `test/identity/infrastructure/event/KeycloakSyncListenerIT.java`
- [X] T022 [US3] Evento interno al cambiar la disponibilidad, publicado en `main/identity/application/SyncPermissionCatalog.java` y atendido en `main/identity/infrastructure/event/KeycloakSyncListener.java` con `syncAll` (R5)

## Phase 6: User Story 4 - Los perfiles muestran solo lo contratado (P2)

**Goal**: perfiles sin módulos ajenos. **Independent Test**: la lista de perfiles con y sin Compras.

La pantalla para editar perfiles es de CU-19 y todavía no existe. Aquí se cubre lo construido y se deja la regla en sus tareas.

- [X] T023 [P] [US4] Prueba de que la lista de perfiles y las fichas de usuarios no nombran lo no contratado (E14, E16) en `test/identity/infrastructure/web/PackageVisibilityIT.java`
- [X] T024 [US4] Agregar E12, E14 y E15 a las tareas T055, T056, T058, T059 y T061 de `specs/007-cu-19-usuarios-perfiles/tasks.md`: al guardar un perfil se conserva lo no contratado y se rechaza agregarlo

## Phase 7: Polish

- [X] T025 [P] Prueba de navegador solo con el Básico: Usuarios funciona, `/compras` termina en Inicio y ninguna pantalla nombra otro paquete (E3, E9, E16) en `tests/e2e/test_rf_lic_01_paquetes.py`. E3 y E16 se repiten con el primer módulo que se venda aparte
- [X] T026 [P] Medir que armar los permisos sigue en menos de 20 ms p95 en `test/identity/AccessPerformanceTest.java`, creada aquí porque CU-19 T091 aún no llegó: entre 5,2 y 6,7 ms p95 con 300 personas y 50 perfiles
- [X] T027 [P] Guía para cambiar los paquetes de una instalación, con las dos réplicas a la vez, en `docs/manual-comandos.md`; la de instalación pasa ahí cuando el servidor se publique
- [X] T028 Revisión de `security-reviewer` y `reviewer` sobre `backend/` y `web/`, y corrección de lo que encuentren
- [ ] T029 Recorrido de `specs/008-rf-lic-01-paquetes/quickstart.md`, `CHANGELOG.md` e índice con `tools/docs/generar_indice.py`

## Dependencies & Execution Order

Setup → Foundational → US2 → US1 → US3 y US4 → Polish. T017 a T019 esperan a que la base esté integrada (ADR-019). Las tareas [P] de una misma fase tocan archivos distintos.

**Ejemplo en paralelo**: T011, T012 y T013 a la vez, y después T014 a T016 en orden.

## Implementation Strategy

- **MVP**: hasta la historia 1. Ya permite decidir qué ve cada instalación.
- **PR 1 (base)**: T001 a T016 y T020 a T024. **PR 2 (web)**: T017 a T019. T025 a T029 cierran la historia.
- E12 y E15 se terminan de comprobar con la pantalla de perfiles de CU-19.
