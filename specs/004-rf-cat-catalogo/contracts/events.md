# Eventos y API pública del catálogo

Incorporados a `contracts/events/` el 2026-12-29, que es lo que manda. Se publican con el registro de publicaciones de Spring Modulith (outbox) en la misma transacción del cambio; los consumidores son idempotentes por `eventId`. Ninguno lleva costos ni datos de clientes.

## Evento `ProductStatusChanged` (`catalog` → `inventory`)

Se publica cuando cambia si una o más variantes se pueden vender: al activar o desactivar el producto, o al apagar o encender un valor. Reemplaza la forma propuesta en la spec 003, que no tenía `variantIds`.

| Campo | Tipo | Nota |
|---|---|---|
| eventId | uuid (v7) | |
| occurredAt | timestamp (UTC) | |
| productId | uuid | |
| active | boolean | Estado nuevo de las variantes de la lista |
| variantIds | uuid[] | Solo las que cambiaron; `inventory` cierra o evalúa sus avisos de stock bajo en todas las sucursales (CU-25) |

## Evento `CatalogChanged` (`catalog` → `audit`)

| Campo | Tipo | Nota |
|---|---|---|
| eventId | uuid (v7) | |
| occurredAt | timestamp (UTC) | |
| entityType | enum `PRODUCT`, `BRAND`, `CATEGORY`, `ATTRIBUTE` | Los cambios de garantía van con la entidad a la que se aplican |
| entityId | uuid | |
| entityName | string | Nombre en ese momento |
| kind | enum `CREATED`, `DATA`, `VARIANTS`, `PHOTOS`, `STATUS`, `WARRANTY`, `DELETED`, `RESTORED` | Es el `area` de `catalog.change_log` |
| changes | array `{ subject?, field, before?, after? }` | Los mismos de `catalog.change_log`; `subject` es la variante, si el cambio es de una |
| reason | string? | Hasta 300 caracteres |
| importId | uuid? | Si vino de un archivo |
| actor | `{ userId, name, channel, client? }` | El mismo de los eventos de `identity` |

## Evento `PricingChanged` (`pricing` → `audit`)

| Campo | Tipo | Nota |
|---|---|---|
| eventId | uuid (v7) | |
| occurredAt | timestamp (UTC) | |
| changeSetId | uuid | Un cambio masivo se parte en varios eventos con el mismo id |
| kind | enum `PRICES`, `LIST`, `EXCHANGE_RATE` | |
| listCode | enum? | La lista que cambió; solo en `LIST` |
| day | date? | Solo en `EXCHANGE_RATE` |
| prices | array `{ variantId, listCode, before?, after, currency }` | Hasta 500 por evento; solo en `PRICES` |
| changes | array `{ field, before?, after? }` | En `LIST` y `EXCHANGE_RATE`; vacío en `PRICES` |
| reason | string? | |
| actor | `{ userId, name, channel, client? }` | El mismo de los eventos de `identity` |

## `CatalogApi` (API pública de `catalog`)

| Operación | Devuelve | La usa |
|---|---|---|
| `findProducts(Set<UUID> productIds)` | `ProductRef` (id, nombre, activo) | `marketing` (campañas, MKT-01 R9) |
| `findCategories(Set<UUID> categoryIds)` | `CategoryRef` (id, nombre) | `marketing` |
| `quoteForSale(variantId, listCode, LocalDate)` | `SaleQuote` o `VARIANT_INACTIVE`, `VARIANT_WITHOUT_PRICE`, `EXCHANGE_RATE_MISSING` (research R10) | `sales` (Sprint 9), bot de `marketing` |
| `warrantyFor(variantId)` | `WarrantyTerms` (meses, días, si se alarga, origen) | `warranty` (Sprint 11) |
| `markUsed(Set<UUID> variantIds)` | — | `inventory` (Sprint 5), `purchasing`, `sales`; en la transacción de quien llama (research R13) |

## `PricingApi` (API pública de `pricing`)

| Operación | Devuelve | La usa |
|---|---|---|
| `lists()` | Moneda, IGV, `version` y `revision` de cada lista | `catalog`: `basis` de la tabla de precios |
| `applyPrices(PriceChangeCommand)` | `PriceChangeResult` | `catalog`: ficha, tabla e importación; exige `price:edit` |
| `previewPrices(PriceChangeCommand)` | `PricePreview` | `catalog`: porcentaje |
| `quote(variantId, listCode, taxAffectation, LocalDate)` | `PriceQuote` | `catalog.quoteForSale` |

`PriceChangeCommand` recibe de `catalog` las variantes ya filtradas por categoría, marca y estado; `pricing` no conoce productos.

## Vectores compartidos (`contracts/examples/`)

| Archivo | Contenido |
|---|---|
| `price-math.json` | 1 000 casos: monto, moneda, si incluye IGV, impuesto, tipo de cambio, porcentaje, a enteros, costo → total en soles, sin IGV, monto ajustado y ganancia (SC-003) |
| `ean13.json` | Códigos válidos, de 12 dígitos, con el dígito de control mal y con letras |
