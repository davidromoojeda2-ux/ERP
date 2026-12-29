---
description: "Tareas de CU-25: stock mínimo y avisos de stock bajo (Sprint 6)"
---

# Tasks: Stock mínimo y avisos de stock bajo (CU-25, Sprint 6)

**Input**: `specs/003-cu-25-stock-minimo/` ([plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md))

**Prerequisites**: Sprint 3 (catálogo de permisos, perfiles, `AuthorizationContext`, registro de dispositivos, `permissionGuard`); Sprint 4 (productos con estado); Sprint 5 (almacenes con tipo, stock, movimientos y kárdex); prototipo `prototipos-v2/web/web-stock-minimo.html`, aprobado el 2026-12-05.

**Tests**: obligatorias por la constitución (principio IV, TDD). Cada prueba lleva en su nombre el ID del escenario (`CU-25-E<n>`), se escribe primero y debe fallar antes de implementar. Las de separaciones (E12 de punta a punta) y ventas quedan escritas con `@Disabled("CU-23")` o `@Disabled("Sprint 9")` y su ID.

**Organization**: por historia de usuario; cada fase se puede probar por sí sola. Un commit atómico por tarea o grupo lógico, con Conventional Commits y el id `CU-25` (por ejemplo `feat(inventory): fijar el stock mínimo por sucursal (CU-25)`). Agentes: `contract-designer` (contratos), `backend-implementer` (backend), `angular-implementer` (web), `android-implementer` (app), `qa-engineer` (navegador y rendimiento).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (otros archivos, sin dependencias pendientes)
- **[Story]**: historia de usuario de `spec.md` (US1…US6)

## Path Conventions

- Backend: `backend/src/main/java/com/techstore/<módulo>/…` (abreviado `inventory/…`, `notifications/…`, `identity/…`, `catalog/…`, `audit/…`), pruebas en `backend/src/test/java/com/techstore/<módulo>/…`, migraciones en `backend/src/main/resources/db/migration/`
- Web: `web/projects/erp-admin/src/app/inventory/stock-minimum/…` (abreviado `web/…/stock-minimum/`), librería en `web/libs/ui/`
- App: `mobile/core/sync/…` y `mobile/feature/inventory/…`
- Navegador: `tests/e2e/`
- Contrato: `contracts/` (solo lo edita `contract-designer`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: contrato primero, dependencias y configuración.

- [ ] T001 Incorporar las 7 operaciones y los esquemas de `specs/003-cu-25-stock-minimo/contracts/admin-api.stock-minimum.yaml` a `contracts/openapi/admin-api.yaml`, con `x-permission` en cada operación (agente `contract-designer`)
- [ ] T002 [P] Incorporar `registerPushToken` y `deletePushToken` de `specs/003-cu-25-stock-minimo/contracts/mobile-api.push-token.yaml` a `contracts/openapi/mobile-api.yaml`, solo si el registro de dispositivos del Sprint 3 no guarda ya el token (research R10) (agente `contract-designer`)
- [ ] T003 [P] Crear los esquemas JSON de `StockBelowMinimum`, `StockMinimumChanged`, `ProductStatusChanged` (si el Sprint 4 no lo publica) y del mensaje de push `STOCK_LOW`/`STOCK_LOW_DIGEST` según `specs/003-cu-25-stock-minimo/contracts/events.md` en `contracts/events/stock-below-minimum.json`, `stock-minimum-changed.json`, `product-status-changed.json` y `push-stock-low.json` (agente `contract-designer`)
- [ ] T004 Regenerar el stub del servidor en `backend/`, el cliente Angular en `web/libs/api-client/` y el cliente Kotlin de `mobile-api` desde el contrato (skill `endpoint`)
- [ ] T005 [P] Agregar a `backend/pom.xml`, si los sprints anteriores no las trajeron: `shedlock-spring` y `shedlock-provider-jdbc-template`, `spring-boot-starter-mail`, `spring-boot-starter-thymeleaf`, `google-auth-library-oauth2-http`; en pruebas, WireMock y el contenedor genérico de Testcontainers para Mailpit (plan, Primary Dependencies)
- [ ] T006 [P] Mailpit en `infra/docker-compose.dev.yml` y las variables `TECHSTORE_FCM_CREDENTIALS_FILE` y `SPRING_MAIL_*` documentadas sin valores en `infra/README.md` (secretos fuera del repo)
- [ ] T007 [P] Propiedades de configuración con sus valores por defecto (research R12): `inventory/infrastructure/config/StaleStockProperties.java` (`default-days=90`), `notifications/infrastructure/config/StockAlertProperties.java` (`push-window-start=08:00`, `push-window-end=21:00`, `digest-time=08:00`, zona America/Lima) y su bloque en `backend/src/main/resources/application.yml`
- [ ] T008 [P] Datos semilla de prueba de `quickstart.md` (sucursales, almacenes con su tipo, productos, usuarios con sus perfiles y sucursales, usuario sin correo; Pedro con una copia del perfil ALMACENERO sin `stock_alert:receive`, porque la plantilla lo incluye y `CU-25-E14` pide que no lo tenga) en `backend/src/test/resources/seed/cu-25.sql`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: esquema, disponible para el aviso, permisos, eventos y puertos que usan todas las historias.

**⚠️ CRITICAL**: ninguna historia empieza antes de terminar esta fase.

- [ ] T009 Migración `V<n>__inventory_stock_minimum.sql` con `data-model.md` `StockMinimum.variant_id` y `StockMinimum.branch_id` (PK compuesta), `StockMinimum.min_qty`, `StockMinimum.replenish`, `StockMinimum.updated_by`, `StockMinimum.updated_at` y `StockMinimum.version`, y el índice parcial de la sección StockMinimum, en `backend/src/main/resources/db/migration/`
- [ ] T010 [P] Migración `V<n+1>__inventory_low_stock_alert.sql` con `data-model.md` `LowStockAlert.id`, `LowStockAlert.variant_id`, `LowStockAlert.branch_id`, `LowStockAlert.available_at_open`, `LowStockAlert.min_at_open`, `LowStockAlert.opened_at`, `LowStockAlert.closed_at` y `LowStockAlert.close_reason`, el índice único parcial, el índice de avisos abiertos por sucursal y el `CHECK` entre cierre y motivo, en `backend/src/main/resources/db/migration/`
- [ ] T011 [P] Migración `V<n+2>__inventory_stock_separated.sql`, solo si falta la columna de `data-model.md` (Requisitos previos, `inventory.stock`), en `backend/src/main/resources/db/migration/`
- [ ] T012 [P] Prueba de integración `VAlertAvailableIT`: suma tienda, depósito y lo que está en tránsito entre ellos dentro de la sucursal, menos separadas; lo que viene de otra sucursal no cuenta hasta recibirse; no cuentan servicio técnico, mermas, reservas de carrito ni almacenes inactivos; producto sin stock y sucursal sin tienda ni depósito dan 0 (FR-003; base de `CU-25-E11` y `CU-25-E13`) en `backend/src/test/java/com/techstore/inventory/infrastructure/persistence/VAlertAvailableIT.java`
- [ ] T013 Vista publicada con las columnas de `data-model.md` (Disponible para el aviso, `inventory.pub_alert_available`) en `backend/src/main/resources/db/migration/R__inventory_pub_alert_available.sql`
- [ ] T014 [P] Vista publicada `catalog.pub_variant_ref` de `data-model.md`, solo si el Sprint 4 no la tiene, con su prueba `VariantRefViewIT` (productos activos e inactivos, búsqueda por nombre y SKU), en `backend/src/main/resources/db/migration/catalog/R__catalog_pub_variant_ref.sql` y `backend/src/test/java/com/techstore/catalog/infrastructure/persistence/VariantRefViewIT.java`
- [ ] T015 [P] Declarar `stock_minimum:view`, `stock_minimum:edit`, `stock_alert:view` y `stock_alert:receive` y las entradas de menú Inventario › Stock mínimo, Stock bajo y Sin movimiento en `inventory/api/InventoryPermissions.java`; agregarlos a las plantillas de perfil de `docs/02` §3.2 (GERENTE, SUPERVISOR, ALMACENERO, COMPRADOR) en la semilla de perfiles de `identity` (FR-013, ADR-014)
- [ ] T016 [P] Eventos `StockBelowMinimum` y `StockMinimumChanged` según `contracts/events/` en `inventory/api/events/StockBelowMinimum.java` y `inventory/api/events/StockMinimumChanged.java`
- [ ] T017 [P] Enumeración `AlertCloseReason` según `data-model.md` `LowStockAlert.close_reason` en `inventory/domain/stock/AlertCloseReason.java`
- [ ] T018 [P] Puertos de salida `StockMinimumRepository`, `LowStockAlertRepository`, `AvailableForAlertQuery` (sobre la vista), `ProductDirectory` (sobre `catalog.pub_variant_ref`), `BranchDirectory` (sobre `BranchApi`) y `Clock` (America/Lima) en `inventory/application/port/out/`
- [ ] T019 Entidades JPA, repositorios y mapeadores de `StockMinimum` (con `@Version` sobre `data-model.md` `StockMinimum.version`) y `LowStockAlert`, y el adaptador de la vista del disponible, en `inventory/infrastructure/persistence/`
- [ ] T020 [P] Pruebas de arquitectura: `InventoryPermissionsArchTest` (cada puerto de entrada de `inventory` y `notifications` declara permiso o `@SystemOperation`, RNF-22, SC-006) y `CrossSchemaArchTest` (ninguna consulta toca tablas de otro esquema salvo vistas publicadas, ADR-009) en `backend/src/test/java/com/techstore/architecture/`. `ModuleOrderTest` y `LayerRulesTest` (`docs/02` §11.1) quedan en verde.
- [ ] T021 [P] Tabla `platform.shedlock` si falta (`V<n+5>__platform_shedlock.sql`), configuración de ShedLock y reenvío cada minuto de las publicaciones pendientes de Spring Modulith con más de un minuto, si el esqueleto del Sprint 2 no lo trae (research R3), con la prueba `EventRepublicationIT` (un consumidor que falla una vez se vuelve a ejecutar y una sola réplica reenvía) en `backend/src/main/java/com/techstore/shared/infrastructure/events/IncompletePublicationsJob.java` y `backend/src/test/java/com/techstore/shared/infrastructure/events/EventRepublicationIT.java`

**Checkpoint**: base lista; las historias pueden empezar.

---

## Phase 3: User Story 1 - Fijar el stock mínimo de un producto en la sucursal (Priority: P1) 🎯 MVP

**Goal**: Jorge fija el mínimo por producto y sucursal desde Inventario › Stock mínimo; el cambio queda auditado y la edición concurrente avisa del conflicto.

**Independent Test**: fijar el mínimo de un producto, verlo en la lista con su disponible, cambiarlo desde dos sesiones a la vez y comprobar el conflicto, la validación y la auditoría (quickstart, pasos 1–4). `CU-25-E5` y `CU-25-E6` necesitan la evaluación del aviso y se prueban en US2.

### Tests for User Story 1 ⚠️

- [ ] T022 [P] [US1] Prueba unitaria `StockMinimumTest`: `setMinimum` rechaza valores fuera de `data-model.md` `StockMinimum.min_qty` (`CU-25-E4`) y no cambia nada con el mismo valor (research R5) en `backend/src/test/java/com/techstore/inventory/domain/stock/StockMinimumTest.java`
- [ ] T023 [P] [US1] Prueba de integración `SetStockMinimumIT`: crea el mínimo desde la versión 0 y publica `StockMinimumChanged` `MIN_SET` de nulo a 5 (`CU-25-E1`); 409 `STOCK_MINIMUM_VERSION_CONFLICT` con el valor vigente 8 (`CU-25-E3`); 422 con -1, 2.5 y texto (`CU-25-E4`); reintento con el mismo valor responde 200 sin evento; 428 sin `If-Match`; 404 con producto inactivo; en `backend/src/test/java/com/techstore/inventory/application/SetStockMinimumIT.java`
- [ ] T024 [P] [US1] Prueba de integración `StockMinimumAccessIT`: Pedro con solo `stock_minimum:view` recibe 403 y nada cambia (`CU-25-E2`); otra sucursal responde 404 en listar, ver y guardar (`CU-25-E7`) en `backend/src/test/java/com/techstore/inventory/application/StockMinimumAccessIT.java`
- [ ] T025 [P] [US1] Prueba de integración `ListStockMinimumsIT`: productos con stock o con mínimo en la sucursal; `q` encuentra un producto activo sin stock; filtros `OPEN_ALERT`, `NO_MINIMUM`, `NOT_REPLENISHED`, categoría y marca; orden con aviso abierto primero; versión 0 sin mínimo; `getStockMinimum` con el desglose y `allowedActions` según el permiso (FR-002, FR-003) en `backend/src/test/java/com/techstore/inventory/application/ListStockMinimumsIT.java`
- [ ] T026 [P] [US1] Prueba de contrato de `listStockMinimums`, `getStockMinimum` y `setStockMinimum` (ETag, `If-Match`, ProblemDetail) en `backend/src/test/java/com/techstore/inventory/infrastructure/web/StockMinimumContractTest.java`
- [ ] T027 [P] [US1] Prueba de integración `StockMinimumAuditListenerIT`: por cada `StockMinimumChanged` queda una entrada con usuario, hora America/Lima, sucursal, producto, antes, después y motivo, sin duplicados por `eventId` (`CU-25-E1`, FR-014, SC-007) en `backend/src/test/java/com/techstore/audit/infrastructure/event/StockMinimumAuditListenerIT.java`
- [ ] T028 [P] [US1] Pruebas de la pantalla y su servicio: columnas del prototipo, selector solo con las sucursales del usuario, sin control de edición para Pedro (`CU-25-E2`), conflicto que muestra 8 (`CU-25-E3`), valores no válidos (`CU-25-E4`), panel con el desglose (FR-003) en `web/…/stock-minimum/stock-minimums-list/stock-minimums-list.component.spec.ts`

### Implementation for User Story 1

- [ ] T029 [US1] Agregado `StockMinimum` con `setMinimum` según `data-model.md` `StockMinimum.min_qty` y `StockMinimum.replenish` (reglas de la sección StockMinimum), sin Spring ni JPA, en `inventory/domain/stock/StockMinimum.java`
- [ ] T030 [US1] Caso de uso `SetStockMinimum` (permiso `stock_minimum:edit`; `If-Match` contra `data-model.md` `StockMinimum.version`; idempotencia de R5 antes de `If-Match`; producto activo por `ProductDirectory`; publica `StockMinimumChanged`; devuelve `alertChange = UNCHANGED` hasta T052) en `inventory/application/SetStockMinimum.java`
- [ ] T031 [P] [US1] Consultas `ListStockMinimums` y `GetStockMinimum` (permiso `stock_minimum:view`; sucursal ajena = 404) sobre `inventory.pub_alert_available` y `catalog.pub_variant_ref` en `inventory/application/ListStockMinimums.java`, `inventory/application/GetStockMinimum.java` e `inventory/infrastructure/persistence/StockMinimumQueries.java`
- [ ] T032 [US1] Controlador de `listStockMinimums`, `getStockMinimum` y `setStockMinimum` (ETag, `If-Match`, ProblemDetail) en `inventory/infrastructure/web/StockMinimumController.java`
- [ ] T033 [P] [US1] Consumidor `StockMinimumAuditListener` en `audit/infrastructure/event/StockMinimumAuditListener.java`
- [ ] T034 [P] [US1] Componente `stock-level-bar` (regla de nivel frente al mínimo del prototipo), solo si `ui` no lo tiene, con catálogo visual y pruebas, en `web/libs/ui/stock-level-bar/` (commit `feat(ui)`)
- [ ] T035 [US1] Pantalla Inventario › Stock mínimo con panel lateral (fila "En tránsito en la sucursal" solo si es mayor que 0), campo del mínimo y mensajes de conflicto y de valor no válido, con componentes de `ui`, ruta con `permissionGuard` (`stock_minimum:view`) y entrada de menú, sin la columna de sugerencia, en `web/…/stock-minimum/stock-minimums-list/`

**Checkpoint**: US1 se puede probar sola (mínimos guardados, conflicto, permisos y auditoría).

---

## Phase 4: User Story 2 - Recibir un push cuando un producto llega al mínimo, una vez por caída (Priority: P1)

**Goal**: cada caída al mínimo abre un aviso y envía un solo push a quienes tienen `stock_alert:receive` en la sucursal; fuera del horario sale agrupado a las 08:00; tocarlo abre la consulta de stock en la app.

**Independent Test**: con un mínimo fijado, bajar el disponible con ajustes y transferencias, seguir bajándolo, subirlo y volver a bajarlo; contar avisos y push y revisar quién los recibe (quickstart, pasos 5–11).

### Tests for User Story 2 ⚠️

- [ ] T036 [P] [US2] Pruebas unitarias de `StockMinimum.shouldAlert` (mínimo 0, sin reposición, producto inactivo, igual y por debajo) y de `LowStockAlert` (tabla de transiciones de `data-model.md`) en `backend/src/test/java/com/techstore/inventory/domain/stock/StockMinimumAlertRuleTest.java` y `LowStockAlertTest.java`
- [ ] T037 [P] [US2] Prueba de integración `EvaluateLowStockIT`: abre y publica `StockBelowMinimum` con disponible 5 y mínimo 5 (`CU-25-E8`); sin segundo evento con 4 (`CU-25-E9`); cierra `ABOVE_MINIMUM` con 12 y abre otro al volver a 5 (`CU-25-E10`); reserva de carrito sin aviso (`CU-25-E11`); unidad separada cuenta (`CU-25-E12` con `separated` en la base; de punta a punta con `@Disabled("CU-23")`); transferencias tienda → depósito (también mientras está en tránsito) y tienda → servicio técnico (`CU-25-E13`); fijar 5 con disponible 4 abre (`CU-25-E5`) y bajar a 0 cierra `MINIMUM_ZERO` (`CU-25-E6`); cambio de mínimo con aviso abierto sin otro evento; sucursal sin tienda ni depósito; en `backend/src/test/java/com/techstore/inventory/application/EvaluateLowStockIT.java`
- [ ] T038 [P] [US2] Prueba de concurrencia `ConcurrentLowStockIT`: 100 salidas simultáneas del cargador abren un solo aviso y un solo evento (`CU-25-E15`, SC-002); una entrada y una salida simultáneas dejan el estado final correcto (research R4) en `backend/src/test/java/com/techstore/inventory/application/ConcurrentLowStockIT.java`
- [ ] T039 [P] [US2] Prueba de integración `StockChangedPublicationIT`: cada caso de uso de `inventory` que cambia `on_hand` o `separated` (entradas, salidas, ajustes, conteos y transferencias al enviar y al recibir) publica `StockChanged` (FR-006) en `backend/src/test/java/com/techstore/inventory/application/StockChangedPublicationIT.java`
- [ ] T040 [P] [US2] Prueba de integración `OfflineSyncLowStockIT`: operaciones de una caja sin conexión sincronizadas a las 11:40 abren el aviso y publican el evento en ese momento (`CU-25-E17`) en `backend/src/test/java/com/techstore/inventory/application/OfflineSyncLowStockIT.java`
- [ ] T041 [P] [US2] Prueba de integración `ProductStatusChangedListenerIT`: desactivar cierra los avisos del producto en todas las sucursales con `PRODUCT_INACTIVE`; reactivar evalúa cada sucursal con mínimo (edge case, research R7) en `backend/src/test/java/com/techstore/inventory/infrastructure/event/ProductStatusChangedListenerIT.java`
- [ ] T042 [P] [US2] Prueba de integración `SendStockAlertPushIT` con `FakePushGateway`: Lucía y Jorge reciben "Stock bajo en Miraflores: Samsung Galaxy A55 5G 256 GB, quedan 5 (mínimo 5)" (`CU-25-E8`); Pedro y el usuario de San Isidro no (`CU-25-E14`); un solo push por aviso y usuario según `data-model.md` `NotificationDelivery.dedup_key` (`CU-25-E15`); aviso abierto a las 22:30 sin push inmediato (`CU-25-E16`); reintento `SKIPPED` si el aviso se cerró; `FAILED` al llegar a `data-model.md` `NotificationDelivery.attempts` = 5; `UNREGISTERED` llena `data-model.md` `PushToken.revoked_at`; quien pierde el permiso ya no recibe; sin datos de clientes; en `backend/src/test/java/com/techstore/notifications/application/SendStockAlertPushIT.java`
- [ ] T043 [P] [US2] Prueba de integración `StockDigestPushIT`: a las 08:00 un solo push agrupado por usuario y sucursal "1 producto bajo el mínimo" con los avisos abiertos entre las 21:00 y las 08:00 que siguen abiertos (`CU-25-E16`); el que se abrió y cerró de noche no cuenta; relanzar el job no repite; en `backend/src/test/java/com/techstore/notifications/application/StockDigestPushIT.java`
- [ ] T044 [P] [US2] Prueba de integración y de contrato `PushTokenIT`: registrar, renovar, otro usuario toma el dispositivo, baja al cerrar sesión, 403 sin `push_token:register`, 404 `DEVICE_NOT_REGISTERED` (research R10) en `backend/src/test/java/com/techstore/notifications/infrastructure/web/PushTokenIT.java`
- [ ] T045 [P] [US2] Prueba `FcmPushGatewayTest` con WireMock: mensaje de datos de `contracts/events/push-stock-low.json` por la API HTTP v1, token de la cuenta de servicio, `UNREGISTERED` y errores 5xx reintentables, sin el token en los registros, en `backend/src/test/java/com/techstore/notifications/infrastructure/push/FcmPushGatewayTest.java`
- [ ] T046 [P] [US2] Pruebas de la app: `PushRouterTest` (`STOCK_LOW` abre la consulta de stock del producto en la sucursal, `CU-25-E18`; `STOCK_LOW_DIGEST` abre la de la sucursal; otro `userId` no se muestra; sin conexión abre igual con los datos de Room), `NotificationPermissionTest` (en Android 13 o superior lo pide después de iniciar sesión y respeta la negativa) y `PushTokenWorkerTest` (registra al iniciar sesión y en `onNewToken`, da de baja al cerrar sesión, reintenta sin conexión) en `mobile/core/sync/src/test/`

### Implementation for User Story 2

- [ ] T047 [US2] `StockMinimum.shouldAlert` y agregado `LowStockAlert` (`open`, `close`) según `data-model.md` `LowStockAlert.available_at_open`, `LowStockAlert.min_at_open` y `LowStockAlert.close_reason` en `inventory/domain/stock/`
- [ ] T048 [US2] Caso de uso de sistema `EvaluateLowStock`: `SELECT … FOR UPDATE` del mínimo, disponible de la vista, `INSERT … ON CONFLICT DO NOTHING RETURNING` y `StockBelowMinimum` solo si insertó, cierre con motivo y sin evento (research R3, R4) en `inventory/application/EvaluateLowStock.java` y su adaptador en `inventory/infrastructure/persistence/`
- [ ] T049 [US2] Evento interno `StockChanged` y `StockChangedListener` (`@ApplicationModuleListener`), y su publicación desde los casos de uso de stock del Sprint 5 y 6 (coordinar con las historias de transferencias, conteos y reservas; la de transferencias publica `StockChanged` al enviar y al recibir, y la vista lee sus cantidades en tránsito, research R2): evento en `inventory/application/` y listener en `inventory/infrastructure/event/`
- [ ] T050 [P] [US2] `ProductStatusChanged` en `catalog` si falta (`catalog/api/events/ProductStatusChanged.java` y su publicación al activar o desactivar) y `ProductStatusChangedListener` en `inventory/infrastructure/event/ProductStatusChangedListener.java`
- [ ] T051 [P] [US2] `LowStockAlertApi` (`isOpen`, `findOpenAlerts`, `findOpenAlertsOpenedBetween`, `findBranchesWithOpenAlerts`) según `contracts/events.md` en `inventory/api/LowStockAlertApi.java` e `inventory/application/LowStockAlertQueries.java`
- [ ] T052 [US2] Conectar `SetStockMinimum` con `EvaluateLowStock` en la misma transacción y devolver `alertChange` `OPENED` o `CLOSED` (`CU-25-E5`, `CU-25-E6`) en `inventory/application/SetStockMinimum.java`
- [ ] T053 [P] [US2] `AuthorizationDirectory.findUsersWithPermission(permission, branchId)` en `identity` si falta, con su prueba, en `identity/api/AuthorizationDirectory.java`, y el puerto `RecipientDirectory` en `notifications/application/port/out/`; declarar `inventory::api` e `identity::api` como dependencias permitidas en `notifications/package-info.java`
- [ ] T054 [US2] Migración `V<n+4>__notifications_push.sql` con `data-model.md` `PushToken.device_id`, `PushToken.user_id`, `PushToken.token`, `PushToken.platform`, `PushToken.registered_at`, `PushToken.refreshed_at` y `PushToken.revoked_at`, y `NotificationDelivery.id`, `NotificationDelivery.kind`, `NotificationDelivery.dedup_key`, `NotificationDelivery.user_id`, `NotificationDelivery.branch_id`, `NotificationDelivery.ref_id`, `NotificationDelivery.status`, `NotificationDelivery.skip_reason`, `NotificationDelivery.attempts`, `NotificationDelivery.last_error`, `NotificationDelivery.created_at` y `NotificationDelivery.sent_at`, con sus índices, en `backend/src/main/resources/db/migration/`
- [ ] T055 [US2] Persistencia de `PushToken` y registro de envíos `DeliveryLog` (alta con `ON CONFLICT DO NOTHING` sobre `data-model.md` `NotificationDelivery.dedup_key`; transiciones de `NotificationDelivery.status`) en `notifications/infrastructure/persistence/`
- [ ] T056 [P] [US2] Puerto `PushGateway` y adaptador `FcmPushGateway` (API HTTP v1, research R10) en `notifications/application/port/out/PushGateway.java` y `notifications/infrastructure/push/FcmPushGateway.java`
- [ ] T057 [P] [US2] Permiso `push_token:register` en `notifications/api/NotificationsPermissions.java` y en la base de todo colaborador con usuario de la semilla de perfiles (`docs/02` §3.2); `RegisterPushToken` y `DeletePushToken` (solo sobre el usuario y el dispositivo de la sesión) y su controlador de `mobile-api` en `notifications/application/` y `notifications/infrastructure/web/PushTokenController.java`
- [ ] T058 [US2] Caso de uso `SendStockAlertPush`, llamado por un listener de `StockBelowMinimum` en `notifications/infrastructure/event/`: horario por `openedAt` con `StockAlertProperties`, destinatarios al enviar, idempotencia por usuario, reintento hasta 5 y omisión si el aviso se cerró (research R9) en `notifications/application/SendStockAlertPush.java`
- [ ] T059 [US2] `StockDigestJob` a las 08:00 America/Lima con la parte del push agrupado de `SendStockDigest` en `notifications/infrastructure/scheduling/StockDigestJob.java` y `notifications/application/SendStockDigest.java`
- [ ] T060 [P] [US2] Consulta de stock del producto en la sucursal, solo si la app no la tiene: pantalla de solo lectura desde Room con el desglose por almacén, componentes de `:core:designsystem` y pruebas del ViewModel, en `mobile/feature/inventory/src/main/java/…/stockconsultation/`
- [ ] T061 [US2] `PushMessagingService`, pedido del permiso de notificaciones en Android 13 o superior, registro del token con WorkManager al iniciar sesión y en `onNewToken`, baja al cerrar sesión, y enrutado del push a la consulta de stock con una descarga inmediata de la sucursal si hay conexión (research R16) en `mobile/core/sync/src/main/java/…/push/`

**Checkpoint**: US1 + US2 forman el MVP: mínimos y push una vez por caída.

---

## Phase 5: User Story 3 - Recibir el resumen diario por correo (Priority: P2)

**Goal**: con correo configurado, a las 08:00 cada destinatario recibe un correo por sucursal con avisos abiertos; nunca vacío ni repetido. Sin correo, nada falla (research R11).

**Independent Test**: con avisos en Miraflores y ninguno en San Isidro, ejecutar el resumen dos veces y revisar Mailpit (quickstart, paso 12).

### Tests for User Story 3 ⚠️

- [ ] T062 [P] [US3] Prueba de integración `StockDigestEmailIT` con Mailpit: "Stock bajo en Miraflores: 3 productos" con producto, disponible, mínimo, fecha de apertura y enlace a Stock bajo para Lucía y Jorge (`CU-25-E19`); nada de San Isidro (`CU-25-E20`); un correo por sucursal para Jorge (`CU-25-E21`); el segundo intento no envía (`CU-25-E22`); usuario sin correo queda `SKIPPED` con `NO_EMAIL` según `data-model.md` `NotificationDelivery.skip_reason` sin detener a los demás; sin correo configurado no hay envíos ni filas de correo y el push agrupado sale igual (`CU-25-E34`); en `backend/src/test/java/com/techstore/notifications/application/StockDigestEmailIT.java`
- [ ] T063 [P] [US3] Prueba `StockDigestTemplateTest`: texto y HTML con fechas en America/Lima, enlace correcto y sin datos de clientes, en `backend/src/test/java/com/techstore/notifications/infrastructure/mail/StockDigestTemplateTest.java`

### Implementation for User Story 3

- [ ] T064 [P] [US3] Puerto `MailGateway` y adaptador `SmtpMailGateway` en `notifications/application/port/out/MailGateway.java` y `notifications/infrastructure/mail/SmtpMailGateway.java`, que dice si el correo está configurado; si la Parte B de la especificación 009 ya los creó, se reutilizan
- [ ] T065 [P] [US3] Plantillas Thymeleaf del resumen en `backend/src/main/resources/templates/notifications/stock-digest.txt` y `stock-digest.html`
- [ ] T066 [US3] Parte de correo de `SendStockDigest`, después del push agrupado: un correo por usuario, sucursal y día con `STOCK_DIGEST_EMAIL`, nunca vacío, `SKIPPED` si la persona no tiene correo y ninguno si la instalación no lo tiene configurado (research R11) en `notifications/application/SendStockDigest.java`

**Checkpoint**: resumen diario funcionando.

---

## Phase 6: User Story 4 - Consultar el listado "Stock bajo" (Priority: P2)

**Goal**: Jorge, Lucía y Pedro ven los avisos abiertos de sus sucursales, ordenados por faltante.

**Independent Test**: con avisos en dos sucursales, entrar con usuarios de distintas sucursales y permisos y comprobar contenido, filtros y orden (quickstart, pasos 13–14).

### Tests for User Story 4 ⚠️

- [ ] T067 [P] [US4] Prueba de integración `ListLowStockAlertsIT`: Galaxy A55 "faltan 2" y cargador "faltan 4", de mayor a menor faltante, con fecha de apertura (`CU-25-E23`); filtros de sucursal, categoría, marca y búsqueda (`CU-25-E24`, FR-010); 403 sin `stock_alert:view` y sucursales ajenas ignoradas (`CU-25-E25`) en `backend/src/test/java/com/techstore/inventory/application/ListLowStockAlertsIT.java`
- [ ] T068 [P] [US4] Prueba de contrato de `listLowStockAlerts` en `backend/src/test/java/com/techstore/inventory/infrastructure/web/LowStockAlertContractTest.java`
- [ ] T069 [P] [US4] Pruebas de la pantalla: columnas, orden, filtros, estado vacío y menús Stock bajo y Sin movimiento ocultos sin `stock_alert:view` (`CU-25-E25`) en `web/…/stock-minimum/low-stock-list/low-stock-list.component.spec.ts`

### Implementation for User Story 4

- [ ] T070 [US4] Consulta `ListLowStockAlerts` (permiso `stock_alert:view`; `shortfall = minimum − available + 1`; orden de `contracts/`) y su controlador en `inventory/application/ListLowStockAlerts.java` e `inventory/infrastructure/web/LowStockAlertController.java`
- [ ] T071 [US4] Pantalla Inventario › Stock bajo con componentes de `ui`, ruta con `permissionGuard` (`stock_alert:view`) y entradas de menú, sin el botón de borrador de OC (Sprint 7), en `web/…/stock-minimum/low-stock-list/`

**Checkpoint**: el push lleva a un listado en la web.

---

## Phase 7: User Story 5 - Dejar de reponer y reanudar un producto en la sucursal (Priority: P2)

**Goal**: Jorge deja de reponer un producto con motivo (se cierra su aviso y no abre otros) y puede reanudarlo.

**Independent Test**: dejar de reponer un producto con aviso, bajar su stock, reanudarlo y revisar avisos y auditoría (quickstart, paso 15). Depende de US2 para los avisos.

### Tests for User Story 5 ⚠️

- [ ] T072 [P] [US5] Prueba unitaria `StockMinimumReplenishmentTest`: motivo obligatorio de 3 a 300 caracteres (`CU-25-E29`) y transiciones idempotentes de `data-model.md` `StockMinimum.replenish` en `backend/src/test/java/com/techstore/inventory/domain/stock/StockMinimumReplenishmentTest.java`
- [ ] T073 [P] [US5] Prueba de integración `ReplenishmentIT`: dejar de reponer con "Modelo descontinuado" cierra el aviso `REPLENISHMENT_STOPPED` y publica el evento con el motivo (`CU-25-E26`); sin avisos en Miraflores mientras no se repone y San Isidro sin cambios (`CU-25-E27`); reanudar con disponible 0 y mínimo 2 abre el aviso y publica `StockBelowMinimum` (`CU-25-E28`); 409, 403 y reintento idempotente; en `backend/src/test/java/com/techstore/inventory/application/ReplenishmentIT.java`
- [ ] T074 [P] [US5] Prueba de contrato de `stopReplenishment` y `resumeReplenishment` en `backend/src/test/java/com/techstore/inventory/infrastructure/web/StockMinimumContractTest.java`
- [ ] T075 [P] [US5] Pruebas de la pantalla: diálogo que no guarda sin motivo (`CU-25-E29`), estado "sin reposición", botón de reanudar y acciones ocultas sin `stock_minimum:edit` en `web/…/stock-minimum/stock-minimums-list/stock-minimums-list.component.spec.ts`

### Implementation for User Story 5

- [ ] T076 [US5] `StockMinimum.stopReplenishment` y `resumeReplenishment` según `data-model.md` `StockMinimum.replenish`, y casos de uso `StopReplenishment` (cierra el aviso) y `ResumeReplenishment` (evalúa), con permiso `stock_minimum:edit`, `If-Match` y `StockMinimumChanged`, en `inventory/domain/stock/StockMinimum.java`, `inventory/application/StopReplenishment.java` e `inventory/application/ResumeReplenishment.java`
- [ ] T077 [US5] Operaciones `stopReplenishment` y `resumeReplenishment` en `inventory/infrastructure/web/StockMinimumController.java`
- [ ] T078 [US5] Acciones "Dejar de reponer" (diálogo con motivo de `ui`) y "Reanudar" en el panel de `web/…/stock-minimum/stock-minimums-list/`

**Checkpoint**: los avisos de productos que no se compran se pueden apagar.

---

## Phase 8: User Story 6 - Consultar las unidades sin movimiento (Priority: P3)

**Goal**: Jorge ve las unidades y cantidades sin movimiento por más días que el plazo; no genera avisos.

**Independent Test**: con unidades de distintas antigüedades, abrir el listado con 90 y con 60 días y comprobar que no sale ningún aviso (quickstart, paso 16).

### Tests for User Story 6 ⚠️

- [ ] T079 [P] [US6] Prueba de integración `FnStaleStockIT`: IMEI 356789104523411 con 100 días y sin la unidad del 15/02/2027 (`CU-25-E30`); 30 cargadores con 120 días (`CU-25-E31`); plazo de 60 días (`CU-25-E32`); búsqueda por IMEI, filtro por almacén, sin unidades `VENDIDO` ni `BAJA`, días en America/Lima; en `backend/src/test/java/com/techstore/inventory/infrastructure/persistence/FnStaleStockIT.java`
- [ ] T080 [P] [US6] Prueba de integración `StaleStockNoNotificationIT`: con una unidad de 200 días, al correr los jobs del día no hay eventos ni filas en el registro de envíos (`CU-25-E33`) en `backend/src/test/java/com/techstore/inventory/application/StaleStockNoNotificationIT.java`
- [ ] T081 [P] [US6] Prueba de contrato de `listStaleStock` (límites de `minDays`, plazo por defecto) en `backend/src/test/java/com/techstore/inventory/infrastructure/web/StaleStockContractTest.java`
- [ ] T082 [P] [US6] Pruebas de la pantalla: plazo por defecto 90 y cambio a 60, filtro por almacén, búsqueda por nombre, serie o IMEI y totales, en `web/…/stock-minimum/stale-stock-list/stale-stock-list.component.spec.ts`

### Implementation for User Story 6

- [ ] T083 [US6] Migración `V<n+3>__inventory_movement_idx.sql` con los índices de `data-model.md` (Función `inventory.fn_stale_stock`) y la función en `R__inventory_fn_stale_stock.sql`, en `backend/src/main/resources/db/migration/`
- [ ] T084 [US6] Consulta `ListStaleStock` (permiso `stock_alert:view`; plazo por defecto de `StaleStockProperties`) y su controlador en `inventory/application/ListStaleStock.java` e `inventory/infrastructure/web/StaleStockController.java`
- [ ] T085 [US6] Pantalla Inventario › Sin movimiento con componentes de `ui` y ruta con `permissionGuard` (`stock_alert:view`) en `web/…/stock-minimum/stale-stock-list/`

**Checkpoint**: todas las historias completas.

---

## Phase 9: Polish & Cross-Cutting Concerns

- [ ] T086 [P] Prueba de navegador con Playwright (Python) del recorrido web del quickstart (mínimos, conflicto, permisos, Stock bajo, dejar de reponer, Sin movimiento) con capturas, en `tests/e2e/test_cu_25_stock_minimo.py` (agente `qa-engineer`)
- [ ] T087 [P] Prueba de rendimiento `StockListsPerformanceIT` (`@Tag("perf")`, fuera de la suite rápida): 5 000 productos y 20 000 unidades serializadas, los tres listados < 2 s y `EXPLAIN` sin recorridos completos de tablas grandes (SC-005) en `backend/src/test/java/com/techstore/inventory/application/StockListsPerformanceIT.java`
- [ ] T088 [P] Comparar las tres pantallas con `prototipos-v2/web/web-stock-minimo.html` y correr `python tests/prototipos/verificar_prototipos.py`; diferencias justificadas en el PR
- [ ] T089 [P] Verificar que `docs/02` §2.3, §2.4, §3.2 y §14 coinciden con el código y que `ApplicationModules.verify()` pasa; regenerar `docs/uml/02-componentes.puml` y su SVG si cambió alguna dependencia; `python tools/docs/generar_indice.py --check`
- [ ] T090 Ejecutar en `backend/` `mvn verify` (con verificación de módulos y cobertura que falla si `inventory.domain` baja de 80 %, constitución IV), la prueba `perf`, `pnpm lint`, `pnpm test`, `./gradlew testDebugUnitTest ktlintCheck detekt` en `mobile/` y la prueba de navegador; dejar comandos y salida en el PR
- [ ] T091 Medición en el piloto: SC-001 (desde el movimiento que abrió el aviso hasta `notification_delivery.sent_at`), SC-003 (dos semanas de horas de envío) y SC-004 (dos compradores fijando un mínimo); resultados en el PR, con la consulta y el método de `specs/003-cu-25-stock-minimo/quickstart.md` (Medición)
- [ ] T092 Revisión con `reviewer` (límites de módulo, permisos, auditoría, idempotencia) y `security-reviewer` (tokens de push, destinatarios, credenciales de FCM y SMTP) antes de abrir el PR; aviso en `#techstore-avisos` con `tools/notify/slack-notify.ps1`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Fase 1)**: T001–T003 antes de T004; T005–T008 en paralelo con T001.
- **Foundational (Fase 2)**: depende de la Fase 1; bloquea todas las historias. T012 antes de T013; T009 y T010 antes de T019.
- **US1 (Fase 3)**: depende de la Fase 2.
- **US2 (Fase 4)**: depende de US1 (necesita mínimos y `SetStockMinimum`); T053–T057 pueden empezar en cuanto termina la Fase 2; T060 antes de T061.
- **US3 (Fase 5)**: depende de US2 (avisos, destinatarios, registro de envíos y `StockDigestJob`).
- **US4 (Fase 6)**: depende de US2 (avisos abiertos); puede ir en paralelo con US3.
- **US5 (Fase 7)**: depende de US2; `StockMinimum.java`, `StockMinimumController.java` y la pantalla de mínimos se editan en serie con US1 y US2.
- **US6 (Fase 8)**: solo depende de la Fase 2; puede ir en paralelo con US1.
- **Polish (Fase 9)**: al final; T091 necesita el piloto.

### Within Each User Story

- Pruebas primero, fallando; luego dominio → casos de uso → controlador → web o app.
- `StockMinimum.java`, `SetStockMinimum.java`, `StockMinimumController.java`, `SendStockDigest.java` y `stock-minimums-list` los tocan varias historias: una tarea a la vez sobre esos archivos.

### Parallel Opportunities

- Fase 1: T002, T003 y T005–T008 con T001.
- Fase 2: T010, T011, T012, T014, T015, T016, T017, T018, T020 y T021 en paralelo después de T009.
- US1: T022–T028 en paralelo; T031, T033 y T034 en paralelo; la web (T034–T035) en paralelo con el backend una vez listo el cliente (T004).
- US2: T036–T046 en paralelo; T050, T051, T053, T056, T057 y T060 en paralelo; la app (T060–T061) en paralelo con el backend.
- US3: T062–T065 en paralelo.
- US4 y US6: en paralelo entre sí y con US3.
- Fase 9: T086, T087, T088 y T089 en paralelo.

## Parallel Example: User Story 2

```text
Agente backend-implementer (inventory): T036 reglas, T037 EvaluateLowStockIT, T038 concurrencia, T039 StockChanged, T040 sin conexión, T041 producto desactivado
Agente backend-implementer (notifications): T042 push, T043 agrupado, T044 token, T045 FCM → T054–T059
Agente android-implementer: T046 pruebas → T060 consulta de stock → T061 push y token
```

## Implementation Strategy

### MVP First (US1 + US2)

1. Fases 1 y 2.
2. US1: fijar mínimos con conflicto, permisos y auditoría.
3. US2: aviso una vez por caída con push y agrupado de las 08:00.
4. **Validar**: con esto el comprador y la supervisora ya se enteran a tiempo de un quiebre de stock.

### Incremental Delivery

1. MVP (US1 + US2) → demo con el comprador y la supervisora de Miraflores.
2. US3 y US4 → resumen por correo y listado "Stock bajo".
3. US5 → apagar avisos de productos que ya no se reponen.
4. US6 → listado "Sin movimiento" (puede adelantarse porque no depende de los avisos).

## Notes

- Cada prueba nombra su escenario; los 34 escenarios `CU-25-E1..E34` quedan cubiertos: E1–E4 y E7 en T022–T028; E5, E6 y E8–E18 en T036–T046; E19–E22 y E34 en T062–T063; E23–E25 en T067–T069; E26–E29 en T072–T075; E30–E33 en T079–T082.
- Criterios de éxito: SC-001 en T091 (y la idempotencia de T042); SC-002 en T038; SC-003 en T062 y T091; SC-004 en T091; SC-005 en T087; SC-006 en T020, T024 y T067; SC-007 en T027 y T073.
- `contracts/` solo lo edita `contract-designer` (T001–T003).
- E12 de punta a punta y las pruebas con ventas quedan deshabilitadas con su ID hasta CU-23 y el Sprint 9; la regla ya se prueba con `separated` en la base (T012, T037).
- Fuera de alcance aquí: sugerencias (RF-INV-11, Sprint 14) y borrador de OC desde "Stock bajo" (RF-PUR-03, Sprint 7).
