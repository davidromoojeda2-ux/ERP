# Implementation Plan: Stock mínimo y avisos de stock bajo (CU-25, Sprint 6)

**Branch**: `feat/cu-25-stock-minimo` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/003-cu-25-stock-minimo/spec.md` (aprobada el 2026-12-05 con el prototipo `web-stock-minimo.html`)

## Summary

El responsable de reposición fija un mínimo por producto y sucursal, y quienes reciben avisos se enteran una sola vez por caída cuando el disponible llega al mínimo.
- **Backend (`inventory`):** agregados `StockMinimum` y `LowStockAlert`; disponible para el aviso calculado en la vista publicada `inventory.v_alert_available` (tienda + depósito + lo que está en tránsito entre ellos dentro de la sucursal − separadas; sin reservas de carrito); evaluación por el evento interno `StockChanged`, serializada por producto y sucursal con `SELECT … FOR UPDATE` sobre el mínimo y un índice único parcial que impide dos avisos abiertos; `StockBelowMinimum` y `StockMinimumChanged` por el outbox.
- **Avisos (`notifications`):** push por FCM (API HTTP v1) a los usuarios con `stock_alert:receive` en la sucursal, idempotente por aviso y usuario; fuera de 08:00–21:00 se agrupa en un push a las 08:00; resumen diario por correo a las 08:00 con ShedLock, uno por usuario, sucursal y día, nunca vacío. Registro de envíos para la idempotencia y la medición.
- **Listados:** "Stock mínimo", "Stock bajo" y "Sin movimiento" (`inventory.fn_stale_stock`), con datos del producto desde la vista publicada `catalog.v_variant_ref`.
- **Seguridad:** permisos `stock_minimum:view/edit` y `stock_alert:view/receive` (ADR-014), filtro por sucursal (sucursal ajena = 404), auditoría por `StockMinimumChanged`, `If-Match` en las escrituras.
- **Web:** tres pantallas con componentes de `ui`, fieles al prototipo. **App:** registra el token de push y abre la consulta de stock del producto al tocar el aviso (lee Room).

Decisiones en [research.md](research.md).

> **Ajuste del 2026-12-07 (spec 004, R2):** el stock se cuenta por variante, así que los datos usan `variant_id` en lugar de `product_id`. Lo aprobado en `spec.md` no cambia: el «producto» que se ve en pantalla, como «Samsung Galaxy A55 5G 256 GB», es una variante.

## Technical Context

**Language/Version**: Java 25 (LTS) en el backend; TypeScript con Angular en la web; Kotlin en la app. Las versiones exactas las fija el esqueleto del Sprint 2.

**Primary Dependencies**: Spring Boot + Spring Modulith (eventos con outbox, `@ApplicationModuleListener`, reenvío de publicaciones pendientes), Spring Security (`PermissionEvaluator` propio), Spring Data JPA, Flyway. Nuevas en el backend, si los sprints anteriores no las trajeron: ShedLock (`shedlock-spring` + proveedor JDBC, ya previsto en `docs/02` §5.2 y §14.3), `spring-boot-starter-mail` con plantillas Thymeleaf, `google-auth-library-oauth2-http` para el token de FCM (R10, R11). Web: Angular (standalone, signals), Angular Material envuelto en `ui` (ADR-008), cliente generado desde `contracts/openapi/admin-api.yaml`. App: Firebase Cloud Messaging (`firebase-messaging`), Room, WorkManager, Hilt.

**Storage**: PostgreSQL. `inventory`: tablas `stock_minimum` y `low_stock_alert`, columna `stock.separated` si falta, vista `v_alert_available`, función `fn_stale_stock` e índices de `movement`. `notifications`: tablas `push_token` y `notification_delivery`. `catalog`: vista `v_variant_ref` si falta. `platform`: `shedlock` si falta. Migraciones Flyway versionadas y repetibles (`R__` para vista y función).

**Testing**: JUnit 5, AssertJ, Testcontainers (PostgreSQL y Mailpit), Spring Modulith `ApplicationModuleTest` y `Scenario` para eventos, `verify()`, ArchUnit (permiso declarado en cada puerto de entrada; sin consultas a tablas de otro esquema), pruebas de contrato contra el OpenAPI, prueba de concurrencia con 100 hilos (`ConcurrentLowStockIT`), prueba de rendimiento `@Tag("perf")` con `EXPLAIN`. FCM con un doble (`FakePushGateway`) en pruebas y WireMock para el adaptador HTTP. Web: pruebas de componentes y servicios. App: pruebas unitarias del ViewModel y del enrutado del push. Navegador: Playwright para Python (`tests/e2e`). Cada prueba lleva su ID `CU-25-E<n>` en el nombre.

**Target Platform**: servidor Linux con Docker en la nube (ADR-015, dos réplicas); navegadores de RNF-14; Android de RNF-14 con Google Play Services.

**Project Type**: aplicación web + API (monolito modular) + app Android, más los contratos.

**Performance Goals**: push en < 1 min para el 95 % dentro del horario (SC-001); listados < 2 s con 5 000 productos y 20 000 unidades serializadas (SC-005); evaluación del aviso fuera de la transacción del movimiento (la venta no espera).

**Constraints**: zona America/Lima para el horario, el resumen y los días sin movimiento; un aviso abierto por producto y sucursal; sin datos de clientes en push, correo ni eventos; credenciales de FCM y SMTP fuera del repo; denegación por defecto (RN-23); la app lee de Room (offline-first).

**Scale/Scope**: 5 000 productos por sucursal y pocas sucursales; decenas de avisos al día; 3 pantallas web nuevas; 1 pantalla de la app (consulta de stock del producto) si aún no existe; 9 operaciones HTTP (7 de admin, 2 de mobile); 2 eventos públicos, 1 de `catalog` si falta y 1 interno.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cumple | Cómo |
|---|---|---|
| I. Especificación primero | Sí | `spec.md` aprobada el 2026-12-05 con el prototipo; el plan no agrega comportamiento. `allowedActions` y `alertChange` solo reflejan permisos y resultados que la spec ya define; el push agrupado abre la consulta de stock de la sucursal porque no tiene un solo producto (R16) |
| II. Contrato primero | Sí | Operaciones, mensaje de push y eventos propuestos en [contracts/](contracts/); `contract-designer` los pasa a `contracts/openapi/admin-api.yaml`, `contracts/openapi/mobile-api.yaml` y `contracts/events/` como primera tarea |
| III. Módulos con límites | Sí | Mínimo, aviso y listados en `inventory`; envío y tokens en `notifications`; destinatarios por la API pública de `identity`; producto por la vista publicada de `catalog` (ADR-009); `audit` por el evento. `notifications` consulta los avisos por `LowStockAlertApi`. Dominio sin Spring ni JPA |
| IV. Pruebas primero | Sí | TDD con `CU-25-E1..E33`: dominio (`shouldAlert`, transiciones, validación), integración con Testcontainers (vista del disponible, apertura y cierre, concurrencia, horario, resumen, `fn_stale_stock`), módulo con `Scenario`, contrato, permisos, componentes web, app y Playwright. E12 y las de ventas quedan escritas y deshabilitadas con su ID hasta CU-23 y el Sprint 9 |
| V. Negocio peruano | Sí | Horario, resumen y días en America/Lima; cantidades enteras; sin montos (no hay dinero en esta historia) |
| VI. Seguridad y auditoría | Sí | Permisos `stock_minimum:view/edit` y `stock_alert:view/receive` declarados en `InventoryPermissions`; verificación en la capa de aplicación; sucursal ajena = 404, sin `edit` = 403; auditoría de cada cambio de mínimo y de reposición con motivo; `If-Match` en las escrituras; idempotencia en las escrituras (R5), en la apertura (R4), en el push y en el resumen (R9, R11); jobs como operaciones de sistema; el token de push pide `push_token:register` (permiso base de todo colaborador con usuario) y solo actúa sobre la propia sesión (R10); credenciales fuera del repo |
| VII. Offline primero en la app | Sí | La app no evalúa avisos: las operaciones de contingencia se evalúan al sincronizar (E17). Al tocar el push, la consulta de stock lee Room y pide una descarga si hay conexión (R16). El registro del token se reintenta con WorkManager |
| VIII. Simplicidad | Sí | Sin cola de push diferidos (se derivan de los avisos abiertos, R9); disponible en una vista, no en una columna; parámetros en configuración, sin pantalla (R12); FCM por HTTP v1 sin el SDK de Firebase en el servidor; las dependencias nuevas ya estaban previstas en el diseño |
| IX. Componentes reutilizables | Sí | Web: tabla de datos, barra de filtros, selector de sucursal, campo numérico, insignia de estado, panel lateral, diálogo con motivo y botón con permiso de `ui`. Si falta la "regla de nivel" del prototipo (disponible frente al mínimo), se agrega a `ui` con catálogo visual y pruebas (commit `feat(ui)`). App: lista con estados de `:core:designsystem` |

**Re-evaluación tras la fase 1:** sin violaciones. El diseño agrega lo siguiente, todo exigido por la spec, y `docs/02` se actualiza en esta rama para coincidir:
- `close_reason` en `inventory.low_stock_alert` (FR-005, FR-015);
- `inventory.warehouse` con `kind` en §2.4 (ya lo pide RF-INV-01; faltaba en la tabla y lo usa RN-41);
- `status` en `catalog.product` y el evento `ProductStatusChanged` (edge case de producto desactivado, R7);
- `notifications.push_token` y `notifications.notification_delivery` (FR-007 a FR-009, R9 a R11);
- la operación `getStockMinimum` y las de token de push en §14.6;
- las vistas publicadas `inventory.v_alert_available` y `catalog.v_variant_ref` en §14.1;
- el permiso base `push_token:register` en §3.2 (R10);
- las transferencias en tránsito dentro de la sucursal en el disponible para el aviso, §14.1 (R2).

## Project Structure

### Documentation (this feature)

```text
specs/003-cu-25-stock-minimo/
├── spec.md
├── plan.md              # este archivo
├── research.md          # fase 0
├── data-model.md        # fase 1
├── quickstart.md        # fase 1
├── contracts/           # fase 1 (propuesta para contract-designer)
│   ├── admin-api.stock-minimum.yaml
│   ├── mobile-api.push-token.yaml
│   └── events.md
├── checklists/requirements.md
└── tasks.md             # lo crea /speckit-tasks
```

### Source Code (repository root)

```text
contracts/
├── openapi/admin-api.yaml           # listStockMinimums, getStockMinimum, setStockMinimum, stopReplenishment,
│                                    # resumeReplenishment, listLowStockAlerts, listStaleStock
├── openapi/mobile-api.yaml          # registerPushToken, deletePushToken (si el Sprint 3 no los tiene)
└── events/                          # stock-below-minimum.json, stock-minimum-changed.json,
                                     # product-status-changed.json (si falta), push-stock-low.json

backend/src/main/java/com/techstore/inventory/
├── api/                             # LowStockAlertApi, OpenAlertRef, InventoryPermissions (stock_minimum:*, stock_alert:*),
│                                    # StockBelowMinimum, StockMinimumChanged
├── domain/stock/                    # StockMinimum, LowStockAlert, AlertCloseReason, AvailableForAlert (sin Spring)
├── application/                     # SetStockMinimum, StopReplenishment, ResumeReplenishment, EvaluateLowStock,
│                                    # ListStockMinimums, GetStockMinimum, ListLowStockAlerts, ListStaleStock,
│                                    # StockChangedListener, ProductStatusChangedListener
│   └── port/                        # in: casos de uso · out: StockMinimumRepository, LowStockAlertRepository,
│                                    # AvailableForAlertQuery, StaleStockQuery, ProductDirectory, Clock
└── infrastructure/
    ├── persistence/                 # entidades JPA, repositorios, consultas nativas sobre las vistas y la función
    └── web/                         # controlador generado desde el operationId
backend/src/main/java/com/techstore/notifications/
├── api/                             # NotificationsPermissions (push_token:register)
├── application/                     # SendStockAlertPush (listener de StockBelowMinimum), SendStockDigest,
│                                    # RegisterPushToken, DeletePushToken
│   └── port/                        # out: PushGateway, MailGateway, DeliveryLog, PushTokenRepository, RecipientDirectory
└── infrastructure/
    ├── push/                        # FcmPushGateway (HTTP v1)
    ├── mail/                        # SmtpMailGateway, plantillas stock-digest (texto y HTML)
    ├── persistence/                 # push_token, notification_delivery
    ├── scheduling/                  # StockDigestJob (08:00 America/Lima, ShedLock)
    └── web/                         # controlador de mobile-api
backend/src/main/java/com/techstore/identity/api/      # AuthorizationDirectory.findUsersWithPermission (si falta)
backend/src/main/java/com/techstore/catalog/           # ProductStatusChanged (si falta)
backend/src/main/java/com/techstore/channels/webbff/   # rutas del BFF hacia inventory
backend/src/main/resources/db/migration/               # V<n>__inventory_stock_minimum.sql, V<n+1>__inventory_low_stock_alert.sql,
                                                       # V<n+2>__inventory_stock_separated.sql (si falta), V<n+3>__inventory_movement_idx.sql,
                                                       # V<n+4>__notifications_push.sql, V<n+5>__platform_shedlock.sql (si falta),
                                                       # R__inventory_v_alert_available.sql, R__inventory_fn_stale_stock.sql,
                                                       # R__catalog_v_variant_ref.sql (si falta)
backend/src/test/java/com/techstore/inventory/         # unitarias, integración, módulo, contrato, permisos, concurrencia, rendimiento
backend/src/test/java/com/techstore/notifications/     # push, horario, agrupado, resumen, idempotencia

web/
├── projects/erp-admin/src/app/inventory/stock-minimum/   # stock-minimums-list (+ panel), low-stock-list, stale-stock-list,
│                                                         # rutas con permissionGuard y entradas de menú
├── libs/ui/                                              # stock-level-bar (si no existe)
└── libs/api-client/                                      # regenerado desde el contrato

mobile/
├── feature/inventory/               # consulta de stock del producto (si falta) y destino del enlace interno
└── core/sync/                       # PushMessagingService, registro del token, enrutado del push (junto al push de "cambios importantes", docs/02 §4)

tests/e2e/test_cu_25_stock_minimo.py # Playwright (Python)
infra/                               # Mailpit en docker-compose de desarrollo; variables de FCM y SMTP por entorno (sin secretos)
```

**Structure Decision**: monolito modular (backend) + workspace Angular + app Kotlin, como en `docs/02` §2, §8 y §9. El cambio vive en `inventory` y `notifications`; `identity` y `catalog` solo agregan, si faltan, la consulta de destinatarios, la vista de productos y el evento de estado del producto; `audit` agrega un consumidor.

## Dependencias y orden

1. **Antes (otras historias):** Sprint 3 (catálogo de permisos, perfiles, `AuthorizationContext`, registro de dispositivos, `permissionGuard`); Sprint 4 (productos con estado); Sprint 5 (almacenes con `kind`, stock, movimientos, kárdex). Transferencias, conteos y reservas de carrito del mismo Sprint 6 publican `StockChanged` al integrarse (coordinar con esas historias).
2. **En esta historia:** contrato → migraciones y vistas → dominio (`StockMinimum`, `LowStockAlert`) → `EvaluateLowStock` con su listener y la concurrencia → casos de uso de mínimo y reposición con permisos, auditoría y evento → listados → `notifications` (token, push con horario, agrupado y resumen) → web → app.
3. **Después:** CU-23 (separaciones) hace que `separated` deje de valer 0 y activa E12; ventas (Sprint 9) publican movimientos y activan sus pruebas; RF-PUR-03 (Sprint 7) agrega el borrador de OC al listado "Stock bajo"; RF-INV-11 (Sprint 14) agrega sugerencias y `source = SUGGESTION`.
4. **Prototipo:** `prototipos-v2/web/web-stock-minimo.html` aprobado el 2026-12-05; la web lo sigue sin la columna de sugerencia ni el botón de borrador de OC.
5. **Documentación:** en esta rama, `docs/02` §2.3 (`ProductStatusChanged`), §2.4 (`close_reason`, `inventory.warehouse`, `catalog.product.status`, tablas de `notifications`) y §14 (vistas publicadas, registro de envíos, operaciones nuevas); índice regenerado.

## Complexity Tracking

Sin violaciones que justificar.
