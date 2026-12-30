---
description: "Tareas de los equipos de la app (CU-08, Parte A, Sprint 3)"
---

# Tasks: Equipos de la app (CU-08, Parte A, Sprint 3)

**Input**: `specs/009-cu-08-equipos-mi-cuenta/` ([plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md))

**Alcance**: Parte A, historias 1 a 3 (CU-08-E1 a E24 y E63). La Parte B, aprobada el 2026-12-29, tendrá su propio plan y sus propias tareas.

**Prerequisites**: CU-19 hasta la historia 6, ya en `develop`. Prototipos `web-usuarios.html` y `app-acceso.html`, con las vistas nuevas aprobadas antes de construir cada pantalla.

**Tests**: obligatorias por la constitución (principio IV, TDD). Cada prueba lleva el ID de su escenario (`CU-08-E<n>`; en Java, `CU08_E<n>_…`), se escribe primero y debe fallar antes de implementar.

**Organization**: un PR por historia en cada repositorio; las fases 1 y 2 van antes, en su propio PR de la base. Primero la base, después la web y la app. Commits atómicos con id `CU-08`. Antes de cada PR corren `reviewer` y `security-reviewer`. Agentes: `contract-designer` (contratos), `backend-implementer` (backend), `angular-implementer` (web), `android-implementer` (app), `devops-agent` (infraestructura), `ux-designer` (prototipos), `disenador-sistema` (`docs/02` y UML), `arquitecto` (ADR) y `qa-engineer` (navegador y mediciones).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (otros archivos, sin dependencias pendientes)
- **[Story]**: historia de usuario de `spec.md` (US1 a US3)

## Path Conventions

- Backend: `backend/src/main/java/com/techstore/<módulo>/…` (abreviado `identity/…`, `audit/…`, `channels/…`); pruebas en `backend/src/test/java/com/techstore/…` (abreviado `test/…`); migraciones en `backend/src/main/resources/db/migration/identity/`
- Web (repositorio `techstore-web`): `web/projects/erp-admin/src/app/…` (abreviado `web/app/…`) y `web/libs/`
- App (repositorio `techstore-app`): `mobile/<módulo>/src/main/kotlin/com/techstore/…`; en las tareas se escribe el módulo y el archivo (`mobile/core/security`: `DeviceKey.kt`)
- Contrato: `contracts/` (solo lo edita `contract-designer`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: dibujos aprobados, clave del servidor y formato de la firma.

- [X] T001 [P] Dibujar en `prototipos-v2/web/web-usuarios.html` lo que falta de Dispositivos para la historia 1: cuadro QR junto al código, elegir a la persona dueña, lista vacía, «Lo rechazó» en la ficha, y un ejemplo válido de quién registró Caja 3 (agente `ux-designer`)
- [X] T002 [P] Dibujar en `prototipos-v2/app/app-acceso.html` la espera de 15 minutos, el aviso sin conexión y la lectura del QR (agente `ux-designer`)
- [X] T003 Pasar `python tests/prototipos/verificar_prototipos.py` y obtener la aprobación de una persona para T001 y T002; anotarla en `specs/009-cu-08-equipos-mi-cuenta/spec.md`, sección «Pantallas». Sin ella no empiezan T036 ni T041 a T043
- [X] T004 [P] Incorporar el formato de la firma: copiar `specs/009-cu-08-equipos-mi-cuenta/contracts/device-signature.md` a `contracts/device-signature.md` y su ejemplo comprobado a `contracts/examples/device-signature.json` (agente `contract-designer`)
- [X] T005 [P] Clave `TECHSTORE_DEVICE_CODE_KEY`: generarla en `infra/compose/entorno.ps1`, declararla en `backend/src/main/resources/application-{local,staging,prod}.yml`, y documentarla sin valores en `infra/compose/.env.example`, `infra/compose/README.md` e `infra/README.md`; ampliar `tests/infra/test_h1_01_entorno.py`, `tests/infra/test_h1_18_imagen.py` y `tests/e2e/sistema.py` (agente `devops-agent`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: tablas, permisos, evento y firma. Lo único que se ve es «Dispositivos» en la pantalla de Perfiles (T011), con cuatro permisos que no abren nada hasta la historia 1.

**⚠️ CRITICAL**: ninguna historia empieza antes de terminar esta fase. Va en su propio PR de la base.

- [X] T006 [P] Pruebas de las tablas: nombre repetido, celular sin dueña, motivo sin quitar, número de un solo uso repetido y clave repetida se rechazan en la base, en `test/identity/infrastructure/persistence/DeviceSchemaIT.java`
- [X] T007 Migración `V<fecha>__identity_devices.sql` con las cinco tablas, sus `CHECK`, únicos parciales e índices, según `data-model.md`: `device_code.id`, `device_code.created_by`, `device_code.created_at`, `device_code.branch_id`, `device_code.use`, `device_code.name`, `device_code.name_key`, `device_code.assigned_user_id`, `device_code.code_hash`, `device_code.expires_at`, `device_code.used_at`, `device_code.cancelled_at`, `device_code.cancelled_by`; `device.id`, `device.branch_id`, `device.use`, `device.name`, `device.name_key`, `device.assigned_user_id`, `device.created_by`, `device.code_created_at`, `device.registered_at`, `device.model`, `device.public_key`, `device.key_id`, `device.status`, `device.decided_by`, `device.decided_at`, `device.removed_by`, `device.removed_at`, `device.removal_reason`, `device.last_seen_at`; `device_request.key_id`, `device_request.nonce`, `device_request.received_at`; `device_session.session_id`, `device_session.started_at`; `device_code_attempt.source`, `device_code_attempt.failures`, `device_code_attempt.window_started_at` y `device_code_attempt.blocked_until`
- [X] T008 [P] Pruebas de la firma con `contracts/examples/device-signature.json`: el ejemplo se acepta, sus tres palabras coinciden, y cambiar método, dirección, parámetros, cuerpo, token, `Idempotency-Key`, `If-Match`, tipo de contenido, hora o número la invalida; una clave que no es P-256 se rechaza, en `test/identity/domain/device/SignedRequestTest.java` y `test/identity/domain/device/DeviceKeyTest.java`
- [X] T009 Dominio de la firma en `identity/domain/device/SignedRequest.java` y `identity/domain/device/DeviceKey.java`, solo con `java.security` (research R1 y R7); `identity/domain/user/PasswordWords.java` entrega la palabra de una posición sin cambiar el orden de la lista
- [X] T010 [P] Prueba que fija el orden de `backend/src/main/resources/identity/palabras-contrasena.txt` por su resumen, en `test/identity/domain/device/DeviceWordsTest.java`
- [X] T011 [P] Pruebas del catálogo: «Dispositivos» aparece en Administración con sus cuatro permisos delicados, solo el Administrador los recibe de inicio y `device:enroll` no se ofrece en ningún perfil, en `test/identity/application/SyncPermissionCatalogIT.java`; sumar `device:enroll` a `BASE` en `test/architecture/PermissionDeclaredTest.java`
- [X] T012 Módulo `devices` y permisos `DEVICE_VIEW`, `DEVICE_CREATE`, `DEVICE_APPROVE`, `DEVICE_REVOKE` y `DEVICE_ENROLL` en `identity/api/IdentityPermissions.java` (`data-model.md`, «Cambios en lo que existe»; FR-031)
- [X] T013 [P] Esquema `contracts/events/device-changed.json` según `specs/009-cu-08-equipos-mi-cuenta/contracts/events.md` (agente `contract-designer`)
- [X] T014 Evento `DeviceChanged` en `identity/api/events/DeviceChanged.java` y su registro con tipo `DEVICE` en `audit/infrastructure/event/IdentityEventsListener.java`; ampliar antes `test/identity/api/events/EventContractTest.java` con los seis tipos y la prueba de que ninguno lleva el código, la clave ni las palabras (FR-032)
- [X] T015 [P] Utilidad que firma como un equipo de prueba en `test/channels/mobileapi/TestDevice.java`, con clave propia, hora y número ajustables

**Checkpoint**: la firma se comprueba con el ejemplo del contrato y cada paso de un equipo tiene dónde quedar escrito.

---

## Phase 3: User Story 1 - Registrar un equipo y aprobarlo (Priority: P1) 🎯 MVP

**Goal**: Elena genera un código, la tienda lo usa en la app, comparan tres palabras y Elena aprueba o rechaza.

**Independent Test**: registrar Caja 3 de Centro con un código, comparar las palabras y aprobarla; repetir con un código vencido, uno usado y uno rechazado.

### Contrato (base)

- [X] T016 [US1] Incorporar a `contracts/openapi/admin-api.yaml` las operaciones `listDeviceOwners`, `createDeviceCode`, `cancelDeviceCode`, `listDevices`, `getDevice`, `approveDevice` y `rejectDevice`, y a `contracts/openapi/mobile-api.yaml` `registerDevice` y `getMyDevice`, con ejemplos en `contracts/examples/devices/` y `info.version` nueva en ambos; el estado `REMOVED`, la acción `REMOVE` y los campos de quitar entran desde ahora para no romper el contrato en la historia 3 (agente `contract-designer`)
- [X] T017 [US1] Generar las interfaces nuevas: sumar `Devices` a `apis` en los dos contratos de `backend/pom.xml`

### Tests for User Story 1 (primero, deben fallar)

- [X] T018 [P] [US1] Pruebas del dominio: 28 caracteres permitidos, normalización del código, vencimiento a los 15 minutos, pasos de estado, segunda decisión rechazada y «Sin conexión» a las 24 horas, en `test/identity/domain/device/DeviceCodeTest.java` y `test/identity/domain/device/DeviceTest.java`
- [X] T019 [P] [US1] Pruebas de códigos: E1, E2 (también sin tildes, en otra sucursal, y dos personas a la vez), E9 (dueña inactiva o de otra sucursal), anular, y que generar otro anula el anterior; el código no aparece en base, historial ni log, en `test/identity/application/DeviceCodesIT.java`
- [X] T020 [P] [US1] Pruebas del registro por HTTP con `TestDevice`: E3, E6 (cinco causas con la misma respuesta), E7 (también con un código bueno), E8, dos equipos con el mismo código a la vez, aviso con 500 incorrectos entre todos y freno general con 3 000, sucursal cerrada entre medio, y firma, hora, número o `X-Device-Key` malos; ni la clave ni las palabras quedan en el historial ni en el log, en `test/channels/mobileapi/DeviceEnrollmentIT.java`
- [X] T021 [P] [US1] Pruebas de decisión y lista: E4, E5, dos decisiones a la vez con quién y cuándo, orden de la lista, ficha completa y E10 (lista de Miraflores; registro y aprobación para Centro con `403` registrado), en `test/identity/application/DevicesIT.java`
- [X] T022 [P] [US1] Pruebas de contrato de las nueve operaciones, con `422` por campo y `403` sin permiso, en `test/identity/infrastructure/web/DevicesContractTest.java` y `test/identity/infrastructure/web/MobileDevicesContractTest.java`

### Implementation for User Story 1 (base)

- [X] T023 [US1] Dominio `CodeText`, `DeviceCode`, `Device`, `DeviceUse`, `DeviceStatus` y `DevicePresence` en `identity/domain/device/` (`data-model.md`, «Dominio» y «Estados»)
- [X] T024 [US1] Persistencia en `identity/infrastructure/persistence/JdbcDeviceStore.java`, `JdbcDeviceRequests.java` y `JdbcDeviceCodeAttempts.java`, con sus puertos en `identity/application/port/out/`; bloqueo de la sucursal y del código, y cambio de estado condicionado (`data-model.md`, «Concurrencia»)
- [X] T025 [US1] HMAC del código con `TECHSTORE_DEVICE_CODE_KEY` en `identity/infrastructure/security/DeviceCodeSeal.java`, con `ServerSecret.requireStrong` (research R5); el servidor no arranca sin ella, comprobado en `test/ProfilesTest.java`
- [X] T026 [US1] Casos de uso `CreateDeviceCode`, `CancelDeviceCode` y `ListDeviceOwners` en `identity/application/`, con permiso `device:create` y sucursal, y el evento en la misma transacción
- [X] T027 [US1] Casos de uso `RegisterDevice` y `GetMyDevice` en `identity/application/`, con permiso `device:enroll`, repetición sin duplicar (E8) y frenos que se guardan aunque la respuesta sea un error (research R6)
- [X] T028 [US1] Casos de uso `ViewDevices` (lista y ficha) y `DecideDevice` en `identity/application/`, con las acciones permitidas calculadas en el servidor
- [X] T029 [US1] Puerta del equipo: `DeviceGate`, `SignedCall` y `AppDevice` en `identity/api/`, y `DeviceGateService` en `identity/application/`, con el orden de research R8, hora de ±5 minutos, número de un solo uso y último uso cada 5 minutos (R3 y R10)
- [X] T030 [US1] `channels/mobileapi/DeviceSignatureFilter.java` (cabeceras, con rechazo si alguna de las firmadas llega dos veces, cuerpo de hasta 4 KB, códigos `DEVICE_*` en `channels/security/ErrorCodes.java`) y `channels/mobileapi/DeviceEnrollmentSecurityConfig.java`, solo para `POST /mobile/devices` y `GET /mobile/devices/current`; `device:enroll` en `identity/infrastructure/security/IdentityPermissionEvaluator.java` solo con esa credencial
- [X] T031 [US1] Controladores `DevicesController` y `MobileDevicesController` en `identity/infrastructure/web/`, con `@Calls`, `no-store` y `Retry-After`; `deviceId` como tipo `DEVICE` en `channels/security/DeniedAttempts.java`
- [X] T032 [US1] Limpieza cada 10 minutos con ShedLock en `identity/infrastructure/scheduling/CleanDeviceDataJob.java`, con su prueba en `test/identity/infrastructure/scheduling/CleanDeviceDataJobIT.java`
- [X] T033 [P] [US1] Documentos de la historia: RF-SEC-07 en `docs/01-especificacion-tecnica.md`; §2.3, §2.4 y §3.2 en `docs/02-diseno-sistema.md`; precisión 5 de `docs/adr/ADR-004-keycloak-bff.md`; `docs/uml/04-clases-dominio.puml` y la secuencia 12 con su SVG; índice regenerado y línea en `CHANGELOG.md` (agentes `disenador-sistema` y `arquitecto`)
- [X] T084 [US1] Tipo de contenido en la firma: línea 11 en `contracts/device-signature.md` y ejemplo nuevo en `contracts/examples/device-signature.json`, `SignedRequest`, `SignedCall`, `DeviceGateService` y `DeviceSignatureFilter`, con pruebas de cambiarlo, quitarlo, agregarlo y repetirlo (research R1)

### Implementation for User Story 1 (web, con la base ya integrada)

- [X] T034 [P] [US1] Componente `qr-code` en `web/libs/ui/src/qr-code/`, con `uqr` 0.1.3 agregado con pnpm, texto alternativo, historia de Storybook y prueba de que el cuadro contiene `TECHSTORE:EQUIPO:<código>`
- [X] T035 [US1] Copiar el contrato, regenerar el cliente y crear el estado de Dispositivos en `web/app/dispositivos/data/dispositivos.store.ts`, `web/app/dispositivos/models.ts` y `web/app/dispositivos/dispositivos.routes.ts`, con la entrada del menú en `web/app/modules.ts`; consulta cada 5 segundos solo mientras el código está vigente y en pantalla (research R14)
- [X] T036 [US1] Pantallas en `web/app/dispositivos/pages/dispositivos.page.ts` y `web/app/dispositivos/ui/` (`device-list.ts`, `device-panel.ts`, `register-device-form.ts`, `device-code.ts`, `device-words.ts`): lista, lista vacía, ficha, registrar, código con QR, anular, aprobar y rechazar, con sus pruebas de E1 a E5, E9 y E10, botón apagado y errores por campo (FR-033)

### Implementation for User Story 1 (app, con la base ya integrada)

- [X] T037 [P] [US1] Clave del equipo en `mobile/core/security`: `DeviceKey.kt`, P-256 no exportable en el TEE y sin StrongBox (research R2), con prueba en equipo de que no se puede exportar y de que borrar la clave la inutiliza, en `DeviceKeyTest.kt` de `androidTest`
- [X] T038 [US1] Firma en `mobile/core/network`: `auth/DeviceSigner.kt` como *network interceptor*, probada con MockWebServer y con `mobile/contrato/device-signature.json`, copia sin editar del ejemplo de la base junto a `mobile-api.yaml`; firma el `Content-Type` que de verdad sale, con el `charset` que OkHttp agregue; un cliente sin token para las dos operaciones del equipo en `NetworkModule.kt`
- [X] T039 [US1] Estado del registro en `mobile/core/domain` (`device/DeviceRegistration.kt`, `device/DeviceRepository.kt`) y `mobile/core/data` (`device/DeviceRegistrationRepository.kt`), en un archivo cifrado; repetir el envío usa la misma clave (E8), y cerrar sesión o vencer no lo borra (FR-011, E17)
- [X] T040 [P] [US1] Componentes `CodeField.kt` y `ThreeWords.kt` en `mobile/core/designsystem`, accesibles con TalkBack, con sus pruebas
- [X] T041 [US1] Módulo `mobile/feature/device`, incluido en `mobile/settings.gradle.kts`, con `DeviceViewModel.kt` y `DeviceUiState.kt`: sin registrar, por aprobar, aprobado, rechazado, espera y sin conexión, con pruebas de E3 a E8
- [X] T042 [US1] Pantallas `RegisterDeviceScreen.kt`, `PendingDeviceScreen.kt`, `ApprovedDeviceScreen.kt` y `NoAccessScreen.kt` en `mobile/feature/device`; al ser rechazado, borra la clave y el registro y permite empezar con un código nuevo (E5)
- [X] T043 [US1] Lectura del QR con `play-services-code-scanner` 16.1.0 en `mobile/feature/device`: `QrReader.kt`; si no está disponible queda el código a mano (research R13), y mostrar el registro antes del ingreso en `mobile/app`: `MainActivity.kt`

### Verificación

- [ ] T044 [US1] Prueba de navegador de E1 a E5, E9 y E10, con un equipo simulado que firma y también solo con teclado (SC-010), en `tests/e2e/test_cu08_equipos.py`

**Checkpoint**: un equipo real se registra y se aprueba. La app todavía funciona sin registro: por eso esta historia no se publica sola en staging.

---

## Phase 4: User Story 2 - La app funciona solo en equipos aprobados (Priority: P1)

**Goal**: el servidor atiende a la app solo desde un equipo aprobado y a quien puede usarlo.

**Independent Test**: enviar solicitudes con una sesión válida desde un equipo sin registrar, uno por aprobar, uno aprobado y uno al que se le copió la sesión de otro.

### Comprobar antes de construir

- [ ] T045 [US2] Comprobar con el Keycloak real que el token de la app trae `sid`, que se conserva al renovarlo y que coincide con el identificador de la administración, en `test/identity/infrastructure/keycloak/AppSessionIdIT.java`; si no lo trae, agregarlo en `infra/keycloak/realm-techstore.json` y anotar el resultado en `research.md` R12 y R16
- [ ] T046 [US2] Medir la firma con `DeviceKey` en el equipo más lento de la tienda, en `mobile/core/security`: `DeviceKeyTimingTest.kt` de `androidTest`, y anotar el resultado en `research.md` R2. Si firmar más comprobar pasa de 50 ms en el 95 %, detener la historia y revisar R1 con una persona (SC-008)
- [X] T047 [P] [US2] Dibujar en `prototipos-v2/app/app-acceso.html` «No trabajas en esta sucursal», «Este teléfono es de otra persona», la sucursal cerrada y «Corrige la fecha y la hora de este equipo», y obtener su aprobación (agente `ux-designer`)
- [ ] T048 [US2] En `contracts/openapi/mobile-api.yaml`, exigir la firma además del token en toda operación con persona, con los `401` y `403` de `mobile-api.devices.yaml`; sumar el nombre del equipo a las sesiones de `UserDetail` en `contracts/openapi/admin-api.yaml`, y subir las versiones (agente `contract-designer`)

### Tests for User Story 2 (primero, deben fallar)

- [ ] T049 [P] [US2] Prueba que recorre todas las operaciones de `mobile-api.yaml` sin firma y desde un equipo desconocido, por aprobar, rechazado y quitado: siempre `401` y ningún dato (E11, SC-002), en `test/channels/mobileapi/DeviceMatrixIT.java`; una operación nueva entra sola
- [ ] T050 [P] [US2] Pruebas de sesión copiada a otra caja de la misma sucursal, también tras renovar el token (E13), token sin `sid`, y de solicitud repetida o alterada (E14), en `test/channels/mobileapi/CopiedSessionIT.java`
- [ ] T051 [P] [US2] Pruebas de quién entra: E12, E15, E16, sucursal cerrada y vuelta a abrir, cambio de sucursales de la dueña y su baja, en `test/identity/domain/device/DeviceAccessTest.java` y `test/channels/mobileapi/DeviceAccessIT.java`
- [ ] T052 [P] [US2] Pruebas de E18 y de la lista de sesiones con «Caja 1, Centro» (FR-012), en `test/channels/security/DeniedAttemptsIT.java` y `test/identity/application/ListUsersIT.java`

### Implementation for User Story 2 (base)

- [ ] T053 [US2] `channels/mobileapi/MobileSecurityConfig.java`: `DeviceSignatureFilter` antes del token, con cuerpos de hasta 1 MB y sin copiarlos de más (`SignedCall` y `SignedRequest` reciben el resumen), y `AppDevice` en los detalles de la autenticación; un equipo sin aprobar no registra ingresos ni consulta a Keycloak (research R8). Rechazar los formularios (`application/x-www-form-urlencoded`), porque Spring rearma su cuerpo y ya no sería el firmado, y una prueba de que las operaciones de `/mobile/**` solo leen cabeceras firmadas
- [ ] T054 [US2] Sesión atada al equipo: `DeviceGate.claimSession`, `identity/infrastructure/persistence/JdbcDeviceSessions.java` según `data-model.md` `device_session.session_id`, `device_session.device_id` y `device_session.user_id`, y su limpieza a las 24 horas en `CleanDeviceDataJob` (research R16)
- [ ] T055 [US2] Recorte por equipo en `identity/domain/device/DeviceAccess.java` y `identity/infrastructure/security/RequestAccess.java`, con `403` `DEVICE_WRONG_BRANCH`, `DEVICE_BRANCH_CLOSED` y `DEVICE_WRONG_OWNER` registrados (research R9, FR-010)
- [ ] T056 [US2] Nombre del equipo en el historial y las sesiones: canal `APP` en `identity/application/Actors.java`, `identity/infrastructure/security/SecurityContextAccount.java`, `channels/security/DeniedAttempts.java`, `identity/infrastructure/keycloak/KeycloakAccounts.java` e `identity/application/ViewUsers.java` (research R12)
- [ ] T057 [US2] Terminar la excepción de H1 (FR-009): borrar `channels/mobileapi/DeviceSignatureGuard.java` y `test/channels/mobileapi/DeviceSignatureGuardTest.java`, quitar de `backend/src/test/resources/config/application.yml` lo que existía por ella, firmar con `TestDevice` en las pruebas que ya llaman a la app (`CredentialMatrixIT`, `KeycloakDownIT`, `StrongLoginIT`, `DefaultDenyIT`, `DeniedAttemptsIT`, `AccountCareIT`, `AccessDecisionIT` y `MeContractTest`) y en `tests/e2e/test_cu19_cuentas.py` y `tests/infra/test_h1_20_staging.py`, y comprobar en `test/ProfilesTest.java` que `prod` arranca
- [ ] T058 [P] [US2] Límite de 20 por minuto por dirección para `POST /mobile/devices` en `infra/dokploy/traefik/dynamic/techstore-staging.yml`, explicado en `infra/dokploy/README.md` (research R6, agente `devops-agent`)
- [ ] T059 [P] [US2] Documentos de la historia: fin de la excepción en `docs/adr/ADR-004-keycloak-bff.md` y en la especificación 005, clave en el TEE en `research.md` R6 de la especificación 001 y línea en `CHANGELOG.md`; antes de tocar 001 y 005, revisar que ninguna rama los tenga abiertos

### Implementation for User Story 2 (web y app, con la base ya integrada)

- [ ] T060 [P] [US2] Copiar el contrato y mostrar el nombre del equipo en `web/app/usuarios/ui/user-sessions.ts`, con su prueba
- [ ] T061 [US2] Firmar cada envío con persona en `mobile/core/network`: `NetworkModule.kt`; `auth/SessionInterceptor.kt` no renueva el token ante un código `DEVICE_*`. Pruebas con MockWebServer: cada reenvío lleva hora y número nuevos, también cuando OkHttp repite solo tras un corte, y conserva su `Idempotency-Key` (FR-008)
- [ ] T062 [US2] Respuestas del equipo en `mobile/core/data`: `profile/ProfileServer.kt` y `device/DeviceRegistrationRepository.kt`: `DEVICE_UNKNOWN` lleva a registrar sin borrar, `DEVICE_PENDING` a la espera, `DEVICE_CLOCK` pide corregir la hora, y los tres `403` cierran la sesión y dicen por qué; con pruebas de cada código y de que la baja de la dueña (`NO_ACCESS`) sigue borrando sus datos sin quitar el registro del equipo
- [ ] T063 [US2] Avisos en `mobile/feature/session`: `SessionUiState.kt`, `SessionViewModel.kt` y `WelcomeScreen.kt`, con pruebas de E15, E16, E17 y la hora equivocada; explicar en `mobile/README.md` cómo registrar un equipo o emulador en local

### Verificación

- [ ] T064 [US2] Ampliar `tests/e2e/test_cu08_equipos.py` con E11, E12, E15 y E16 contra el sistema completo, detrás de un proxy y con parámetros y tildes en la dirección

**Checkpoint**: la app no recibe nada sin un equipo aprobado, en ningún entorno. Las historias 1 y 2 se publican juntas en staging.

---

## Phase 5: User Story 3 - Quitar un equipo desde lejos (Priority: P1)

**Goal**: Elena quita un equipo con un motivo, y ese equipo deja de servir y borra lo guardado.

**Independent Test**: quitar un equipo con conexión y otro sin conexión, volver a conectar el segundo y registrar de nuevo el primero.

- [X] T065 [P] [US3] Dibujar en `prototipos-v2/web/web-usuarios.html` el motivo, quién lo quitó y cuándo en la ficha de un equipo sin acceso, y obtener su aprobación (agente `ux-designer`)
- [ ] T066 [US3] Incorporar `removeDevice` a `contracts/openapi/admin-api.yaml`, con ejemplos y versión nueva (agente `contract-designer`)
- [X] T079 [P] [US3] Dibujar en `prototipos-v2/web/web-usuarios.html` la marca «Sucursal cerrada» en la lista y en la ficha, y obtener su aprobación (agente `ux-designer`)
- [ ] T080 [US3] En `contracts/openapi/admin-api.yaml`, decir en `DeviceRow` y `DeviceDetail` si la sucursal está cerrada, junto con T066 y en la misma versión (agente `contract-designer`)

### Tests for User Story 3 (primero, deben fallar)

- [ ] T067 [P] [US3] Pruebas de quitar: E19 en la siguiente solicitud, E21 con `422`, E22 (nombre libre, ficha anterior y clave quitada que no se puede volver a registrar), E23, E24, quitar uno por aprobar o ya quitado con `409`, y 50 equipos seguidos (SC-003), en `test/identity/application/RemoveDeviceIT.java`; ampliar `DevicesContractTest`
- [ ] T068 [P] [US3] Pruebas del borrado en `mobile/core/data`: E19, E20, y que solo `DEVICE_REMOVED` borra (ni `DEVICE_UNKNOWN`, ni otro `401`, ni un corte), en `device/DeviceRemovalTest.kt`, y del borrado real de base, sesión y clave en `androidTest`
- [ ] T081 [P] [US3] Pruebas de E63 en `test/identity/application/ClosedBranchDevicesIT.java`: lista, ficha y quitar con la sucursal cerrada; generar código y aprobar se rechazan; quien no tenía la sucursal no la ve; y al abrirla otra vez el equipo vuelve a servir si no lo quitaron

### Implementation for User Story 3

- [ ] T069 [US3] Caso de uso `RemoveDevice` en `identity/application/`, con `device:revoke`, sucursal, motivo según `data-model.md` `device.removal_reason` y evento `REMOVED`, y su operación en `identity/infrastructure/web/DevicesController.java`
- [ ] T082 [US3] Equipos de sucursales cerradas en `identity/application/ViewDevices.java` y `RemoveDevice`, solo para `device:view` y `device:revoke`: hoy los accesos de una persona solo cuentan sucursales abiertas (`EffectiveAccess`), y eso no cambia para lo demás
- [ ] T083 [US3] Marca «Sucursal cerrada» en `web/app/dispositivos/ui/device-list.ts` y `web/app/dispositivos/ui/device-panel.ts`, con su prueba de E63
- [ ] T070 [US3] Ventana para quitar con `reason-form` y motivo en la ficha, en `web/app/dispositivos/ui/remove-device.ts` y `web/app/dispositivos/ui/device-panel.ts`, con pruebas de E19, E21 y E22
- [ ] T071 [US3] Borrado en `mobile/core/data`: `session/DeviceSessionRepository.kt` y `device/DeviceRegistrationRepository.kt`: base, sesión, marcas de tiempo, registro y clave, en un orden que se puede retomar si la app se cierra a la mitad
- [ ] T072 [US3] Consulta de `GET /mobile/devices/current` cada 30 segundos con la app en pantalla, al volver a ella y al recuperar la conexión, en `mobile/core/domain`: `device/WatchDevice.kt`, y «Este equipo ya no tiene acceso» en `mobile/app`: `MainActivity.kt` (research R11)
- [ ] T073 [US3] Ampliar `tests/e2e/test_cu08_equipos.py` con E19, E21, E22, E24 y E63, y agregar la línea de la historia en `CHANGELOG.md`

**Checkpoint**: un equipo perdido se apaga desde la web en su siguiente solicitud.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T074 [P] Rendimiento de la lista y la ficha con 50 equipos activos y 1 000 quitados, menos de 1 segundo en el 95 % (SC-009), en `test/identity/DevicePerformanceTest.java`
- [ ] T075 Publicar en staging: antes, una persona carga `TECHSTORE_DEVICE_CODE_KEY` en el servidor; después se registra cada teléfono de prueba, según `quickstart.md`
- [ ] T076 Hacer el recorrido manual, las comprobaciones de seguridad y las medidas de `quickstart.md` con dos equipos reales (SC-001, SC-003 y SC-008), y anotar los resultados en `specs/009-cu-08-equipos-mi-cuenta/quickstart.md` (agente `qa-engineer`)
- [ ] T077 [P] Revisar con TalkBack las pantallas de la app y solo con teclado las de la web, y el contraste de ambas (SC-010), y corregir en `mobile/feature/device/` y `web/app/dispositivos/`
- [ ] T078 Cerrar la Parte A: tareas marcadas, `/revisar-consistencia` sobre lo tocado, índice de `docs/indice-spec.md` al día y aviso a `#techstore-avisos`

---

## Dependencies & Execution Order

- **Setup** → **Foundational** → **US1** → **US2** → **US3** → **Polish**. No se cambia el orden: US2 necesita equipos aprobados y US3 necesita que el servidor ya exija el equipo.
- T001 a T003 no detienen a la base: solo a las pantallas (T036 y T041 a T043). Igual T047 con T063, T065 con T070 y T079 con T083: sin la aprobación de una persona no se construye la pantalla.
- T045 y T046 van antes de cualquier otra tarea de US2, porque pueden cambiar el diseño. T046 necesita T037.
- Dentro de cada historia: contrato → pruebas que fallan → dominio → casos de uso → controladores → web y app → navegador.
- Entre repositorios: primero la base en `develop`; después web y app, a la vez, con el contrato copiado.
- Una sola rama a la vez en `contracts/`, `identity` y la seguridad de `channels`.
- T074 se puede adelantar al terminar US1. T075 necesita US1 y US2; T076 necesita las tres historias.

## Parallel Example: User Story 1

```text
Juntas, antes de implementar: T018, T019, T020, T021 y T022 (archivos de prueba distintos).
Con la base integrada, a la vez: T034 a T036 (web) y T037 a T043 (app).
```

Límite del proyecto: dos historias y dos suites con base de datos a la vez.

## Implementation Strategy

1. **MVP**: Setup, Foundational y US1. Se demuestra en local registrando un equipo real; no se publica sola.
2. **Primera publicación**: US2. Con US1 y US2 en staging, la app solo funciona en equipos aprobados.
3. **Antes de usar datos reales**: US3. Sin ella no se puede responder a un robo.
4. A mitad del Sprint 3 se revisa el avance con una persona: si no alcanza, se mueve US3 completa, nunca una parte de US2.
