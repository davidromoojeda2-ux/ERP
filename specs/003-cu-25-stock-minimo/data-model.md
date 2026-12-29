# Data Model: Stock mínimo y avisos de stock bajo (CU-25, Sprint 6)

Esquemas `inventory` y `notifications` (PostgreSQL, Flyway), más una vista publicada por `catalog` y la tabla de ShedLock en `platform`. Coincide con `docs/02` §2.4 y §14, que se ajusta en esta rama con lo nuevo de esta historia (`close_reason`, `inventory.warehouse`, `notifications.push_token`, `notifications.notification_delivery`, `catalog.product.status`). Las referencias a otros módulos son ids opacos sin clave foránea entre esquemas (ADR-009).

> **Ajuste del 2026-12-07 (spec 004, R2):** el stock se cuenta por variante, así que los datos usan `variant_id` en lugar de `product_id`. Lo aprobado en `spec.md` no cambia: el «producto» que se ve en pantalla, como «Samsung Galaxy A55 5G 256 GB», es una variante.

## Requisitos previos (Sprint 3 a 5)

| Tabla | Campos que usa esta historia | Si falta |
|---|---|---|
| `inventory.warehouse` | id, branch_id, name, kind (`TIENDA/DEPOSITO/SERVICIO_TECNICO/MERMAS`), active | Es del Sprint 5 (RF-INV-01); sin `kind` no hay RN-41: se coordina con esa historia |
| `inventory.stock` | variant_id, warehouse_id, on_hand, reserved, separated | Se agrega `separated integer NOT NULL DEFAULT 0 CHECK (separated >= 0)` |
| `inventory.movement` | variant_id, unit_id?, warehouse_id, type, occurred_at | Se agregan los índices de R15 |
| `inventory.inventory_unit` | id, variant_id, serial, imei1, warehouse_id, status | — |
| `catalog.product` y `catalog.variant` | nombre, marca, categoría, tracking_mode y status del producto; id, sku y active de la variante | Se leen por la vista `catalog.pub_variant_ref`, que publica la spec 004 (R6) |
| `inventory.transfer` (RF-INV-06, Sprint 6) | origen, destino, estado (`SOLICITADA/EN_TRÁNSITO/RECIBIDA`) y cantidades por producto | Se coordina con la historia de transferencias; si mueve el stock en un solo paso dentro de la sucursal, `internal_transit_qty` vale 0 |
| `platform.shedlock` | name, lock_until, locked_at, locked_by | Se crea con el esquema estándar de ShedLock |

## StockMinimum (agregado raíz, `inventory.stock_minimum`)

| Campo | Tipo | Reglas |
|---|---|---|
| variant_id | uuid | PK compuesta; producto activo al fijar el mínimo |
| branch_id | uuid | PK compuesta; sucursal con `stock_minimum:edit` del usuario |
| min_qty | integer | `CHECK (min_qty >= 0)`; entero (CU-25-E4); 0 = sin avisos |
| replenish | boolean | `true` por defecto; `false` al dejar de reponer (RN-42) |
| updated_by | uuid | Usuario del último cambio |
| updated_at | timestamptz | |
| version | bigint | Bloqueo optimista; un producto sin fila se presenta con versión 0 |

Sin fila = "sin mínimo". No se borra: bajar a 0 conserva la fila y su historial en `audit`. Índice `(branch_id) WHERE min_qty > 0 AND replenish` para los listados y la reevaluación al reactivar un producto.

### Reglas (métodos del agregado)
- `setMinimum(n)`: `n >= 0`; si `n == minQty` no cambia nada (idempotente, R5).
- `stopReplenishment(reason)`: motivo obligatorio, 3 a 300 caracteres (CU-25-E29); si ya está en `false`, no cambia nada.
- `resumeReplenishment()`: si ya está en `true`, no cambia nada.
- `shouldAlert(available, productActive)` = `productActive && replenish && minQty > 0 && available <= minQty` (RN-41).

## LowStockAlert (agregado raíz, `inventory.low_stock_alert`)

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid (v7) | PK; `alertId` del evento y de la idempotencia del push |
| variant_id | uuid | |
| branch_id | uuid | |
| available_at_open | integer | Disponible para el aviso al abrirse |
| min_at_open | integer | Mínimo vigente al abrirse |
| opened_at | timestamptz | Decide si el push sale ya o a las 08:00 (R9) |
| closed_at | timestamptz nullable | `NULL` mientras está abierto |
| close_reason | varchar(20) nullable | `ABOVE_MINIMUM`, `MINIMUM_ZERO`, `REPLENISHMENT_STOPPED`, `PRODUCT_INACTIVE`; obligatorio si `closed_at` no es nulo |

Índices: único parcial `(variant_id, branch_id) WHERE closed_at IS NULL` (un aviso abierto por producto y sucursal, RN-41); `(branch_id, opened_at) WHERE closed_at IS NULL` para el listado "Stock bajo" y el resumen. `CHECK ((closed_at IS NULL) = (close_reason IS NULL))`. Se conserva todo el historial (FR-015). Sin `version`: solo lo cambian `EvaluateLowStock` y los casos de uso que cierran avisos, siempre bajo el bloqueo de la fila del mínimo (research R4) y con `UPDATE … WHERE closed_at IS NULL`.

### Transiciones

| Desde | Disparador | Hacia | Guarda | Efecto |
|---|---|---|---|---|
| — (sin aviso abierto) | `EvaluateLowStock` | abierto | `shouldAlert` y sin aviso abierto | `INSERT … ON CONFLICT DO NOTHING`; publica `StockBelowMinimum` solo si insertó |
| abierto | `EvaluateLowStock` | abierto | `shouldAlert` | Nada (sin otro push, CU-25-E9) |
| abierto | `EvaluateLowStock` | cerrado `ABOVE_MINIMUM` | `available > minQty` | `closed_at = now()`; sin evento |
| abierto | `SetStockMinimum` a 0 | cerrado `MINIMUM_ZERO` | — | CU-25-E6 |
| abierto | `StopReplenishment` | cerrado `REPLENISHMENT_STOPPED` | — | CU-25-E26 |
| abierto | `ProductStatusChanged(active = false)` | cerrado `PRODUCT_INACTIVE` | — | Todas las sucursales del producto |
| cerrado | — | — | — | Estado terminal; una caída nueva abre otro aviso (CU-25-E10) |

Sin conexión: la app no evalúa avisos; las operaciones de contingencia mueven el stock al sincronizarse y la evaluación corre en el servidor (CU-25-E17).

## Disponible para el aviso (vista publicada `inventory.pub_alert_available`)

| Columna | Cálculo |
|---|---|
| variant_id, branch_id | Agrupado por producto y sucursal del almacén |
| store_qty | Σ `on_hand` de almacenes `TIENDA` |
| deposit_qty | Σ `on_hand` de almacenes `DEPOSITO` |
| separated_qty | Σ `separated` de almacenes `TIENDA` y `DEPOSITO` |
| internal_transit_qty | Σ cantidades de transferencias `EN_TRÁNSITO` con origen y destino en almacenes `TIENDA` o `DEPOSITO` de la sucursal (research R2, CU-25-E13) |
| available | `store_qty + deposit_qty + internal_transit_qty − separated_qty` (RN-41, FR-003) |
| excluded_service_qty | Σ `on_hand` de almacenes `SERVICIO_TECNICO` (solo para el panel) |
| excluded_shrinkage_qty | Σ `on_hand` de almacenes `MERMAS` (solo para el panel) |
| reserved_qty | Σ `reserved` de almacenes `TIENDA` y `DEPOSITO` (solo para el panel; no cuenta, CU-25-E11) |

No se guarda. Solo almacenes activos. Un producto sin filas de stock en la sucursal tiene disponible 0. Se apoya en el índice de `inventory.stock (warehouse_id, variant_id)`.

## Vista publicada `catalog.pub_variant_ref`

variant_id, sku, name, brand_id, brand_name, category_id, category_name, tracking_mode, active (columnas completas en la spec 004). La usan los listados de `inventory` para filtrar, buscar (trigramas sobre `name` y `sku`, ADR-009) y ordenar.

## Función `inventory.fn_stale_stock(branch_id, min_days, warehouse_id?, q?)`

Devuelve filas `variant_id, unit_id?, serial?, imei?, warehouse_id, qty, last_movement_at, last_movement_type, idle_days`:
- unidades serializadas en almacenes de la sucursal (estado distinto de `VENDIDO` y `BAJA`) cuyo último movimiento es anterior a hoy − `min_days` (America/Lima); una fila por unidad;
- productos sin serie: `on_hand` por almacén cuando el último movimiento de ese producto en ese almacén es anterior al plazo; una fila por producto y almacén.

`q` busca por nombre, SKU, serie o IMEI. Índices nuevos: `movement (unit_id, occurred_at DESC) WHERE unit_id IS NOT NULL` y `movement (variant_id, warehouse_id, occurred_at DESC)`.

## PushToken (`notifications.push_token`)

| Campo | Tipo | Reglas |
|---|---|---|
| device_id | uuid | PK; dispositivo registrado (Sprint 3) |
| user_id | uuid | Usuario de la sesión que lo registró; cambia si otro usuario inicia sesión en el equipo |
| token | varchar(4096) | Token FCM |
| platform | varchar(10) | `ANDROID` |
| registered_at, refreshed_at | timestamptz | |
| revoked_at | timestamptz nullable | Al cerrar sesión o si FCM responde `UNREGISTERED` |

Índice `(user_id) WHERE revoked_at IS NULL` para enviar a todos los dispositivos de un destinatario.

## NotificationDelivery (`notifications.notification_delivery`)

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid (v7) | PK |
| kind | varchar(30) | `STOCK_ALERT_PUSH`, `STOCK_DIGEST_PUSH`, `STOCK_DIGEST_EMAIL` |
| dedup_key | varchar(200) | Único. `STOCK_ALERT_PUSH:{alertId}:{userId}`, `STOCK_DIGEST_PUSH:{branchId}:{fecha}:{userId}`, `STOCK_DIGEST_EMAIL:{branchId}:{fecha}:{userId}` |
| user_id | uuid | Destinatario |
| branch_id | uuid | |
| ref_id | uuid nullable | `alertId` en el push individual |
| status | varchar(10) | `PENDING`, `SENT`, `SKIPPED`, `FAILED` |
| skip_reason | varchar(30) nullable | `ALERT_CLOSED`, `NO_EMAIL`, `NO_DEVICE` |
| attempts | smallint | Máximo 5 (R9) |
| last_error | varchar(500) nullable | Sin datos personales ni tokens |
| created_at, sent_at | timestamptz | `sent_at − opened_at` mide SC-001 |

Índice `(status, created_at) WHERE status = 'PENDING'`.

Transiciones: `PENDING` → `SENT` | `SKIPPED` | `FAILED` (terminales). Un `PENDING` se reintenta mientras `attempts < 5`.

## Eventos

Ver [contracts/events.md](contracts/events.md): `StockBelowMinimum` y `StockMinimumChanged` (públicos), `ProductStatusChanged` (de `catalog`) y `StockChanged` (interno de `inventory`, no es contrato).
