---
description: "Tareas de usuarios, perfiles y permisos (CU-19, Sprint 3)"
---

# Tasks: Usuarios, perfiles y permisos (CU-19, Sprint 3)

**Input**: `specs/007-cu-19-usuarios-perfiles/` ([plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md))

**Prerequisites**: H1 en `main` (specs/005): ingreso web con Keycloak, API de la app, página de ingreso y librerías `ui` y `auth`. Prototipos aprobados `web-perfiles.html`, `web-usuarios.html` y `web-acceso.html`.

**Tests**: obligatorias por la constitución (principio IV, TDD). Cada prueba lleva en su nombre el ID del escenario (`CU-19-E<n>`; en métodos de Java, `CU19_E<n>_…`), se escribe primero y debe fallar antes de implementar.

**Organization**: un PR por parte, en el orden del plan: Base, US1, US5, US3, US2, US4, US6, US7 y US8. Cada parte integra primero la base y después `techstore-web`, con commits atómicos e id `CU-19`. Antes de cada PR corren `reviewer` y `security-reviewer`. Agentes: `contract-designer` (contratos), `backend-implementer` (backend), `angular-implementer` (web), `devops-agent` (Keycloak e infraestructura), `qa-engineer` (navegador y rendimiento).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (otros archivos, sin dependencias pendientes)
- **[Story]**: historia de usuario de `spec.md` (US1…US8)

## Path Conventions

- Backend: `backend/src/main/java/com/techstore/<módulo>/…` (abreviado `identity/…`, `audit/…`, `channels/…`, `shared/…`); pruebas en `backend/src/test/java/com/techstore/…` (abreviado `test/…`); migraciones en `backend/src/main/resources/db/migration/<módulo>/` (abreviado `migration/<módulo>/`), con nombre `V<yyyyMMddHHmm>__…`
- Web (repositorio `techstore-web`): `web/projects/erp-admin/src/app/…` (abreviado `web/app/…`) y librerías en `web/libs/`
- Keycloak: `infra/keycloak/`
- Navegador: `tests/e2e/`
- Contrato: `contracts/` (solo lo edita `contract-designer`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: contrato primero, dependencias, claves y módulos de ejemplo.

- [x] T001 Incorporar las 27 operaciones y los esquemas de `specs/007-cu-19-usuarios-perfiles/contracts/admin-api.access.yaml` a `contracts/openapi/admin-api.yaml`, con ejemplos en `contracts/examples/` y `info.version` 0.2.0; ampliar `contracts/.spectral.yaml` para comprobar cada permiso cuando `x-permission` es una lista (agente `contract-designer`)
- [x] T002 [P] Esquemas JSON de los tres eventos según `specs/007-cu-19-usuarios-perfiles/contracts/events.md` en `contracts/events/profile-changed.json`, `contracts/events/user-profiles-changed.json` y `contracts/events/user-account-changed.json` (agente `contract-designer`)
- [x] T003 Generar las interfaces nuevas del servidor: ampliar `apis` del generador y agregar `spring-modulith-starter-jdbc`, `shedlock-spring` y `shedlock-provider-jdbc-template` en `backend/pom.xml`
- [x] T004 [P] Claves `TECHSTORE_KEYCLOAK_ADMIN_SECRET` y `TECHSTORE_AUDIT_KEY`: generarlas en `infra/compose/entorno.ps1` y documentarlas, sin valores, en `infra/compose/README.md` y `infra/README.md`; el servidor no arranca si faltan (agente `devops-agent`)
- [x] T005 [P] Módulos de ejemplo con las acciones y límites de los escenarios (Catálogo, Inventario, Compras, Ventas, Clientes, Finanzas y Personal) en `test/fixtures/SampleModules.java`, y una prueba de que no llegan al `jar` en `test/architecture/SampleModulesNotShippedTest.java`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: errores por campo, entrega de eventos, registro, tablas, catálogo y perfiles iniciales.

**⚠️ CRITICAL**: ninguna historia empieza antes de terminar esta fase. Va en su propio PR.

- [x] T006 [P] Pruebas de los errores comunes: 422 con `errors[]`, 409 con quién y cuándo, 403 con `limit` y 428 sin `If-Match` (FR-030, FR-039) en `test/channels/security/ProblemDetailHandlerTest.java`
- [x] T007 Errores por campo en `shared/error/BusinessException.java` y `shared/error/FieldError.java`, y su traducción en `channels/security/ProblemDetailHandler.java` (research R20)
- [x] T008 [P] Migración `migration/platform/V<fecha>__platform_events_and_locks.sql` con `event_publication` y `shedlock`; trabajo que vuelve a entregar lo pendiente cada minuto y configuración de ShedLock en `shared/scheduling/SchedulingConfig.java` (research R9)
- [x] T009 [P] Pruebas del registro: cadena correcta, fila alterada, fila borrada y final borrado detectados, `UPDATE`, `DELETE` y `TRUNCATE` rechazados, evento repetido y veinte altas a la vez sin saltos (`CU19_E56`) en `test/audit/AuditTrailIT.java`
- [x] T010 Migración `migration/audit/V<fecha>__audit_entry.sql` según `data-model.md` `audit_entry.seq`, `audit_entry.event_id`, `audit_entry.channel`, `audit_entry.outcome`, `audit_entry.reason`, `audit_entry.prev_hash` y `audit_entry.hash`, con el índice, el disparador y `audit_head`
- [x] T011 Módulo `audit` (skill `nuevo-modulo`): `AuditEntry`, `AuditChain` (HMAC, R8), `RecordEntry`, `RecordDenied`, `VerifyAuditTrail` con su trabajo nocturno y `AuditApi` en `audit/`
- [x] T012 [P] Pruebas de migración sobre una base con datos de H1: usuarios con `username`, `user_branch` eliminada y perfiles repartidos, en `test/identity/infrastructure/persistence/AccessSchemaIT.java`
- [x] T013 Migración `migration/identity/V<fecha>__identity_access.sql` según `data-model.md` `app_user.username`, `app_user.email`, `app_user.search_key`, `app_user.creation_key`, `app_user.creation_hash`, `app_user.version`, `app_module.code`, `permission.code`, `permission.action`, `profile.code`, `profile.name_key`, `profile.status`, `profile_permission.permission_code`, `profile_limit.limit_type`, `profile_limit.value`, `user_profile.branch_id`, `profile_delegation.permission_code` y `temporary_password.expires_at`, con los doce perfiles y sus límites, y la vista `identity.v_user_access`
- [x] T014 [P] Pruebas del catálogo: módulo nuevo llega a los perfiles iniciales y no a los de la tienda, acción retirada sale de los perfiles, dos réplicas a la vez y cambio registrado como del sistema (FR-006, FR-009) en `test/identity/application/SyncPermissionCatalogIT.java`
- [x] T015 Catálogo declarado por el código: `identity/api/AppModuleDefinition.java`, `identity/api/PermissionDefinition.java`, `identity/api/LimitType.java`, `identity/api/InitialProfile.java`, los módulos Usuarios y Perfiles y permisos con los permisos de FR-038, todos delicados (FR-024), en `identity/api/IdentityPermissions.java`, y `identity/application/SyncPermissionCatalog.java` (research R4)
- [x] T016 Eventos `ProfileChanged`, `UserProfilesChanged` y `UserAccountChanged` en `identity/api/events/`, y el consumidor de `audit` en `audit/infrastructure/event/IdentityEventsListener.java`, con una prueba de que ninguno lleva contraseñas en `test/identity/api/events/EventsCarryNoSecretsTest.java`
- [x] T017 Datos de ejemplo: la semilla de H1 pasa a perfiles y sucursales en `backend/src/main/resources/db/seed/h1/R__h1_datos_ejemplo.sql`, y las personas de la especificación en `backend/src/test/resources/seed/cu-19.sql`; ajustar las pruebas de H1 que usaban `user_branch`
- [x] T018 Reglas de arquitectura: cada puerto de entrada declara un permiso que existe en el catálogo, `audit` solo usa `identity.api` y nadie compara códigos de perfil fuera de `identity/domain`, en `test/architecture/PermissionDeclaredTest.java` y `test/architecture/AccessRulesArchTest.java` (SC-003)

**Checkpoint**: base lista; cada cambio de acceso ya tiene dónde quedar escrito.

**Corregido tras la revisión de código** (2026-12-16):
- [x] Prueba de ShedLock con PostgreSQL y regla de que todo `@Scheduled` lleve `@SchedulerLock`
- [x] Índice y orden del historial por `at DESC, seq DESC`: `seq` es el orden de llegada
- [x] Al sincronizar, quitar lo que pasó a ser solo del Administrador y lo que quedó sin su `VIEW`
- [x] `AccessRulesArchTest`: en `application`, solo quien implementa un puerto del sistema puede usarlo
- [x] Un tipo equivocado en el cuerpo responde 422 con su campo; declarar 400 para el JSON ilegible en el contrato
- [x] Contrato y datos iguales: límites del Administrador (100 % en los ejemplos, 0 en la base), nombre legible del cambio (`voidAmount` o «Anulación») y texto de `profile:delegate`
- [x] `entorno.ps1`: comprobar el salto final antes de agregar claves a `.env`
- [x] Semilla de H1: mismas personas y perfiles en una base nueva y en una que ya tenía H1
- [x] `EventContractTest` (antes `EventsCarryNoSecretsTest`) dice solo lo que prueba
- [x] `docs/02` §3.2: un permiso retirado deja de valer, pero se conserva quién lo tenía

**Ajustes al construirla** (2026-12-16):
- T008: los trabajos se configuran en `channels/background`, no en `shared/scheduling`: `shared` no usa Spring (`LayerRulesTest`).
- T010: `audit_head` lleva además `seal` (`data-model.md`).
- T011, T015 y T016: lo que hace el sistema sin una persona va en `application/port/in/system`, sin permiso (`docs/02` §2.2).
- T011: `AuditApi.recordDenied` ya existe; quien lo llama con cada 403 llega con la historia 1 (R8).

---

## Phase 3: User Story 1 - Cada persona entra solo a lo suyo (Priority: P1) 🎯 MVP

**Goal**: menú, botones y datos según los perfiles de cada persona, decididos en el servidor.

**Independent Test**: con perfiles cargados, entrar como Elena, Jorge y Rocío, abrir direcciones ajenas y enviar solicitudes sin permiso.

### Tests for User Story 1 ⚠️

- [x] T019 [P] [US1] Pruebas de dominio: suma de acciones, mayor límite, permiso solo en su sucursal, perfil inactivo y Administrador en sucursales nuevas (`CU19_E6`, `CU19_E7`, FR-001, FR-018) en `test/identity/domain/access/EffectiveAccessTest.java`
- [x] T020 [P] [US1] Pruebas de integración: sin permiso y sin cambio, sin datos de otra sucursal, sin perfil y el cambio rige en la solicitud siguiente, en la web y con el token de la app (`CU19_E2`, `CU19_E4`, `CU19_E5`, FR-003, FR-004) en `test/identity/infrastructure/security/AccessDecisionIT.java`
- [x] T021 [P] [US1] Prueba de contrato de `getMyAuthorization` en `test/identity/infrastructure/web/MyAuthorizationContractTest.java`

### Implementation for User Story 1

- [x] T022 [US1] `AuthorizationContext` y `BranchGrants` en `identity/api/`, `EffectiveAccess` en `identity/domain/access/` y su lectura una vez por solicitud en `identity/infrastructure/security/IdentityPermissionEvaluator.java`, con permiso por sucursal y en alguna sucursal (research R2, R3)
- [x] T023 [US1] `getMyAuthorization` en `identity/application/GetMyAuthorization.java` y `identity/infrastructure/web/MyAuthorizationController.java`; `getMe` toma las sucursales de los perfiles en `identity/application/GetMyProfile.java`
- [x] T024 [US1] Registrar cada 403 con `AuditApi.recordDenied` desde `channels/security/ProblemDetailHandler.java` (FR-037), con su prueba `CU19_E32` en `test/channels/security/DeniedAttemptsIT.java`
- [x] T025 [P] [US1] Librería de autorización: estado con el refresco de research R17, `permissionGuard` y `*hasPermission` en `web/libs/auth/src/lib/`, con pruebas de que un 403 no borra un formulario
- [x] T026 [US1] Menú por módulos en `web/app/shell.ts`, «Sin acceso» en `web/app/sin-acceso/` y «Aún no tienes perfil» con «Comprobar de nuevo» en `web/app/sesion/` (FR-002, FR-005), con pruebas `CU-19-E1`, `CU-19-E3` y `CU-19-E4`
- [x] T027 [US1] Prueba de navegador del menú, la dirección ajena y la persona sin perfil (`CU-19-E1`, `CU-19-E3`, `CU-19-E4`) en `tests/e2e/test_cu19_menu.py`

**Ajustes al construir el servidor** (2026-12-16):
- T022: la lectura única va en `identity/infrastructure/security/RequestAccess.java`; el evaluador la usa, y los demás módulos por `identity.api.CurrentAuthorization`.
- T022: `strongLogin` es siempre falso hasta T033, así que los accesos delicados, también Usuarios y Perfiles, todavía no abren (FR-025).
- T023: `delegatedBranches` va vacío hasta T082.
- T024: lo arma `channels/security/DeniedAttempts.java`. La acción es el permiso que faltó o, si lo impidió una regla, la operación del contrato. El equipo sale de una lista cerrada, no del texto que envía el navegador.
- T024: un token CSRF equivocado también responde 403, pero no se registra: no es falta de permiso (FR-037). La descripción del 403 en el contrato dice lo contrario y se corrige con el próximo cambio de `admin-api.yaml`.
- Pruebas con módulos de ejemplo (`CatalogData`): todavía no hay ninguno construido.

**Ajustes al construir la web** (2026-12-16):
- T025: va en `web/libs/auth/src/` (`access.ts`, `permission-guard.ts`, `has-permission.ts`), sin carpeta `lib/`, como el resto de la librería. Las salidas por sesión perdida ocurren una sola vez aunque fallen varias consultas a la vez.
- T026: `web/app/modules.ts` une cada módulo del servidor con su dirección y su pantalla. Un módulo sin pantalla no sale en el menú y su dirección muestra «Sin acceso»: es el caso de Usuarios y Perfiles hasta T052 y T061. `CU-19-E1` y `CU-19-E2` se prueban con módulos de ejemplo en `shell.spec.ts`.
- T026: «Aún no tienes perfil» y el cierre de sesión viven en `web/app/shell.html`, que quita la pantalla entera. «Sin acceso» está en `web/app/sin-acceso/pages/sin-permiso.page.ts`: `sesion/pages/sin-acceso.page.ts` ya existía y es para la cuenta desactivada (H1-E20).
- T027: reemplaza en el navegador la prueba de `H1-E6`. Mientras no haya un módulo con pantalla, `/perfiles` dice «Sin acceso» a cualquiera: T052 debe repetir `CU-19-E1` a `CU-19-E3` en el navegador con una persona que tenga el permiso y otra que no.

**Checkpoint**: el resultado principal funciona con perfiles cargados por datos de ejemplo.

---

## Phase 4: User Story 5 - Pedir un código del celular en los accesos delicados (Priority: P1)

**Goal**: ningún acceso delicado funciona con solo la contraseña.

**Independent Test**: dar un perfil delicado a una persona sin celular, conectarlo, entrar con códigos buenos, malos y repetidos, y cambiar de celular.

### Tests for User Story 5 ⚠️

- [x] T028 [P] [US5] Pruebas con un Keycloak real y el realm del repositorio: los casos de la tabla de research R10, el ingreso con código en la app y los 403 del cliente de servicio de R11 (`CU19_E33`, `CU19_E34`) en `test/identity/infrastructure/keycloak/RealmLoginFlowIT.java`
- [x] T029 [P] [US5] Pruebas de que un permiso delicado no entra al contexto sin ingreso con código, en la web y en la app, y de la excepción del primer ingreso (`CU19_E35`, FR-025, SC-007) en `test/channels/StrongLoginIT.java`
- [x] T030 [P] [US5] Pruebas de quitar el celular: motivo e identidad obligatorios, sesiones cerradas y código viejo sin efecto (`CU19_E36`) en `test/identity/application/RemoveUserPhoneIT.java`

### Implementation for User Story 5

- [x] T031 [US5] Realm: flujo `techstore-ingreso`, rol y grupo `codigo-celular`, política de códigos, `amr` en los tokens, bloqueo de 15 minutos con sus eventos (R15, FR-023) y cliente `techstore-identity` con sus cuatro permisos y el alcance `kc-admin-api`, en `infra/keycloak/realm-techstore.json` e `infra/keycloak/README.md` (research R10, R11, FR-024; agente `devops-agent`)
- [x] T032 [US5] Puerto `identity/application/port/out/AccountProvider.java` y `identity/infrastructure/keycloak/KeycloakAccounts.java`, con 5 s de espera y 503 `IDENTITY_PROVIDER_UNAVAILABLE` (research R11)
- [x] T033 [US5] `identity/api/LoginFacts.java` y `RegisterLogin`: hora, código y navegador guardados en la sesión (`channels/webbff/WebSecurityContextRepository.java`) o leídos del token (`channels/mobileapi/MobileSecurityConfig.java`), y `data-model.md` `app_user.phone_connected_at` y `app_user.last_login_at` al día
- [x] T034 [US5] Corte de sesiones según `data-model.md` `app_user.sessions_valid_from`: `identity/api/SessionValidity.java` y `channels/security/SessionCutoffFilter.java`, en la web y en la app (research R14)
- [x] T035 [US5] `KeycloakSyncListener` mueve a cada persona dentro o fuera del grupo cuando crean su cuenta o cambian sus accesos, en `identity/infrastructure/event/KeycloakSyncListener.java`, con prueba de reintento si Keycloak no responde
- [x] T036 [US5] `removeUserPhone` en `identity/application/RemoveUserPhone.java` y `identity/infrastructure/web/UsersController.java` (FR-026); `identity/application/AccessChange.java` niega estas operaciones a quien no es Administrador hasta US6 y US7
- [x] T037 [US5] Páginas «Conecta tu celular» y «Escribe el código» en `infra/keycloak/themes/techstore/login/`, fieles a `web-acceso.html`, con teclado y contraste (agente `devops-agent`)
- [x] T038 [US5] Cuentas de ejemplo con celular conectado o por conectar en `infra/keycloak/crear-cuentas.ps1`, y prueba de navegador con códigos calculados (`CU-19-E33`, `CU-19-E34`) en `tests/e2e/test_cu19_ingreso.py`

**Ajustes al construir** (2026-12-18):
- T031: el realm trae una sola cuenta, la de servicio de `techstore-identity`, sin contraseña. Las personas y los secretos los sigue poniendo `crear-cuentas.ps1` (FR-014 de la spec 005).
- T033: un ingreso sin código pregunta siempre a Keycloak, aunque haya una fecha guardada: puede ser de un celular que ya no está. Un token sin `auth_time` nunca cuenta como primer enlace y, si hubo un corte de sesiones, no entra.
- T033: el ingreso solo cuenta como hecho con código si Keycloak confirma un celular conectado, y solo uno. Si hay otro, se quita y todos vuelven a entrar (revisión de seguridad, R10).
- T035: cada cuenta se sincroniza por separado; si una falla, las demás siguen y el evento queda pendiente. El listener no abre transacción (R11). Una cuenta que ya no existe en Keycloak no deja el evento pendiente.
- T036: en Keycloak se cierran las sesiones antes de quitar el celular, para que repetir tras un fallo siempre termine el trabajo.
- T036: la respuesta dice `PHONE_PENDING` si la persona tiene accesos delicados, y el registro guarda el equipo de quien lo hizo (FR-037).
- T037: la página para conectar también muestra la clave escrita, para quien no puede escanear el cuadro. «No pedirlo en este equipo por 7 días», del prototipo, queda fuera: la especificación no lo pide.
- T038: `elena` (celular conectado) y `beatriz` (por conectar) son Administradoras ficticias solo en local, en `db/seed/local`. No van en la semilla de staging: allí la primera la crea el comando de R18.
- **Antes de dar accesos delicados a la app:** Keycloak recuerda 12 horas a quien entró en un navegador y `/mobile` todavía no exige escribir la contraseña en ese momento, como sí hace la web (`RecentLoginValidator`). Hoy la app no tiene ningún acceso delicado.
- T038: E33 se prueba con Beatriz y no con Silvia, porque Contador todavía no tiene ningún módulo delicado construido.

**Checkpoint**: Administración ya se puede abrir con seguridad.

---

## Phase 5: User Story 3 - Crear un usuario y darle sus perfiles (Priority: P1)

**Goal**: Elena crea cuentas, entrega una contraseña temporal y decide dónde vale cada perfil.

**Independent Test**: crear a Rocío, entrar con su contraseña temporal, cambiarla, agregarle un segundo perfil y quitárselo.

### Tests for User Story 3 ⚠️

- [x] T039 [P] [US3] Pruebas de crear: datos válidos, usuario repetido aunque esté de baja, reintento sin duplicar y cada corte entre Keycloak y PostgreSQL (`CU19_E18`, `CU19_E21`, `CU19_E22`) en `test/identity/application/CreateUserIT.java`
- [x] T040 [P] [US3] Pruebas de la contraseña temporal: obliga a crear una propia, rechaza las reglas de FR-022, vence a las 24 horas y no aparece en registros, en `platform.event_publication` ni en `audit.audit_entry` (`CU19_E19`, `CU19_E20`) en `test/identity/application/TemporaryPasswordIT.java`
- [x] T041 [P] [US3] Pruebas de asignar: vista previa, varios perfiles y sucursales, quitar, perfil inactivo, dato corregido y versión (`CU19_E23`, `CU19_E24`, `CU19_E25`) en `test/identity/application/UserProfilesIT.java`
- [x] T042 [P] [US3] Pruebas de la lista: búsqueda, filtro, orden por atención y Keycloak caído (`CU19_E26`) en `test/identity/application/ListUsersIT.java`
- [x] T043 [P] [US3] Pruebas de contrato de las operaciones de usuarios en `test/identity/infrastructure/web/UsersContractTest.java`

### Implementation for User Story 3

- [x] T044 [US3] Dominio de `UserAccount`, `Username`, `Assignment` y `TemporaryPassword` en `identity/domain/user/` según `data-model.md` `app_user.username`, `app_user.display_name`, `app_user.email`, `user_profile.branch_id` y `temporary_password.expires_at`, con el generador de R13
- [x] T045 [US3] `AccessLock` (R6): un cambio de accesos a la vez y contexto releído, en `identity/application/port/out/AccessLock.java` y dentro de `identity/application/AccessChange.java`. La lectura única de `RequestAccess` ya pasó al comprobar el permiso: tras el bloqueo hace falta otra, por JDBC, con su prueba de dos cambios a la vez
- [x] T046 [US3] `createUser` con el orden de research R12 (FR-015, FR-021) en `identity/application/CreateUser.java`, y el trabajo que vence contraseñas en `identity/infrastructure/scheduling/ExpireTemporaryPasswordsJob.java`
- [x] T047 [US3] `previewUserProfiles`, `replaceUserProfiles` y `updateUserData` en `identity/application/`, con motivo, `If-Match` y evento (FR-016, FR-017, FR-036)
- [x] T048 [US3] `listUsers` y `getUser` (estado con bloqueo, módulos, último ingreso; FR-019) en `identity/application/ListUsers.java` e `identity/application/GetUser.java`; `listProfiles` en `identity/application/ListProfiles.java`
- [x] T049 [US3] Comandos `--techstore.admin=crear` y `recuperar` en `identity/infrastructure/startup/AdminAccountCommand.java`, con su prueba en `test/identity/infrastructure/startup/AdminAccountCommandIT.java` y el procedimiento en `docs/operacion/recuperar-administrador.md` (research R18)
- [x] T050 [P] [US3] Página «Crea tu contraseña» en `infra/keycloak/themes/techstore/login/`, con las reglas que faltan a la vista (FR-021, FR-022)
- [x] T051 [P] [US3] Componentes `page-header`, `filter-bar`, `data-table`, `paginator`, `side-panel`, `form-field`, `dialog` (Angular CDK), `badge`, `switch`, `secret-box` y `action-button` en `web/libs/ui/`, con Storybook, pruebas y teclado (SC-008)
- [x] T052 [US3] Pantalla Usuarios: lista, ficha, crear, contraseña visible una vez, cambiar perfiles y corregir datos en `web/app/usuarios/` (skill `pantalla-crud`), con pruebas de cada error en su campo (FR-039)
- [x] T053 [US3] Prueba de navegador de crear a Rocío, su primer ingreso y sus perfiles (`CU-19-E18` a `CU-19-E26`, `CU-19-E35`) en `tests/e2e/test_cu19_usuarios.py`

**Ajustes al construir** (2026-12-22):
- T039 a T043: las pruebas se escribieron junto con el código y no antes. Para comprobar que la de dos cambios a la vez (R6) sirve, se quitó la segunda lectura de `AccessChange`: la prueba falló y se devolvió el código.
- T045: el turno es `pg_advisory_xact_lock(190001)` en `JdbcAccessLock`, para todo cambio de accesos. `PhoneRemovalWriter` también lo usa ahora.
- T046: la contraseña temporal vence en Keycloak: si la persona todavía no creó la suya, se borra su credencial. Si Keycloak no responde, la fila queda y se reintenta al minuto siguiente.
- T046: los pasos de R12 están en `AccountCreation`, que comparten la pantalla y el comando de R18. La cuenta de Keycloak lleva el atributo `erp_key`, solo para la cuenta de servicio, y un reintento adopta la que tenga la misma clave.
- T048: la lista y la ficha están juntas en `ViewUsers.java`, porque comparten la visibilidad por sucursal y el recorte de FR-034. `allowedActions` solo trae lo que ya existe: `EDIT_DATA`, `ASSIGN` y `REMOVE_PHONE`. El resto llega con US6. La ficha todavía no trae `lock`, `sessions` ni `delegation`: llegan con US6 y US7.
- T049: el comando va en `identity/infrastructure/startup/`, porque corre al arrancar y esa capa ya solo puede usar puertos de entrada. Para no abrir puertos arranca con `server.port=-1`: sin la web, las cadenas de seguridad no se pueden armar.
- T050: el Keycloak de las pruebas monta el tema del repositorio (`KeycloakTestConfig`), así que las pruebas ven las mismas páginas que la tienda.
- `LAST_ADMINISTRATOR` se revisa al quitar perfiles desde US4 (T065).
- T051: `dialog` usa el `<dialog>` del navegador y no Angular CDK: deja el teclado dentro, cierra con Esc y devuelve el foco sin sumar una dependencia, que además iría en otra rama. Las columnas de `data-table` se dan por tamaño (`narrow`, `wide`) y no por ancho libre, porque el lint prohíbe estilos sueltos.
- T052: la pantalla usa sus propios tipos en `usuarios/models.ts`, porque solo `data/` puede usar `api-client`. La ficha muestra perfiles, sucursales, módulos y el último ingreso; el bloqueo, las sesiones y la delegación llegan con US6 y US7. «Corregir datos» y «Cambiar perfiles» salen según `allowedActions` del servidor.
- T053: Rocío ya existe en los datos de ejemplo, así que la prueba crea a «Carla Quispe» con un usuario nuevo en cada corrida. Elena (Administradora) entra con su código; Luis, sin el permiso, no ve el módulo y su dirección dice «Sin acceso» (cumple la nota de T027). Además de crear, la prueba cubre el usuario ocupado, el motivo obligatorio, cambiar perfiles y el primer ingreso con «Crea tu contraseña».
- `OwnDataIT` (H1-E19): `/api/users/{id}` ya existe en la web; sin `user:view` responde 403 y no 404, siempre sin datos de la otra persona.
**Checkpoint**: una persona nueva trabaja sin ayuda de un técnico.

---

## Phase 6: User Story 2 - Crear y cambiar un perfil (Priority: P1)

**Goal**: Elena arma perfiles por partes y ve el efecto antes de guardar.

**Independent Test**: crear un perfil vacío y otro copiado, cambiarlos, revisar el resumen y comprobar el efecto en una persona que lo usa.

### Tests for User Story 2 ⚠️

- [x] T054 [P] [US2] Pruebas de dominio: «Ver» con el resto, límites, nombre sin tildes ni mayúsculas, copia independiente y diferencias (`CU19_E9`, `CU19_E10`, `CU19_E11`, `CU19_E16`) en `test/identity/domain/profile/ProfileTest.java`
- [x] T055 [P] [US2] Pruebas de integración: los doce iniciales, resumen con personas y código, motivo, efecto en la solicitud siguiente, apagar y encender (`CU19_E8`, `CU19_E13`, `CU19_E14`, `CU19_E17`, `CU19_E37`) en `test/identity/application/ProfilesIT.java`. Con Compras sin contratar, cambiar otro módulo conserva lo que el perfil tenía en Compras (`RFLIC01_E12`) y agregar un permiso de Compras se rechaza y no cambia nada (`RFLIC01_E15`)
- [x] T056 [P] [US2] Pruebas de contrato de las operaciones de perfiles y del catálogo en `test/identity/infrastructure/web/ProfilesContractTest.java`. El catálogo y el perfil no nombran lo no contratado (`RFLIC01_E14`)

### Implementation for User Story 2

- [x] T057 [US2] Dominio de `Profile`, `ProfileName`, `Limits` y `ProfileDiff` (FR-007, FR-008, FR-010) en `identity/domain/profile/` según `data-model.md` `profile.name`, `profile.status`, `profile_permission.permission_code` y `profile_limit.value`
- [x] T058 [US2] `createProfile`, `getProfile`, `updateProfile`, `previewProfileChange`, `deactivateProfile` y `activateProfile` (FR-011, FR-013, FR-036) en `identity/application/`, e `identity/infrastructure/web/ProfilesController.java`. Al guardar, lo no contratado se conserva y agregarlo recibe el mismo 422 que un permiso que no existe (specs/008, FR-009 y FR-010)
- [x] T059 [US2] `getPermissionCatalog` en `identity/application/GetPermissionCatalog.java`, que lee de `identity.v_permission` y no trae módulos, permisos ni límites no contratados (specs/008, `RF-LIC-01-E14`)
- [x] T060 [P] [US2] Componentes `level-picker`, `banner` y `tabs` en `web/libs/ui/`, con Storybook, pruebas y teclado
- [x] T061 [US2] Pantalla Perfiles y permisos: lista, crear, un módulo a la vez, límites, revisar cambios, descartar y apagar en `web/app/perfiles/`, con pruebas de componentes con todos los módulos del prototipo (`CU-19-E11` a `CU-19-E16`). Muestra solo los módulos y límites que trae el catálogo (specs/008, `RF-LIC-01-E14`)
- [x] T062 [US2] Prueba de navegador con los módulos que existen (`CU-19-E8`, `CU-19-E9`, `CU-19-E11`, `CU-19-E14`, `CU-19-E15`, `CU-19-E17`) en `tests/e2e/test_cu19_perfiles.py`

**Ajustes al construir el servidor** (2026-12-26):
- T057: una copia no trae lo no contratado, lo retirado ni lo que es solo del Administrador.
- T058: enviar lo que ya está guardado responde 200 sin cambio ni registro, aunque la versión sea vieja: es un reintento. Si algo cambia, la versión vieja recibe el 409.
- T058: hasta US7 solo el Administrador cambia perfiles (T036). Por eso a los demás la ficha les trae todas las acciones bloqueadas con `ADMINISTRATOR_ONLY`; el detalle para personas designadas llega con T083. `blockedActions` de la lista sigue vacío hasta entonces.
- T058: `users` de la ficha trae a todos los que tienen el perfil, también a quien está de baja, como dice el contrato; `affectedUsers` de la vista previa, solo a los activos. Al apagar un perfil (T061), la pantalla debe tenerlo en cuenta.
- T058: el catálogo del arranque esperaba con otro turno; ahora usa el mismo que todo cambio de accesos (R6).
- T058: las solicitudes se leen tal como las dice el contrato: `15.5` o `"20"` donde va un entero, o un campo que no existe, responden 422 en ese campo. Vale para toda la web y la app.
- T059: tres vistas nuevas o cambiadas en `V202612261612__identity_profile_views.sql`: `v_module_limit`, `v_menu_opening` y `v_profile_limit`. Un límite que ningún módulo contratado fija no se ve ni rige; vuelve con su módulo.
- T066: los pares incompatibles ya salen del catálogo y de la vista previa (`CU19_E30` en `ProfileTest`), porque el contrato los exige aquí. Falta declararlos en cada módulo que llegue y la prueba de punta a punta.
- Contrato 0.3.1: `PermissionCode` acepta de dos a cuatro partes (`sale:void`, `commission:read:self`). Sin ese tope, un código de unos 4 KB agotaba la pila del servidor y respondía 500 a cualquier persona con sesión; ahora responde 422.

**Ajustes al construir la pantalla** (2026-12-28):
- T060: `ts-tabs` queda listo en la librería, pero la pantalla aún no lo usa: Comparar, Designados e Historial llegan con US7 y US8.
- T061: la lista no dice cuál es el perfil Administrador (`blockedActions` vacío hasta T083). Su interruptor se ve encendido como los demás y, al tocarlo, avisa que ese perfil no se apaga. Dentro del perfil sí sale bloqueado.
- T061: al apagar, los nombres salen de `affectedUsers` de la vista previa, sin quien está de baja; si la persona no puede editar perfiles, de `users` de la ficha.
- T061: ante un choque de versión, la ventana dice quién lo cambió y a qué hora, y conserva lo escrito. «Cargar esa versión» y los avisos de riesgo siguen en T067.
- T061: el rechazo del servidor, el guardado en curso, los textos con datos y las fechas pasaron de Usuarios a `libs/auth` y `libs/ui`, para las dos pantallas.
- T062: los dos módulos que existen piden código. Por eso el efecto en otra persona se prueba con Beatriz, que entra con código y deja de ser Administradora durante la prueba.

**Checkpoint**: la tienda reparte los permisos a su manera.

---

## Phase 7: User Story 4 - Evitar errores que dejan la tienda sin control (Priority: P1)

**Goal**: siempre queda una Administradora, se avisan los riesgos y los cambios no se pisan.

**Independent Test**: intentar cada caso desde la pantalla y enviando la solicitud directo al servidor.

### Tests for User Story 4 ⚠️

- [x] T063 [P] [US4] Pruebas de `AdministratorPolicy` (`CU19_E27`, `CU19_E28`, `CU19_E29`) en `test/identity/domain/policy/AdministratorPolicyTest.java`
- [x] T064 [P] [US4] Pruebas de concurrencia: dos Administradoras que se quitan el perfil a la vez y dos guardados del mismo perfil (`CU19_E31`, FR-030) en `test/identity/application/ConcurrentAccessChangesIT.java`

### Implementation for User Story 4

- [x] T065 [US4] `identity/domain/policy/AdministratorPolicy.java`, aplicada en asignar, dar de baja, editar y desactivar perfiles (RN-25, FR-027)
- [x] T066 [US4] Pares incompatibles declarados en el catálogo y devueltos por `previewProfileChange` (`CU19_E30`, FR-012) en `identity/domain/access/PermissionCatalog.java`
- [x] T067 [US4] Choque de versión en las dos pantallas, con quién, a qué hora y «Cargar su versión», avisos de riesgo y los textos de `LAST_ADMINISTRATOR` y `OWN_ACCOUNT`, también los de la vista previa en `assignments`, en `web/app/perfiles/` y `web/app/usuarios/`
- [x] T068 [US4] Prueba de navegador y de solicitudes directas (`CU-19-E27` a `CU-19-E32`) en `tests/e2e/test_cu19_perfiles.py`

**Ajustes al construir el servidor** (2026-12-28):
- T063: la regla del perfil Administrador que ya estaba en `Profile` (conserva Usuarios y Perfiles, no se apaga) pasó a `AdministratorPolicy`, para que todo RN-25 esté en un lugar.
- T064: sin la regla, dos Administradoras que se quitaban el perfil a la vez dejaban la tienda sin ninguna. Las otras dos pruebas ya pasaban; para comprobar que sirven se quitaron la segunda lectura de `AccessChange` y la revisión de versión: fallaron y se devolvió el código.
- T065: quitar el perfil a la última responde 409 `LAST_ADMINISTRATOR`, venga de quien venga; quitárselo a sí misma habiendo otra, 403 `OWN_ACCOUNT`. La vista previa dice las dos cosas con 422 en `assignments`: nadie intentó guardar, así que no queda como intento rechazado. La de perfiles hace lo mismo en `permissions` cuando el Administrador perdería lo que necesita (`CU19_E29`).
- T065: al guardar, el 403 queda en el registro y los 409 (`LAST_ADMINISTRATOR`, `ADMINISTRATOR_PROFILE_PROTECTED`) no, porque FR-037 pide los rechazos por falta de permiso.
- T081: `NoEscalationPolicy` va antes que `requireAdministratorStays`; si no, la respuesta le diría a una persona designada quién es la única Administradora.
- T065: «dar de baja» todavía no existe. T073 llama a `AccessChange.requireAdministratorStays` sin perfiles restantes, ya con el turno, y T070 lo prueba.
- T066: ningún módulo construido tiene pares. Se prueba con Compras publicado como lo hará su módulo (`SeparationOfDutiesIT`). Cada módulo declara el suyo al llegar: Compras, Inventario y Personal (RN-26). Su `label` completa «la misma persona podrá…».

**Ajustes al construir las pantallas** (2026-12-28):
- T067: el botón dice «Cargar su versión», como en el prototipo aprobado. En Perfiles el aviso va en la pantalla, con los cambios propios a la vista y «Revisar cambios» apagado; en Usuarios va dentro de la ventana y recibe el foco.
- T067: apagar un perfil que ya estaba apagado, o encender uno encendido, responde 200 sin comparar versiones (T063). Si el contenido ya no es el que se vio, la pantalla lo trata como un choque; antes adoptaba esa versión y el guardado siguiente borraba el cambio de la otra persona.
- T067: los avisos de riesgo solo están en Perfiles. La vista previa de los perfiles de una persona no los trae en el contrato.
- T067: E29 no tiene «Deshacer», porque la pantalla no ofrece esas acciones: salen apagadas. El texto queda para un rechazo al guardar.
- T067: mientras se guarda, la ventana no se cierra, y al cancelar no queda lo escrito para la siguiente vez.
- T068: E30 no tiene prueba de navegador porque ningún módulo construido declara pares. Lo cubren `perfiles.page.spec.ts` y `SeparationOfDutiesIT`; falta con el primer módulo que los traiga.

**Checkpoint**: ningún error de administración deja la tienda fuera del sistema.

---

## Phase 8: User Story 6 - Cuidar las cuentas: bloqueo, contraseña, sesiones y baja (Priority: P1)

**Goal**: Elena ayuda a quien no puede entrar y corta el acceso de quien se va.

**Independent Test**: bloquear una cuenta, desbloquearla, dar una contraseña temporal, cerrar sesiones, dar de baja y reactivar.

### Tests for User Story 6 ⚠️

- [x] T069 [P] [US6] Pruebas del bloqueo con Keycloak real: 5 fallos, también de código, mismo mensaje con un usuario que no existe y desbloqueo (`CU19_E38`, `CU19_E39`) en `test/identity/infrastructure/keycloak/LockoutIT.java`
- [x] T070 [P] [US6] Pruebas de contraseña, sesiones en dos navegadores y app, baja y reactivación, con Keycloak caído incluido (`CU19_E40` a `CU19_E43`), y baja de la última Administradora (409) y de una misma (403), también sin ser Administradora (`CU19_E27`, FR-027) en `test/identity/application/AccountCareIT.java`
- [x] T071 [P] [US6] Pruebas de `SensitiveAccountPolicy` y de las acciones sobre uno mismo (`CU19_E44`, FR-028, FR-029) en `test/identity/domain/policy/SensitiveAccountPolicyTest.java`

### Implementation for User Story 6

- [x] T072 [US6] Hora del bloqueo, hora en que podrá entrar y desbloqueo en `identity/infrastructure/keycloak/KeycloakAccounts.java` (research R15, FR-023)
- [x] T073 [US6] `giveTemporaryPassword`, `unlockUser`, `closeUserSessions`, `deactivateUser` y `reactivateUser` en `identity/application/`, con el orden de research R11 (FR-020, FR-021, FR-023). La baja llama a `AccessChange.requireAdministratorStays` y después revisa que no sea la propia cuenta, también para quien no es Administrador (FR-027)
- [x] T074 [US6] `identity/domain/policy/SensitiveAccountPolicy.java` y `allowedActions` en la ficha; la puerta de T036 se abre aquí para usuarios
- [x] T075 [US6] Sesiones abiertas de la persona: `identity/api/OpenSessions.java`, implementada en `channels/webbff/MongoOpenSessions.java`, más las de la app desde Keycloak
- [x] T076 [P] [US6] Aviso «Espera 15 minutos» en la página de ingreso y la de código, igual exista o no la cuenta, en `infra/keycloak/themes/techstore/login/`
- [x] T077 [US6] Ficha completa: bloqueo, contraseña, cambió de celular, sesiones, baja y reactivar en `web/app/usuarios/`
- [x] T078 [US6] Prueba de navegador (`CU-19-E36`, `CU-19-E38` a `CU-19-E44`) en `tests/e2e/test_cu19_cuentas.py`; borrar `tools/usuarios/desactivar-usuario.ps1` y `tests/e2e/test_h1_desactivar_usuario.py`, que esta pantalla reemplaza, y quitar la carpeta `tools/usuarios/` del mapa de `README.md` y del árbol de `docs/03` §2

**Ajustes al construir el servidor** (2026-12-28):
- T069: cinco fallos separados por más de un segundo bloquean 15 minutos. Dos fallos en menos de un segundo, que solo hace un programa, bloquean 60 segundos desde el segundo: es otra regla de Keycloak y se deja así. La ficha muestra la hora real en los dos casos.
- T070: en esta PC el reloj de Docker va a veces medio segundo adelantado del de Windows. La prueba espera a que el inicio de la sesión ya haya pasado; en el servidor los dos usan el mismo reloj.
- T073: `AccessChange.forbidSelf` se quitó. La regla sobre uno mismo vive en `SensitiveAccountPolicy`, con las demás.
- T074: la puerta de T036 se abrió para cuidar cuentas y editar datos. Crear cuentas y asignar perfiles siguen solo para el Administrador hasta US7 (T081, T083).
- T070: dar una contraseña también quita el bloqueo (research R13); sin eso, E40 fallaba con quien llegaba bloqueado.
- T071: nadie se desbloquea a sí mismo. Con una sesión robada se podría probar la contraseña sin límite. Una Administradora sola espera los 15 minutos.
- T074: para decidir quién maneja una cuenta cuentan también los accesos delicados que hoy están apagados (`v_sensitive_person`). Si no, alguien podría quedarse con la cuenta antes de que vuelvan.
- T083: quien ve usuarios en una sucursal y asigna en otra vería hoy los datos de cuenta de las dos (FR-034). Se decide por persona en T083, en la ficha y en la lista; hasta entonces solo asigna el Administrador.
- Por decidir antes de producción: la página «Crea tu contraseña» que quedó abierta (research R13), y si una cuenta que recibe su primer acceso delicado debe estrenar contraseña dada por el Administrador.
- T076: el aviso reemplaza el formulario, como en `web-acceso.html`. Cuenta por usuario y por pestaña; volver a cargar la página no suma, entrar bien borra los fallos y solo sale tras un fallo. Si a la persona la desbloquearon y se equivoca otra vez en esa misma pestaña, lo ve aunque no esté bloqueada: «Volver» y la contraseña correcta la dejan entrar. En otro navegador se ve el mensaje de siempre (caso límite).

**Ajustes al construir la pantalla** (2026-12-29):
- T077: cada botón sale según `allowedActions`. «Historial» llega con la historia 8 e «Ir a Mi cuenta», cuando exista esa página.
- T077: el contrato pide decir que se comprobó a la persona antes de quitar el celular. La ventana lleva el interruptor «Ya confirmé que es…», agregado también al prototipo.
- T077: dice «Falló varias veces», no «5 veces», porque dos fallos en menos de un segundo también bloquean.
- T077: mientras «Desbloquear ahora» o «Cerrar todas» esperan, el resto de la ficha queda apagado. Si no, la respuesta traería la versión de otra persona y el siguiente guardado pisaría su cambio sin avisar (FR-030).
- T077: al insistir con Esc, el navegador cierra la ventana aunque se le pida que no. `ts-dialog` la vuelve a abrir mientras siga pedida; si no, se perdería la contraseña.
- T078: la prueba va en su propio archivo, aparte de crear y asignar. También comprueba que la app no puede renovar su sesión después de reactivar la cuenta.
- T078: quien no es Administrador no ve en la lista a quien tiene solo ese perfil, porque no lleva sucursal. En la prueba de `CU-19-E44`, Elena recibe además un perfil en Miraflores.

**Checkpoint**: parte P1 completa; el sistema se puede usar con personas reales.

---

## Phase 9: User Story 7 - Designar a quien ayuda con los perfiles (Priority: P2)

**Goal**: Ana administra los perfiles de Miraflores sin dar más de lo que tiene.

**Independent Test**: designar a Ana, hacer cada cosa permitida y cada cosa prohibida, también directo al servidor, y retirarle el encargo.

### Tests for User Story 7 ⚠️

- [ ] T079 [P] [US7] Pruebas de `NoEscalationPolicy` con una tabla de casos, incluidos perfiles que se usan en otra sucursal (`CU19_E46`, `CU19_E47`, `CU19_E48`, `CU19_E50`, SC-004) en `test/identity/domain/policy/NoEscalationPolicyTest.java`
- [ ] T080 [P] [US7] Pruebas de designar, aviso, lista recortada, retirar y baja de una persona designada (`CU19_E45`, `CU19_E49`, `CU19_E51`) en `test/identity/application/DelegationIT.java`

### Implementation for User Story 7

- [ ] T081 [US7] `identity/domain/policy/NoEscalationPolicy.java` y `Delegation` en `identity/domain/user/` según `data-model.md` `profile_delegation.permission_code` y `app_user.delegation_notice`; la puerta de T036 se retira (RN-28, FR-032, FR-033). `RequestAccess` suma las designaciones, como ya hace `v_user_access`, y `AccessDecisionIT` las compara
- [ ] T082 [US7] `saveProfileDelegation`, `revokeProfileDelegation`, `listProfileDelegations` y `dismissDelegationNotice` en `identity/application/`, `identity/infrastructure/web/DelegationsController.java` e `identity/infrastructure/web/MyAuthorizationController.java` (FR-031, FR-035, FR-036)
- [ ] T083 [US7] `blockedActions`, `grantablePermissions` y `grantableLimits` en las respuestas de perfiles, y los campos que no ve quien solo asigna en `identity/application/ListUsers.java` e `identity/application/GetUser.java` (FR-034)
- [ ] T084 [US7] Designados, aviso al entrar, botones apagados con su razón y Usuarios recortado en `web/app/perfiles/`, `web/app/usuarios/` y `web/app/shell.ts`
- [ ] T085 [US7] Prueba de navegador y de solicitudes directas (`CU-19-E45` a `CU-19-E51`) en `tests/e2e/test_cu19_perfiles.py`

**Checkpoint**: otra persona ayuda sin poder excederse.

---

## Phase 10: User Story 8 - Comparar, probar y ver quién cambió qué (Priority: P2)

**Goal**: decidir con más información y saber quién dio cada acceso.

**Independent Test**: comparar dos perfiles con diferencias conocidas, abrir «Ver como este perfil» con cambios sin guardar y revisar el historial después de varios cambios.

### Tests for User Story 8 ⚠️

- [ ] T086 [P] [US8] Pruebas del historial: orden, antes y después, motivo, cambios del sistema y solo lo que la persona puede ver (`CU19_E54`, `CU19_E55`, SC-005) en `test/audit/application/ListHistoryIT.java`

### Implementation for User Story 8

- [ ] T087 [US8] `listProfileHistory` y `listUserHistory` en `audit/application/ListHistory.java` y `audit/infrastructure/web/HistoryController.java`, con la visibilidad de `IdentityApi`
- [ ] T088 [P] [US8] Componente `history-panel` en `web/libs/ui/`, con Storybook y pruebas
- [ ] T089 [US8] Comparar, «Ver como este perfil» e historiales en `web/app/perfiles/` y `web/app/usuarios/`, con pruebas `CU-19-E52` y `CU-19-E53` (FR-014)
- [ ] T090 [US8] Prueba de navegador (`CU-19-E52` a `CU-19-E55`) en `tests/e2e/test_cu19_perfiles.py`

**Checkpoint**: CU-19 completo.

---

## Phase 11: Polish & Cross-Cutting Concerns

- [ ] T091 [P] Rendimiento de las búsquedas y las fichas con 300 personas y 50 perfiles (SC-006) con `@Tag("perf")` en `test/identity/AccessPerformanceTest.java`, que ya mide el tiempo de armar el contexto (research R2)
- [ ] T092 [P] 50 cambios seguidos que rigen en 60 segundos o menos (SC-002) en `tests/e2e/test_cu19_usuarios.py`
- [ ] T093 [P] Barrido de las 27 operaciones sin sesión, sin permiso y desde otra sucursal (SC-003, SC-004) en `test/channels/EveryOperationDeniedIT.java`
- [ ] T094 [P] Teclado y contraste de todas las pantallas nuevas (SC-008, RNF-13) en `tests/e2e/`
- [ ] T095 Recorrido de `quickstart.md` en staging, con la prueba de tiempo con personas (SC-001) y su resultado anotado en `specs/007-cu-19-usuarios-perfiles/quickstart.md`
- [ ] T096 Documentos al día: `docs/02-diseno-sistema.md`, `docs/manual-comandos.md`, `tests/README.md`, `CHANGELOG.md` y `docs/indice-spec.md`

### Antes de producción (revisión de seguridad del 2026-12-16; cada una necesita la decisión de una persona)

- [ ] T097 Guardar fuera de PostgreSQL la última posición y huella revisadas del registro, y dar error si baja o cambia: hoy se puede recortar el final reponiendo una copia antigua
- [ ] T098 Avisar si pasan 26 horas sin una revisión correcta del registro o si un evento lleva más de 10 minutos sin entregarse
- [ ] T099 Separar el usuario de la base que aplica migraciones del que usa el servidor, sin permiso para cambiar ni borrar `audit.audit_entry`
- [ ] T100 Elegir la clave del registro según `key_id`, para poder cambiarla
- [ ] T101 Decidir si la entrada del registro se guarda en la misma transacción del cambio, en lugar de llegar por un evento (R8 y R9)
- [ ] T102 Frenar a quien repite solicitudes rechazadas: cada 403 agrega una fila que no se borra y espera turno en `audit.audit_head`. Límite por usuario en Traefik (`docs/02` §3.4), tiempo máximo de espera y decidir si las repeticiones se juntan en una entrada (precisa FR-037)

---

## Dependencies & Execution Order

- **Setup** → **Foundational** → US1 → US5 → US3 → US2 → US4 → US6 → US7 → US8 → **Polish**. Las tareas T091 a T094 se pueden adelantar con la historia que las hace posibles.
- US1 solo necesita la base. US5 necesita US1 (el contexto). US3 necesita US5 (cliente de Keycloak y corte de sesiones). US2 necesita los componentes de US3. US4 cierra reglas de US2 y US3. US6 necesita US3. US7 necesita US2 y US6. US8 necesita US2 y US3.
- Dentro de cada historia: pruebas que fallan → dominio → casos de uso → controladores → web → navegador. Entre repositorios: primero la base en `main`, después `techstore-web` con el contrato copiado.

## Parallel Example: User Story 3

```text
Juntas, antes de implementar: T039, T040, T041, T042 y T043 (archivos de prueba distintos).
Después, en paralelo: T050 (página de Keycloak) y T051 (componentes de ui), mientras avanza T044 → T048.
```

Límite del proyecto: dos historias y dos suites con base de datos a la vez.

## Implementation Strategy

1. **MVP**: Setup, Foundational y US1. Con perfiles cargados por datos de ejemplo, cada persona ve solo lo suyo.
2. **Parte P1**: US5, US3, US2, US4 y US6. Con esto el Administrador trabaja solo y las cuentas están protegidas.
3. **Parte P2**: US7 y US8. Si el Sprint 3 no alcanza, pasan al Sprint 4 sin bloquear el catálogo.
4. Cada parte se demuestra en staging antes de empezar la siguiente.
