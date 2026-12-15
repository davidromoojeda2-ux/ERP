---
description: "Tareas de CU-17: autenticar al vendedor en cada venta"
---

# Tasks: Autenticar al vendedor en cada venta (CU-17)

**Input**: `specs/001-cu-17-verificar-vendedor/` ([plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md))

**Prerequisites**: esqueleto del Sprint 2; registro de dispositivos, perfiles y autorización efectiva del Sprint 3; `confirmSale` de CU-01; CU-09 para el desbloqueo.

**Cambio del 2026-12-05 (ADR-012)**: límite global de 8 fallos en 24 h entre todas las cajas (FR-015, `CU-17-E35` a `CU-17-E37`): tareas T086 a T091 y ajustes en T061, T062 y T067.

**Tests**: obligatorias por la constitución (principio IV, TDD). Cada prueba lleva en su nombre el ID del escenario (`CU-17-E<n>`), se escribe primero y debe fallar antes de implementar.

**Organization**: por historia de usuario; cada fase se puede probar por sí sola. Un commit atómico por tarea o grupo lógico, con Conventional Commits y el id `CU-17` (por ejemplo `feat(identity): verificar PIN del vendedor (CU-17)`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (otros archivos, sin dependencias pendientes)
- **[Story]**: historia de usuario de `spec.md` (US1…US6)

## Path Conventions

- Backend: `backend/src/main/java/com/techstore/<módulo>/…`, pruebas en `backend/src/test/java/com/techstore/<módulo>/…`, migraciones en `backend/src/main/resources/db/migration/`
- App: `mobile/<módulo>/src/main/kotlin/com/techstore/…`, pruebas en `src/test/` y `src/androidTest/` del mismo módulo
- Contrato: `contracts/` (solo lo edita `contract-designer`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: contrato primero y dependencias justificadas en el plan.

- [ ] T001 Incorporar `createSellerVerification`, `createSellerBiometricChallenge`, `registerSellerBiometricKey`, `unlockSeller` y el cambio de `confirmSale` (campo `sellers[]` y errores `SELLER_*`) desde `specs/001-cu-17-verificar-vendedor/contracts/mobile-api.seller-verification.yaml` a `contracts/openapi/mobile-api.yaml` (agente `contract-designer`)
- [ ] T002 [P] Incorporar el recurso de pull `branch_sellers`, `SALE_CREATED.sellerAttestations[]` y las operaciones `SELLER_PIN_ATTEMPT` y `SELLER_UNLOCK` desde `contracts/sync-and-events.md` a `contracts/openapi/sync-api.yaml`
- [ ] T003 [P] Crear los esquemas de `SellerVerified`, `SellerVerificationFailed`, `SellerLocked`, `SellerUnlocked` y `DeviceSessionStarted` (si CU-08 aún no lo define), y el cambio de `SaleConfirmed` (`attributionStatus` por vendedor), en `contracts/events/`
- [ ] T004 [P] Crear el vector de prueba de la huella del carrito (JSON del carrito, JSON canónico RFC 8785 y SHA-256 base64url esperado) en `contracts/examples/sale-draft-hash.json` (research R4)
- [ ] T005 [P] Agregar la librería JCS RFC 8785 al catálogo de versiones y a `backend/build.gradle.kts` (plan, Complexity Tracking)
- [ ] T006 [P] Agregar `argon2kt`, `androidx.biometric` y la librería JCS a `mobile/gradle/libs.versions.toml` y a los módulos `:core:security` y `:core:domain` (JCS, sin Android)
- [ ] T007 Regenerar los clientes desde el contrato: Kotlin en `mobile/core/network/` y el stub del servidor en `backend/` (skill `endpoint`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: datos, huella del carrito, eventos, permisos y lista de vendedores que usan todas las historias.

**⚠️ CRITICAL**: ninguna historia empieza antes de terminar esta fase.

- [ ] T008 Migración Flyway `V<n>__identity_seller_verification_cu17.sql`: agregar `device_signature` y `offline`, `CHECK` de caducidad e índice parcial de no usadas, según `data-model.md` `seller_verification.user_id`, `data-model.md` `seller_verification.branch_id`, `data-model.md` `seller_verification.device_id`, `data-model.md` `seller_verification.method`, `data-model.md` `seller_verification.verified_at` y `data-model.md` `seller_verification.expires_at` (con su `CHECK`), `data-model.md` `seller_verification.offline`, `data-model.md` `seller_verification.device_signature` y `data-model.md` `seller_verification.used_by_sale_id`; `data-model.md` `seller_credential` sin `failed_attempts` ni `locked_until` (si una migración anterior los creó, retirarlos) en `backend/src/main/resources/db/migration/`
- [ ] T009 [P] Migración `V<n>__sales_sale_seller_cu17.sql`: columnas `data-model.md` `sale_seller.verification_id`, `data-model.md` `sale_seller.auth_method`, `data-model.md` `sale_seller.verified_at`, `data-model.md` `sale_seller.device_id`, `data-model.md` `sale_seller.device_signature` y `data-model.md` `sale_seller.attribution_status`; `CHECK` de `data-model.md` `sale_seller.share_pct` en `backend/src/main/resources/db/migration/`
- [ ] T010 [P] Prueba `SaleDraftHashTest` (`CU-17-E12` base) que calcula la huella del vector de `contracts/examples/sale-draft-hash.json` en `backend/src/test/java/com/techstore/identity/domain/seller/SaleDraftHashTest.java`
- [ ] T011 Implementar el objeto de valor `SaleDraftHash` (JCS + SHA-256 base64url, `data-model.md` `seller_verification.sale_draft_hash`) en `backend/src/main/java/com/techstore/identity/domain/seller/SaleDraftHash.java` y exponerlo en `identity/api/` para `sales`
- [ ] T012 [P] Prueba y cálculo de la huella en la app con el mismo vector en `mobile/core/domain/src/test/kotlin/com/techstore/core/domain/sale/SaleDraftHashTest.kt` y `mobile/core/domain/src/main/kotlin/com/techstore/core/domain/sale/SaleDraftHash.kt`
- [ ] T013 [P] Declarar en el catálogo de permisos de `identity` `seller_lockout:unlock` (sensible: no; perfil inicial Supervisor) y confirmar `sale:attribute` y `sale:create` en `backend/src/main/java/com/techstore/identity/api/IdentityPermissions.java` (RF-SEC-15, ADR-014)
- [ ] T014 [P] Crear los eventos `SellerVerified`, `SellerVerificationFailed`, `SellerLocked`, `SellerUnlocked` y `DeviceSessionStarted` (este último publicado al aceptar `POST /devices/session` tras un inicio de sesión completo) según `contracts/events/` en `backend/src/main/java/com/techstore/identity/api/events/`
- [ ] T015 [P] Agregar las acciones de auditoría de `data-model.md` `audit.audit_entry` (`SELLER_VERIFIED`, `SELLER_PIN_FAILED`, `SELLER_LOCKED`, `SELLER_UNLOCKED`, `SELLER_NOT_ELIGIBLE`) y su listener en `backend/src/main/java/com/techstore/audit/infrastructure/event/SellerAuditListener.java`
- [ ] T016 Definir el puerto público `SellerVerificationApi` (`consume(saleId, deviceId, saleDraftHash, sellers)` con resultado por vendedor `MISSING/EXPIRED/ALREADY_USED/OTHER_DEVICE/CART_CHANGED`) en `backend/src/main/java/com/techstore/identity/api/SellerVerificationApi.java`
- [ ] T017 [P] Prueba de integración del pull `branch_sellers`: solo vendedores activos de la sucursal con `sale:attribute`, `deleted = true` al salir (`CU-17-E28` base) en `backend/src/test/java/com/techstore/sync/BranchSellersPullIT.java`
- [ ] T018 Implementar el pull `branch_sellers` con los campos de `contracts/sync-and-events.md` en `backend/src/main/java/com/techstore/sync/application/BranchSellersPull.java`, leyendo de `identity` solo por su API
- [ ] T019 [P] Entidad Room `BranchSellerEntity` y su DAO según `data-model.md` `BranchSellerEntity` (`data-model.md` `BranchSellerEntity.hasPin`, `data-model.md` `BranchSellerEntity.canAttribute` y `data-model.md` `BranchSellerEntity.activeShift`; orden: turno abierto primero), con prueba de DAO, en `mobile/core/database/src/main/kotlin/com/techstore/core/database/seller/`
- [ ] T020 Consumir `branch_sellers` en el pull: upsert, borrado con `deleted` y cifrado de `pinVerifier` con una clave AES de Keystore antes de guardarlo (`data-model.md` `BranchSellerEntity.pinVerifierEnc`, research R3) en `mobile/core/sync/src/main/kotlin/com/techstore/core/sync/pull/BranchSellersHandler.kt`
- [ ] T021 [P] Componentes `PinKeypad` (numérico, sin eco, solo puntos) y `SellerPicker` (lista con estados vacío, carga y error, y botón de escanear) con Preview y prueba de UI en `mobile/core/designsystem/src/main/kotlin/com/techstore/core/designsystem/seller/`. Si ya existen, reutilizarlos (constitución IX)

**Checkpoint**: contrato, huella, eventos, permisos y lista de vendedores listos.

---

## Phase 3: User Story 1 - Un vendedor confirma su venta con su PIN (Priority: P1) 🎯 MVP

**Goal**: ninguna venta se confirma sin el PIN de su vendedor; la venta guarda la constancia (RN-20).

**Independent Test**: con conexión, cobrar, autenticar a Diego y confirmar: la venta queda 100 % para él con su constancia. Sin autenticación, `confirmSale` responde 422.

### Tests for User Story 1 ⚠️

- [ ] T022 [P] [US1] Pruebas de dominio `SellerEligibilityTest` (`CU-17-E28`, `CU-17-E34`: inactivo, cesado, otra sucursal, sin `sale:attribute`, sin PIN) en `backend/src/test/java/com/techstore/identity/domain/seller/SellerEligibilityTest.java`
- [ ] T023 [P] [US1] Pruebas `VerifySellerTest` (`CU-17-E2`, `CU-17-E3`, `CU-17-E4`, `CU-17-E33`; elegibilidad antes del PIN, R10) en `backend/src/test/java/com/techstore/identity/application/VerifySellerTest.java`
- [ ] T024 [P] [US1] Prueba de contrato de `createSellerVerification` (201, 403 `SELLER_NOT_ELIGIBLE`, 409 `SELLER_PIN_NOT_SET`) en `backend/src/test/java/com/techstore/identity/infrastructure/web/SellerVerificationContractTest.java`
- [ ] T025 [P] [US1] Prueba de integración `ConfirmSaleRequiresSellerIT` (`CU-17-E5`: sin `verificationId` → 422 y la venta no se registra; `CU-17-E6`: constancia en `sale_seller` y auditoría; `CU-17-E29`: no hay vendedor por defecto y una autorización de supervisor no reemplaza la verificación) en `backend/src/test/java/com/techstore/sales/ConfirmSaleRequiresSellerIT.java`
- [ ] T026 [P] [US1] Pruebas de ViewModel `WhoSoldViewModelTest` (`CU-17-E1`: Confirmar deshabilitado; `CU-17-E2`: verificado y 100 %; `CU-17-E4`: la cajera también teclea el PIN) en `mobile/feature/pos/src/test/kotlin/com/techstore/feature/pos/sellerverification/WhoSoldViewModelTest.kt`
- [ ] T027 [P] [US1] Prueba de UI `WhoSoldScreenTest` (`CU-17-E7`: solo puntos y micrófono deshabilitado en la hoja de PIN; `CU-17-E33`: "Fotocheck no reconocido"; `CU-17-E34`: "Sin PIN") en `mobile/feature/pos/src/androidTest/kotlin/com/techstore/feature/pos/sellerverification/WhoSoldScreenTest.kt`

### Implementation for User Story 1

- [ ] T028 [P] [US1] Modelo de dominio `SellerCredential` (verificación de PHC detrás de un puerto `PinHasher`, `data-model.md` `seller_credential.pin_hash` y `data-model.md` `seller_credential.badge_qr_id`) y `SellerEligibility` en `backend/src/main/java/com/techstore/identity/domain/seller/`
- [ ] T029 [P] [US1] Agregado `SellerVerification` (creación ligada a `data-model.md` `seller_verification.user_id`, `data-model.md` `seller_verification.branch_id` y `data-model.md` `seller_verification.device_id`, con `data-model.md` `seller_verification.method`, `data-model.md` `seller_verification.verified_at` y `data-model.md` `seller_verification.expires_at`) en `backend/src/main/java/com/techstore/identity/domain/seller/SellerVerification.java`
- [ ] T030 [US1] Adaptador `Argon2PinHasher` con `Argon2PasswordEncoder` (m=19456, t=2, p=1; research R2) en `backend/src/main/java/com/techstore/identity/infrastructure/crypto/Argon2PinHasher.java`
- [ ] T031 [US1] Persistencia JPA y repositorios de `seller_credential` y `seller_verification` en `backend/src/main/java/com/techstore/identity/infrastructure/persistence/`
- [ ] T032 [US1] Caso de uso `VerifySeller` (permiso `sale:create` en la sucursal del dispositivo, elegibilidad, PIN, publica `SellerVerified` o `SellerVerificationFailed`; el PIN nunca se registra) en `backend/src/main/java/com/techstore/identity/application/VerifySeller.java`
- [ ] T033 [US1] Controlador de `createSellerVerification` con mapeo a `ProblemDetail` y `Idempotency-Key` en `backend/src/main/java/com/techstore/identity/infrastructure/web/SellerVerificationController.java`; el filtro de logs enmascara `pin`
- [ ] T034 [US1] Implementar `SellerVerificationApi.consume` (versión básica: existe, no usada, mismo dispositivo; marca `data-model.md` `seller_verification.used_by_sale_id`) en `backend/src/main/java/com/techstore/identity/application/ConsumeSellerVerifications.java`
- [ ] T035 [US1] Cambiar `ConfirmSale` para exigir y consumir una verificación por vendedor en la misma transacción, guardar `data-model.md` `sale_seller.verification_id`, `data-model.md` `sale_seller.auth_method`, `data-model.md` `sale_seller.verified_at`, `data-model.md` `sale_seller.device_id` y `data-model.md` `sale_seller.attribution_status` (`VALIDA`) y responder `422 SELLER_VERIFICATION_REQUIRED` en `backend/src/main/java/com/techstore/sales/application/ConfirmSale.java`
- [ ] T036 [US1] `SellerVerificationRepository` en línea, con su interfaz en `:core:domain` (llama a la API, guarda `SellerVerificationEntity` según `data-model.md` `SellerVerificationEntity`) en `mobile/core/data/src/main/kotlin/com/techstore/core/data/seller/SellerVerificationRepository.kt`
- [ ] T037 [US1] `WhoSoldViewModel` y `WhoSoldUiState` (lista desde Room, selección, verificación, habilitar Confirmar) en `mobile/feature/pos/src/main/kotlin/com/techstore/feature/pos/sellerverification/`
- [ ] T038 [US1] `WhoSoldScreen` y `SellerPinSheet` con `SellerPicker` y `PinKeypad` de `:core:designsystem`, escaneo del fotocheck con CameraX + ML Kit y textos del prototipo `prototipos-v2/app/pos-venta.html` (vistas `vendedor*`) en `mobile/feature/pos/src/main/kotlin/com/techstore/feature/pos/sellerverification/`
- [ ] T039 [US1] Insertar "¿Quién vendió?" entre Cobro y Confirmar y enviar `sellers[]` en `confirmSale` en `mobile/feature/pos/src/main/kotlin/com/techstore/feature/pos/checkout/CheckoutNavigation.kt`

**Checkpoint**: US1 funciona y se prueba sola (MVP).

---

## Phase 4: User Story 2 - El PIN incorrecto se reintenta y bloquea al quinto fallo en la caja o al octavo entre todas (Priority: P1)

**Goal**: 5 fallos seguidos bloquean al vendedor en esa caja; se avisa al supervisor y se desbloquea con CU-09 o con un inicio de sesión completo. 8 fallos en 24 h entre todas las cajas lo bloquean en todas, y eso solo lo levanta su inicio de sesión completo.

**Independent Test**: 2 fallos y un acierto reinician el contador de la caja; 5 fallos bloquean y auditan; el supervisor desbloquea. Con otro vendedor, 4 fallos en cada una de dos cajas bloquean en todas; el supervisor no puede desbloquear y el inicio de sesión completo sí.

### Tests for User Story 2 ⚠️

- [ ] T040 [P] [US2] Pruebas de dominio `SellerLockoutTest` (`CU-17-E8`, `CU-17-E9`, `CU-17-E10`, `CU-17-E11`) en `backend/src/test/java/com/techstore/identity/domain/seller/SellerLockoutTest.java`
- [ ] T041 [P] [US2] Prueba de integración `SellerLockoutIT` (401 con `remainingAttempts`, 423 `SELLER_LOCKED`, evento `SellerLocked` con aviso, desbloqueo con autorización de supervisor y con inicio de sesión completo) en `backend/src/test/java/com/techstore/identity/SellerLockoutIT.java`
- [ ] T042 [P] [US2] Pruebas de ViewModel (`CU-17-E8`: intentos restantes; `CU-17-E10`: estado bloqueado; `CU-17-E11`: desbloqueo) en `mobile/feature/pos/src/test/kotlin/com/techstore/feature/pos/sellerverification/WhoSoldLockoutTest.kt`

### Implementation for User Story 2

- [ ] T043 [US2] Migración `V<n>__identity_seller_lockout.sql` con la PK compuesta `data-model.md` `seller_lockout.user_id` + `data-model.md` `seller_lockout.device_id`, `data-model.md` `seller_lockout.failed_attempts`, `data-model.md` `seller_lockout.locked_at`, `data-model.md` `seller_lockout.unlocked_at`, `data-model.md` `seller_lockout.unlocked_by` y `data-model.md` `seller_lockout.unlock_reason` en `backend/src/main/resources/db/migration/`
- [ ] T044 [US2] Agregado `SellerLockout` (contador por vendedor y caja, transición a bloqueado al quinto fallo, desbloqueo) en `backend/src/main/java/com/techstore/identity/domain/seller/SellerLockout.java` y su persistencia en `identity/infrastructure/persistence/`
- [ ] T045 [US2] Integrar el bloqueo en `VerifySeller` (rechazar si está bloqueado; contar el fallo; reiniciar con un acierto; publicar `SellerLocked`) en `backend/src/main/java/com/techstore/identity/application/VerifySeller.java`
- [ ] T046 [US2] Caso de uso `UnlockSeller` (permiso `seller_lockout:unlock`, autorización de supervisor CU-09 vigente, comprobada con la interfaz `SupervisorAuthorizationCheck` de `identity/api/` que implementa `pos`; `identity` no depende de `pos`, `docs/02` §2.1) y controlador de `unlockSeller` en `backend/src/main/java/com/techstore/identity/application/UnlockSeller.java` y `identity/infrastructure/web/SellerLockoutController.java`
- [ ] T047 [US2] Desbloqueo propio tras un inicio de sesión completo del vendedor en ese dispositivo (listener de `DeviceSessionStarted`, `SellerUnlocked` con `SELF_FULL_LOGIN`; operación de sistema `@SystemOperation`) en `backend/src/main/java/com/techstore/identity/application/UnlockSellerOnFullLogin.java`
- [ ] T048 [P] [US2] Listener de `SellerLocked` que envía push FCM a los supervisores de la sucursal (FR-014) en `backend/src/main/java/com/techstore/notifications/infrastructure/event/SellerLockedNotifier.java`
- [ ] T049 [US2] Mostrar "PIN incorrecto" con intentos restantes, estado bloqueado y acceso al desbloqueo de supervisor (CU-09) en `WhoSoldViewModel` y `SellerPinSheet` de `mobile/feature/pos/src/main/kotlin/com/techstore/feature/pos/sellerverification/`

### Límite global (FR-015, cambio del 2026-12-05)

- [ ] T086 [P] [US2] Pruebas de dominio `SellerGlobalLockoutTest` (`CU-17-E35`: el octavo fallo en 24 h entre dos cajas bloquea en todas; `CU-17-E9`: un acierto no borra los fallos; no cuentan los de más de 24 h ni los anteriores al desbloqueo; `CU-17-E36`: el supervisor no lo levanta y el inicio de sesión completo sí) en `backend/src/test/java/com/techstore/identity/domain/seller/SellerGlobalLockoutTest.java`
- [ ] T087 [P] [US2] Prueba de integración `SellerGlobalLockoutIT` (423 con `lockScope = GLOBAL`, `remainingAttempts` igual al menor de los dos límites, `unlockSeller` responde 409 `SELLER_GLOBALLY_LOCKED`, `SellerLocked` con `scope = GLOBAL` y su aviso, desbloqueo con inicio de sesión completo en otro dispositivo) en `backend/src/test/java/com/techstore/identity/SellerGlobalLockoutIT.java`
- [ ] T088 [US2] Migración `V<n>__identity_seller_pin_failure.sql` con la tabla `data-model.md` `seller_pin_failure`, su índice `(user_id, failed_at)` y las columnas `data-model.md` `seller_credential.global_locked_at` y `data-model.md` `seller_credential.global_unlocked_at` en `backend/src/main/resources/db/migration/`
- [ ] T089 [US2] Límite global en el agregado `SellerCredential` y en `VerifySeller` y `SellerLockoutApi.recordOfflineAttempt` (guardar el fallo, contar los de 24 h posteriores al último desbloqueo, bloquear en todas y publicar `SellerLocked` con `scope = GLOBAL`); `UnlockSeller` responde 409 `SELLER_GLOBALLY_LOCKED`; `UnlockSellerOnFullLogin` levanta también el global, en `backend/src/main/java/com/techstore/identity/domain/seller/` e `identity/application/`
- [ ] T090 [US2] Campo `globallyLocked` en el pull `branch_sellers` y push a las cajas de las sucursales del vendedor en `SellerLockedNotifier` cuando el alcance es global, en `backend/src/main/java/com/techstore/sync/` y `backend/src/main/java/com/techstore/notifications/infrastructure/event/SellerLockedNotifier.java`
- [ ] T091 [US2] En la app, guardar `globallyLocked` en `BranchSellerEntity` y mostrar "Bloqueado en todas las cajas: inicia sesión con tu usuario para desbloquearte" sin ofrecer el desbloqueo de supervisor, en `mobile/core/database/` y `WhoSoldViewModel` de `mobile/feature/pos/src/main/kotlin/com/techstore/feature/pos/sellerverification/`

**Checkpoint**: US1 y US2 funcionan por separado.

---

## Phase 5: User Story 3 - La autenticación vale para una sola venta y caduca (Priority: P1)

**Goal**: la verificación queda ligada a la venta, la caja y el carrito exacto; caduca a los 5 minutos y no se reutiliza.

**Independent Test**: cambiar el carrito, esperar más de 5 minutos, reusar en otra venta o en otra caja: siempre se rechaza.

### Tests for User Story 3 ⚠️

- [ ] T050 [P] [US3] Prueba de integración `SellerVerificationSingleUseIT` (`CU-17-E12`: huella distinta; `CU-17-E13`: caducada con reloj fijo; `CU-17-E14`: ya usada; `CU-17-E15`: otro dispositivo; `CU-17-E32`: dos cajas a la vez, ambas válidas) en `backend/src/test/java/com/techstore/sales/SellerVerificationSingleUseIT.java`
- [ ] T051 [P] [US3] Pruebas de ViewModel (`CU-17-E12`: "Vuelve a confirmar tu PIN" al cambiar el carrito; `CU-17-E13`: caducidad local; `CU-17-E30`: cancelar o volver al carrito descarta las verificaciones) en `mobile/feature/pos/src/test/kotlin/com/techstore/feature/pos/sellerverification/WhoSoldExpiryTest.kt`

### Implementation for User Story 3

- [ ] T052 [US3] Completar `ConsumeSellerVerifications` con `UPDATE` condicional atómico (no usada, vigente, mismo dispositivo, misma huella) y motivo por vendedor (research R5; `data-model.md` `seller_verification.used_by_sale_id`, `data-model.md` `seller_verification.expires_at` y `data-model.md` `seller_verification.sale_draft_hash`) en `backend/src/main/java/com/techstore/identity/application/ConsumeSellerVerifications.java`
- [ ] T053 [US3] En `ConfirmSale`, recalcular la huella desde la solicitud con `SaleDraftHash` y no aceptar la que envía la app; devolver `sellers[].reason` en el 422 en `backend/src/main/java/com/techstore/sales/application/ConfirmSale.java`
- [ ] T054 [US3] Invalidar las verificaciones al cambiar la huella del carrito, al caducar (`data-model.md` `SellerVerificationEntity.expiresAt`) y al cancelar el cobro, en `WhoSoldViewModel` y en `mobile/core/data/src/main/kotlin/com/techstore/core/data/seller/SellerVerificationRepository.kt`

**Checkpoint**: las tres historias P1 funcionan; se puede liberar en el piloto con conexión.

---

## Phase 6: User Story 4 - Venta compartida entre dos vendedores (Priority: P2)

**Goal**: varios vendedores autenticados con reparto que suma 100 %, por defecto en partes iguales.

**Independent Test**: autenticar a Diego y a Lucía, ajustar a 70/30 y confirmar; sin el PIN de la segunda, no se confirma.

### Tests for User Story 4 ⚠️

- [ ] T055 [P] [US4] Pruebas de dominio `SellerSharesTest` (`CU-17-E16`: 50/50; `CU-17-E18`: 70/30 válido y una suma distinta de 100 rechazada; `CU-17-E19`: al quitar a uno queda 100 %; reparto de partes iguales con `BigDecimal` que suma 100.00 exacto) en `backend/src/test/java/com/techstore/sales/domain/SellerSharesTest.java`
- [ ] T056 [P] [US4] Pruebas de ViewModel (`CU-17-E16`, `CU-17-E17`: "Falta su PIN", `CU-17-E18`, `CU-17-E19`: conserva su verificación si el carrito no cambió) en `mobile/feature/pos/src/test/kotlin/com/techstore/feature/pos/sellerverification/WhoSoldSharedSaleTest.kt`

### Implementation for User Story 4

- [ ] T057 [US4] Objeto de valor `SellerShares` (validación de `data-model.md` `sale_seller.share_pct`; reparto por defecto que asigna el céntimo sobrante al primer vendedor) en `backend/src/main/java/com/techstore/sales/domain/SellerShares.java` y su uso en `ConfirmSale` (`422 SELLER_SHARES_INVALID`)
- [ ] T058 [US4] Agregar y quitar vendedores, editor de reparto y "Falta su PIN" en `WhoSoldViewModel` y `WhoSoldScreen`, usando los componentes de `:core:designsystem`, en `mobile/feature/pos/src/main/kotlin/com/techstore/feature/pos/sellerverification/`

**Checkpoint**: venta compartida lista.

---

## Phase 7: User Story 5 - Sin conexión la venta sigue (Priority: P2)

**Goal**: sin conexión se verifica el PIN localmente, se firma la constancia y el servidor la revalida al sincronizar; si falla, la venta se registra y la atribución va a la bandeja de conflictos.

**Independent Test**: cortar la red, vender con PIN, reconectar (atribución `VALIDA`); repetir con un vendedor cesado durante el corte (atribución `EN_CONFLICTO`).

**Nota**: esta fase va en el Sprint 12, con la contingencia (RF-OFF, CU-02); las demás, en el Sprint 9 (research R14).

### Tests for User Story 5 ⚠️

- [ ] T059 [P] [US5] Pruebas `LocalPinVerifierTest` (`CU-17-E20`: acierto y tiempo ≤ 500 ms medido; `CU-17-E24`: bloqueo local al quinto fallo) en `mobile/core/security/src/test/kotlin/com/techstore/core/security/seller/LocalPinVerifierTest.kt`
- [ ] T060 [P] [US5] Prueba `AttestationSignerTest` (firma ECDSA P-256 sobre el JSON canónico; verificación con la clave pública) en `mobile/core/security/src/androidTest/kotlin/com/techstore/core/security/seller/AttestationSignerTest.kt`
- [ ] T061 [P] [US5] Prueba de integración `SellerAttestationRevalidationIT` (`CU-17-E21`: `APPLIED`; `CU-17-E22`: firma alterada, constancia usada, vendedor inactivo, de otra sucursal o sin `sale:attribute` en `verifiedAt` → `APPLIED_WITH_WARNINGS` y conflicto; `CU-17-E24`: intentos sincronizados auditados y bloqueo aplicado; `CU-17-E37`: los intentos sincronizados cuentan para el límite global con su hora, y una constancia con `verifiedAt` posterior al bloqueo global va a conflicto `BLOQUEO_GLOBAL`) en `backend/src/test/java/com/techstore/sync/SellerAttestationRevalidationIT.java`
- [ ] T062 [P] [US5] Prueba de sincronización con MockWebServer (`CU-17-E23`: vendedor cesado → su fila y su verificador se borran; `CU-17-E37`: `globallyLocked` llega en el pull y la caja deja de autenticar al vendedor; `CU-17-E31`: si la red se cae entre verificar y confirmar, se pide autenticar de nuevo sin conexión) en `mobile/core/sync/src/test/kotlin/com/techstore/core/sync/SellerOfflineSyncTest.kt`

### Implementation for User Story 5

- [ ] T063 [P] [US5] `LocalPinVerifier`: descifra con Keystore `data-model.md` `BranchSellerEntity.pinVerifierEnc` y verifica con `argon2kt`; contador en `SellerLockoutEntity` (`data-model.md` `SellerLockoutEntity.failedAttempts` y `data-model.md` `SellerLockoutEntity.lockedAt`) en `mobile/core/security/src/main/kotlin/com/techstore/core/security/seller/LocalPinVerifier.kt` y `mobile/core/database/src/main/kotlin/com/techstore/core/database/seller/SellerLockoutEntity.kt`
- [ ] T064 [P] [US5] `AttestationSigner` con la clave de registro del dispositivo (research R6) en `mobile/core/security/src/main/kotlin/com/techstore/core/security/seller/AttestationSigner.kt`
- [ ] T065 [US5] Ruta sin conexión de `SellerVerificationRepository`: verificación local, constancia firmada (`data-model.md` `SellerVerificationEntity`) y operaciones `SELLER_PIN_ATTEMPT` y `SELLER_UNLOCK` en `PendingOperation` en `mobile/core/data/src/main/kotlin/com/techstore/core/data/seller/SellerVerificationRepository.kt`
- [ ] T066 [US5] Incluir `sellerAttestations[]` en la operación `SALE_CREATED` del POS sin conexión en `mobile/feature/pos/src/main/kotlin/com/techstore/feature/pos/checkout/OfflineSaleOperationFactory.kt`
- [ ] T067 [US5] Caso de uso `RevalidateSellerAttestation` (firma con la clave pública del dispositivo, `attestationId` único como `seller_verification` con `offline = true`, elegibilidad y ausencia de bloqueo global en `verifiedAt`; `data-model.md` `seller_verification.offline` y `data-model.md` `seller_verification.device_signature`) en `backend/src/main/java/com/techstore/identity/application/RevalidateSellerAttestation.java`
- [ ] T068 [US5] Puerto público de `sales` `OfflineSaleApi.recordOfflineSale(...)` que aplica la venta y fija `data-model.md` `sale_seller.attribution_status` dentro de `sales` (`backend/src/main/java/com/techstore/sales/api/OfflineSaleApi.java` y su implementación en `sales/application/`); en el handler de `SALE_CREATED` de `sync`, llamarlo con el resultado de `RevalidateSellerAttestation` y crear en el esquema propio de `sync` el conflicto `data-model.md` `sync.conflict.type` = `SELLER_ATTRIBUTION` con `data-model.md` `sync.conflict.reason`, respondiendo `APPLIED_WITH_WARNINGS`, en `backend/src/main/java/com/techstore/sync/application/SaleCreatedHandler.java`. `sync` no escribe tablas de `sales` ni de `identity` (constitución III)
- [ ] T069 [US5] Puerto público de `identity` `SellerLockoutApi` (`recordOfflineAttempt`, `unlockFromOffline` con la constancia CU-09) en `backend/src/main/java/com/techstore/identity/api/SellerLockoutApi.java`, implementado sobre `SellerLockout`; los handlers de `SELLER_PIN_ATTEMPT` y `SELLER_UNLOCK` de `sync` solo lo invocan, en `backend/src/main/java/com/techstore/sync/application/SellerOperationsHandler.java`
- [ ] T070 [US5] Banda "Contingencia" en "¿Quién vendió?" y nueva autenticación cuando cambia el estado de la conexión (`CU-17-E31`) en `WhoSoldViewModel` de `mobile/feature/pos/src/main/kotlin/com/techstore/feature/pos/sellerverification/`

**Checkpoint**: venta sin conexión con atribución revalidada.

---

## Phase 8: User Story 6 - Biometría en el teléfono propio del vendedor (Priority: P3)

**Goal**: en el teléfono asignado al vendedor, la huella o el rostro firman la verificación; en cajas compartidas solo se acepta el PIN.

**Independent Test**: en el teléfono de Diego, confirmar con huella; en una caja compartida no aparece la opción; si la biometría falla, se usa el PIN.

### Tests for User Story 6 ⚠️

- [ ] T071 [P] [US6] Prueba de integración `SellerBiometricIT` (`CU-17-E25`: firma válida → `BIOMETRIC`; `CU-17-E26`: dispositivo no asignado → 403 `BIOMETRIC_NOT_ALLOWED`; registro de la clave solo en un dispositivo asignado) en `backend/src/test/java/com/techstore/identity/SellerBiometricIT.java`
- [ ] T072 [P] [US6] Pruebas de ViewModel (`CU-17-E25`; `CU-17-E26`: sin opción en una caja compartida; `CU-17-E27`: si falla o se cancela, se pasa al PIN) en `mobile/feature/pos/src/test/kotlin/com/techstore/feature/pos/sellerverification/WhoSoldBiometricTest.kt`

### Implementation for User Story 6

- [ ] T073 [US6] Migración `V<n>__identity_seller_biometric_key.sql` con la PK compuesta `data-model.md` `seller_biometric_key.user_id` + `data-model.md` `seller_biometric_key.device_id`, `data-model.md` `seller_biometric_key.public_key`, `data-model.md` `seller_biometric_key.registered_at` y `data-model.md` `seller_biometric_key.revoked_at`, más la columna `data-model.md` `device.assigned_user_id`, en `backend/src/main/resources/db/migration/`
- [ ] T074 [US6] Casos de uso `RegisterBiometricKey` e `IssueBiometricChallenge` (nonce de 60 s) y verificación de la firma en `VerifySeller` para el método `BIOMETRIC` en `backend/src/main/java/com/techstore/identity/application/`, con sus controladores en `identity/infrastructure/web/`
- [ ] T075 [P] [US6] `BiometricSigner` (clave P-256 con `setUserAuthenticationRequired`, BIOMETRIC_STRONG y `CryptoObject`) y su registro tras el inicio de sesión completo en `mobile/core/security/src/main/kotlin/com/techstore/core/security/seller/BiometricSigner.kt`
- [ ] T076 [US6] Opción "Usar huella o rostro" solo si el dispositivo está asignado al vendedor, con respaldo al PIN, en `WhoSoldViewModel` y `SellerPinSheet` de `mobile/feature/pos/src/main/kotlin/com/techstore/feature/pos/sellerverification/`

**Checkpoint**: todas las historias funcionan por separado.

---

## Phase 9: Polish & Cross-Cutting Concerns

- [ ] T077 [P] Prueba `PinNeverLoggedTest` que recorre logs, auditoría, outbox y avisos tras un recorrido completo y no encuentra el PIN de prueba (SC-005) en `backend/src/test/java/com/techstore/identity/PinNeverLoggedTest.java`, y la regla equivalente para Logcat en `mobile/core/security/src/test/`
- [ ] T078 [P] Prueba ArchUnit de que los puertos de entrada de esta historia declaran su permiso (RNF-22); quedan exentos solo los marcados `@SystemOperation` (T034, T047, T067), y la misma prueba verifica que ningún controlador los invoca, en `backend/src/test/java/com/techstore/architecture/PermissionDeclaredTest.java`
- [ ] T079 [P] Verificación de módulos `ApplicationModules.verify()`, `ModuleOrderTest` y `LayerRulesTest` (`docs/02` §11.1) y `ApplicationModuleTest` de `identity` y `sales` en `backend/src/test/java/com/techstore/ModularityTest.java`
- [ ] T080 [P] Medir la latencia: en línea ≤ 800 ms p95 en staging, sin conexión ≤ 500 ms en el equipo de referencia y biometría ≤ 2 s en el teléfono asignado (research R13, SC-002); anotar los resultados en `specs/001-cu-17-verificar-vendedor/quickstart.md`
- [ ] T081 [P] Verificar que `docs/02-diseno-sistema.md` §2.3 (eventos), §2.4 (`seller_lockout`, `seller_biometric_key`, `attribution_status`), §3.2 (`seller_lockout:unlock` y la exención de las operaciones de sistema `@SystemOperation`) y §3.3 coincidan con lo implementado; corregir solo si difieren
- [ ] T082 [P] Verificar `docs/uml/05-secuencia-venta-pos.puml` contra lo implementado y, si cambia, regenerar su SVG con `java -jar tools/plantuml/plantuml.jar -charset UTF-8 -Playout=smetana -tsvg -o svg docs/uml/05-secuencia-venta-pos.puml`
- [ ] T083 Revisión de `security-reviewer` (PIN, Keystore, firmas, biometría, datos personales) y de `reviewer` (cumplimiento de la spec y de la constitución); corregir los hallazgos
- [ ] T084 Ejecutar el recorrido de `specs/001-cu-17-verificar-vendedor/quickstart.md` en staging, incluida la prueba de usabilidad de SC-002 (≤ 4 s con PIN, p95) y SC-003 (≤ 5 toques además del PIN), y adjuntar al PR los comandos, sus salidas y las capturas
- [ ] T085 Agregar la entrada en `CHANGELOG.md` [Sin publicar], abrir el PR de `feat/cu-17-verificar-vendedor` (CI con máximo dos intentos) y avisar en `#techstore-avisos`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: arranca de inmediato. T007 depende de T001 y T002.
- **Foundational (Phase 2)**: depende de Setup; bloquea todas las historias.
- **US1 (Phase 3)**: depende de Foundational. Es la base de las demás: crea `VerifySeller`, `SellerVerificationApi.consume` y la pantalla.
- **US2 (Phase 4)** y **US3 (Phase 5)**: dependen de US1 (extienden `VerifySeller`, `ConsumeSellerVerifications` y `WhoSoldViewModel`); entre sí son independientes.
- **US4 (Phase 6)**: depende de US1; independiente de US2 y US3.
- **US5 (Phase 7)**: depende de US1 y US2 (bloqueo local) y del protocolo de sincronización del Sprint 12 (R14).
- **US6 (Phase 8)**: depende de US1; independiente del resto.
- **Polish (Phase 9)**: al terminar las historias elegidas para la entrega.

### Within Each User Story

- Las pruebas primero y en rojo; luego dominio → aplicación → infraestructura → app.
- Un commit por tarea o grupo lógico; refactor y formato en commits aparte.

### Parallel Opportunities

- Setup: T002, T003, T004, T005 y T006 en paralelo tras empezar T001.
- Foundational: T009, T010, T012, T013, T014, T015, T017, T019 y T021 en paralelo.
- Las pruebas de cada historia marcadas con [P] en paralelo.
- Tras US1: US2, US3, US4 y US6 en paralelo si hay personas (cuidando que `WhoSoldViewModel` y `VerifySeller` se toquen de a uno: un agente por conjunto de archivos).

---

## Parallel Example: User Story 1

```text
Pruebas (en paralelo, deben fallar):
  T022 SellerEligibilityTest
  T023 VerifySellerTest
  T024 SellerVerificationContractTest
  T025 ConfirmSaleRequiresSellerIT
  T026 WhoSoldViewModelTest
  T027 WhoSoldScreenTest

Dominio (en paralelo):
  T028 SellerCredential + SellerEligibility
  T029 SellerVerification
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Fases 1 y 2.
2. Fase 3 (US1).
3. **Validar**: filas E1–E7 del quickstart y las pruebas de US1 en verde.
4. Demo en staging.

### Incremental Delivery

1. MVP (US1) → US2 y US3: con las tres P1 la autenticación en línea es segura y apta para el piloto.
2. US4: ventas compartidas.
3. US5: contingencia (Sprint 12, con `sync`).
4. US6: biometría.
5. Polish y PR.

### Parallel Team Strategy

- `backend-implementer`: fases 2, 3 a 8 en `backend/`.
- `android-implementer`: fases 2, 3 a 8 en `mobile/`.
- `contract-designer`: fase 1.
- `qa-engineer`: pruebas faltantes y T084.
- Cada uno en su conjunto de archivos, en la rama `feat/cu-17-verificar-vendedor`.

---

## Notes

- Ningún comportamiento fuera de `spec.md`; si algo debe cambiar, primero se cambia la spec.
- `[P]` = otros archivos, sin dependencias pendientes.
- Cada escenario `CU-17-E1..E34` tiene al menos una tarea de prueba que lo cita.
