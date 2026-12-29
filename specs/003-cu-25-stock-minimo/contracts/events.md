# Eventos y API pública para CU-25 (propuesta)

`contract-designer` los incorpora a `contracts/events/` antes de implementarlos (constitución II). Se publican con el registro de publicaciones de Spring Modulith (outbox) en la misma transacción del cambio; los consumidores son idempotentes.

## Evento `StockBelowMinimum` (`inventory` → `notifications`)

Se publica solo cuando `EvaluateLowStock` inserta un aviso nuevo (R4). Nunca dos veces por el mismo aviso.

| Campo | Tipo | Nota |
|---|---|---|
| eventId | uuid (v7) | |
| occurredAt | timestamp (UTC) | |
| alertId | uuid | Idempotencia del push por destinatario |
| variantId | uuid | |
| productName | string | Para el texto del push, sin otra consulta |
| sku | string | |
| branchId | uuid | Destinatarios: `stock_alert:receive` en esta sucursal |
| branchName | string | |
| available | integer | Disponible para el aviso al abrirse |
| minimum | integer | Mínimo vigente al abrirse |
| openedAt | timestamp (UTC) | Decide push inmediato o agrupado a las 08:00 (R9) |

Sin datos de clientes ni de usuarios (FR-007).

## Evento `StockMinimumChanged` (`inventory` → `audit`; `reports` desde el Sprint 14)

Se publica en cada cambio real del mínimo o de la reposición; no en los reintentos que no cambian nada (R5).

| Campo | Tipo | Nota |
|---|---|---|
| eventId | uuid (v7) | |
| occurredAt | timestamp (UTC) | |
| variantId | uuid | |
| branchId | uuid | |
| change | enum `MIN_SET`, `REPLENISHMENT_STOPPED`, `REPLENISHMENT_RESUMED` | |
| before | object `{ minQty: integer?, replenish: boolean }` | `minQty` nulo si no había mínimo |
| after | object `{ minQty: integer, replenish: boolean }` | |
| reason | string? | Obligatorio en `REPLENISHMENT_STOPPED` |
| source | enum `MANUAL`, `SUGGESTION` | `SUGGESTION` llega con RF-INV-11 (Sprint 14) |
| actorUserId | uuid | |

`audit` guarda usuario, hora, sucursal, producto, antes, después y motivo (FR-014, SC-007).

## Evento `ProductStatusChanged` (`catalog` → `inventory`)

Lo publica el Sprint 4 (spec 004, `contracts/events.md`). Si faltara, esta historia lo agrega (R7).

| Campo | Tipo | Nota |
|---|---|---|
| eventId | uuid (v7) | |
| occurredAt | timestamp (UTC) | |
| productId | uuid | |
| active | boolean | `false`: `inventory` cierra los avisos abiertos de esas variantes; `true`: evalúa cada sucursal con mínimo |
| variantIds | uuid[] | Las variantes que cambiaron de estado |

## Mensaje de push (FCM, `notifications` → app)

Mensaje de datos (sin bloque `notification`, para que la app decida si lo muestra, R16). Va en `contracts/events/push-stock-low.json`.

| Campo | Tipo | Nota |
|---|---|---|
| type | `STOCK_LOW` o `STOCK_LOW_DIGEST` | |
| userId | uuid | La app lo muestra solo si coincide con la sesión activa |
| branchId | uuid | |
| alertId | uuid? | Solo en `STOCK_LOW` |
| variantId | uuid? | Solo en `STOCK_LOW`; tocarlo abre la consulta de stock del producto en la sucursal (CU-25-E18) |
| count | integer? | Solo en `STOCK_LOW_DIGEST`: productos bajo el mínimo |
| title | string | "Stock bajo en Miraflores" |
| body | string | `STOCK_LOW`: "Samsung Galaxy A55 5G 256 GB, quedan 5 (mínimo 5)"; `STOCK_LOW_DIGEST`: "1 producto bajo el mínimo" |

## Evento interno `StockChanged` (dentro de `inventory`, no es contrato)

`variantId`, `warehouseId`. Lo publican los casos de uso que cambian `on_hand` o `separated`; lo consume el listener que ejecuta `EvaluateLowStock` (R3). No sale del módulo.

## API pública de `inventory` (`inventory.api.LowStockAlertApi`)

| Método | Devuelve | Uso |
|---|---|---|
| `isOpen(UUID alertId)` | `boolean` | `notifications` no reintenta un push de un aviso ya cerrado (R9) |
| `findOpenAlerts(UUID branchId)` | `List<OpenAlertRef>` (alertId, variantId, productName, sku, available, minimum, openedAt) | Resumen por correo (R11) |
| `findOpenAlertsOpenedBetween(UUID branchId, Instant from, Instant to)` | `List<OpenAlertRef>` | Push agrupado de las 08:00 (R9) |
| `findBranchesWithOpenAlerts()` | `List<BranchRef>` (branchId, branchName) | Recorrido del job de las 08:00 |

## Dependencias de otros módulos (API pública)

| Módulo | Operación | Para |
|---|---|---|
| `identity` | `AuthorizationContext` (permiso y sucursales del usuario actual) | Verificar permisos y filtrar sucursales (R13) |
| `identity` | `AuthorizationDirectory.findUsersWithPermission(permission, branchId)` → `RecipientRef` (userId, displayName, email?) | Destinatarios del push y del correo (R8) |
| `identity` | `BranchApi.findActive(ids)` | Nombre de la sucursal en el push y en el correo |
| `catalog` | Vista publicada `catalog.pub_variant_ref` | Filtros, búsqueda y producto activo (R6, R7) |
