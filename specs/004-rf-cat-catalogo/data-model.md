# Data Model: Catálogo, precios y garantías (RF-CAT, Sprints 4 y 5)

Esquemas `catalog` y `pricing` (PostgreSQL, Flyway). Coincide con `docs/02` §2.4, que se ajusta en esta rama. Los ids son UUIDv7, las horas `timestamptz` y los montos `numeric(12,2)`. No hay claves foráneas entre esquemas (ADR-009): `pricing` guarda `variant_id` sin conocer `catalog`. Junto a cada `updated_by`, `deleted_by` y `actor_id` va su `…_name`: el nombre de la persona en ese momento, como en la auditoría (research R22). Lo que otro módulo puede leer se llama `pub_…`. La columna `row_version` para la app llega con la sincronización (Sprint 8).

## Función `catalog.fn_search_key(text)`

Inmutable. Recorta y junta espacios, pasa a minúsculas y cambia `áéíóúüñç` y las demás vocales con tilde por la letra simple. La usan `name_key`, `search_text` y la búsqueda (research R5, R15).

## Category (agregado raíz, `catalog.category`)

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid | PK |
| parent_id | uuid nullable | Categoría donde está; esa no puede tener padre (dos niveles, FR-002) |
| name | varchar(60) | Obligatorio |
| name_key | text generado | `fn_search_key(name)`; único por nivel: `UNIQUE NULLS NOT DISTINCT (parent_id, name_key)` |
| default_tracking_mode | varchar(10) | Control propuesto (RF-CAT-E7); una nueva toma el de su padre, o `NONE` |
| icon_key | varchar(20) | Dibujo de la placa; una nueva toma el de su padre, o `GENERIC` |
| updated_by, updated_at | uuid, timestamptz | |
| version | bigint | `If-Match` |

**CategoryAttribute** (`catalog.category_attribute`): category_id, attribute_id (PK compuesta), position de 1 a 3, único por categoría. Hasta tres (FR-003).

Reglas: no se crea ni se mueve una categoría dentro de otra que tiene productos (`CATEGORY_HAS_PRODUCTS`, RF-CAT-E35); una categoría con otras dentro no se mueve (`CATEGORY_HAS_CHILDREN`); no se elimina.

## Attribute (agregado raíz, `catalog.attribute`)

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid | PK |
| name | varchar(40) | Obligatorio |
| name_key | text generado | Único |

**AttributeValue** (`catalog.attribute_value`): id, attribute_id, name varchar(40), name_key único por atributo, position. Agregar un valor que ya existe devuelve el existente. No se renombran ni se eliminan.

## Brand (agregado raíz, `catalog.brand`)

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid | PK |
| name | varchar(60) | Obligatorio |
| name_key | text generado | Único; «samsung» choca con «Samsung» (RF-CAT-E33) |
| active | boolean | Inactiva no se ofrece en productos nuevos (RF-CAT-E34) |
| updated_by, updated_at | uuid, timestamptz | |
| version | bigint | `If-Match` |

## Product (agregado raíz, `catalog.product`)

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid | PK |
| name | varchar(120) | Obligatorio (FR-005) |
| name_key | text generado | Orden del listado |
| brand_id, category_id | uuid | Marca activa al elegirla; categoría sin otras dentro |
| tracking_mode | varchar(10) | `NONE`, `SERIAL`, `IMEI` (uno) o `DUAL_IMEI` (dos); fijo si `used_at` tiene valor (FR-008) |
| tax_affectation | varchar(10) | `GRAVADO`, `EXONERADO` o `INAFECTO` |
| status | varchar(10) | `ACTIVO` o `INACTIVO` |
| used_at | timestamptz nullable | Primer movimiento o documento; lo pone `CatalogApi.markUsed` (research R13) |
| deleted_at, deleted_by | nullable | Borrado lógico (RN-27); `CHECK (deleted_at IS NULL OR (status = 'INACTIVO' AND used_at IS NULL))` |
| creation_key | uuid único | `Idempotency-Key` de la creación; las filas importadas usan una nueva |
| creation_hash | char(64) | Huella del contenido de esa creación |
| created_by, created_at, updated_by, updated_at | | Para el aviso de conflicto (RF-CAT-E18) |
| version | bigint | Sube con cualquier cambio de datos, variantes, fotos o garantía propia; los precios tienen su `revision` |

Índices: `(name_key) WHERE deleted_at IS NULL`, `(category_id)`, `(brand_id)`.

### Transiciones

| Desde | Disparador | Hacia | Guarda | Efecto |
|---|---|---|---|---|
| — | `CreateProduct`, importación | `ACTIVO` | Al menos una variante activa | `CatalogChanged` |
| `ACTIVO` | `DeactivateProduct` | `INACTIVO` | `product:edit`; la pantalla confirma antes | `ProductStatusChanged` con las variantes que dejaron de venderse |
| `INACTIVO` | `ActivateProduct` | `ACTIVO` | `product:edit` y sin eliminar | `ProductStatusChanged`; mismos precios y códigos (RF-CAT-E37) |
| `INACTIVO` | `DeleteProduct` | eliminado | `product:delete` y `used_at` vacío (RF-CAT-E38, E39) | `CatalogChanged`; sus códigos siguen ocupados |
| eliminado | `RestoreProduct` | `INACTIVO` | `product:delete` | `CatalogChanged` |

## Variant (entidad de Product, `catalog.variant`)

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid | PK; es el `variant_id` de los demás módulos |
| product_id | uuid | FK |
| combination_key | text | Ids de sus valores, ordenados; vacío en «Única». Único por producto. En una variante guardada se agrega o se quita un valor, nunca se cambia por otro (FR-006, research R3) |
| label | varchar(130) | «128 GB negro»; vacío en «Única» |
| sku | varchar(40) | `^[A-Za-z0-9._/-]{1,40}$`; índice único `upper(sku)` en todo el catálogo (FR-007) |
| barcode | char(13) nullable | EAN-13 con dígito de control; único si tiene valor |
| active | boolean | Apagar un valor la deja inactiva, con sus códigos (FR-006) |
| position | smallint | Orden en la ficha |
| search_text | text | Índice GIN `gin_trgm_ops` (research R15) |

**VariantValue** (`catalog.variant_value`): variant_id, attribute_id (PK compuesta), value_id.

Una variante se vende si está activa, su producto está `ACTIVO` y sin eliminar, y tiene precio Público (FR-012).

## ProductPhoto (`catalog.product_photo`)

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid | PK |
| product_id | uuid nullable | Vacío hasta guardar el producto; sin enlazar en 24 h se borra |
| position | smallint nullable | 1 a 8, única por producto; la 1 es la principal (FR-023) |
| object_key | varchar(200) | Archivo en el almacenamiento S3 (ADR-022) |
| content_type | varchar(20) | `image/jpeg`, `image/png` o `image/webp`, comprobado por contenido |
| size_bytes | integer | Hasta 5 MB |
| uploaded_by, uploaded_at | | Solo quien la subió la enlaza |

## WarrantyPolicy (agregado raíz, `catalog.warranty_policy`)

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid | PK |
| scope | varchar(10) | `PRODUCT`, `BRAND` o `CATEGORY` |
| target_id | uuid | Único con `scope` |
| store_months | smallint | 0 a 24 (RF-CAT-E31) |
| manufacturer_months | smallint | 0 a 60 |
| expiring_threshold_days | smallint | 1 a 90; 30 al inicio (RN-05) |
| extend_on_repair | boolean | |
| updated_by, updated_at | | |
| version | bigint | `If-Match` |

`WarrantyResolver`: `PRODUCT` → `BRAND` → `CATEGORY` → categoría padre; si no hay ninguna, «Sin garantía de tienda» (FR-018). `snapshot()` es la copia que guardará `warranty` (RF-WAR-02).

## ChangeLog (`catalog.change_log`, solo inserción)

id, entity_type (`PRODUCT/BRAND/CATEGORY/ATTRIBUTE`), entity_id, kind (`CREATED/DATA/VARIANTS/PHOTOS/STATUS/WARRANTY/DELETED/RESTORED`), changes (jsonb: lista de `subject?`, `field`, `before`, `after`), reason varchar(300) nullable, actor_id, at. Índice `(entity_type, entity_id, at DESC)`.

## ProductImport (agregado raíz, `catalog.product_import`)

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid | PK |
| file_name | varchar(200) | |
| status | varchar(10) | `REVISADA` → `IMPORTADA`; se borra a los 7 días |
| total_rows, new_rows, update_rows, rejected_rows | integer | Resultado de la revisión; hasta 5 000 filas |
| imported_rows | integer nullable | Resultado al confirmar |
| prices_loaded | boolean | `false` si la persona no tiene `price:edit` (FR-022) |
| created_by, created_at, confirmed_at | | Solo la confirma quien la subió |

**ProductImportRow** (`catalog.product_import_row`): import_id, row_number (PK compuesta), product_label, kind (`NUEVA/ACTUALIZA/RECHAZADA/IMPORTADA`), data (jsonb con las celdas leídas), error_code y error_text nullable.

Códigos de error: `NAME_MISSING`, `BRAND_NOT_FOUND`, `CATEGORY_NOT_FOUND`, `CATEGORY_NOT_LEAF`, `VALUE_NOT_FOUND`, `SKU_INVALID`, `SKU_EXISTS`, `SKU_DUPLICATED_IN_FILE`, `PRODUCT_EXISTS`, `BARCODE_INVALID`, `BARCODE_EXISTS`, `PRICE_MISSING`, `PRICE_INVALID`, `TRACKING_LOCKED`.

## PriceList (agregado raíz, `pricing.price_list`)

| Campo | Tipo | Reglas |
|---|---|---|
| code | varchar(10) | PK: `PUBLICO`, `MAYORISTA` o `WEB`; tres filas fijas (FR-010) |
| currency | char(3) | `PEN` o `USD` |
| tax_included | boolean | Inicio: Público y Web `PEN` con IGV; Mayorista `USD` sin IGV |
| version | bigint | Sube al cambiar moneda o IGV; los montos quedan iguales (RF-CAT-E25) |
| revision | bigint | Sube en cada guardado de precios de la lista (research R7) |
| updated_by, updated_at | | |

## Price (`pricing.price`)

| Campo | Tipo | Reglas |
|---|---|---|
| variant_id, list_code | uuid, varchar(10) | PK compuesta |
| amount | numeric(12,2) | `CHECK (amount > 0)`; nunca vuelve a quedar vacío (FR-011) |
| revision | bigint | Valor de `price_list.revision` en su último cambio |
| updated_by, updated_at | | |

Índice `(list_code, revision)` para detectar cambios de otra persona.

## ExchangeRate (`pricing.exchange_rate`)

day date (PK, America/Lima), rate numeric(5,3) `CHECK (rate BETWEEN 1.000 AND 9.999)`, updated_by, updated_at, version. Soles por un dólar; solo se registra o corrige el de hoy (research R11).

## PriceChangeSet (`pricing.price_change_set`, solo inserción)

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid | PK; es la `Idempotency-Key` de `savePrices` |
| kind | varchar(14) | `PRICES`, `LIST` o `EXCHANGE_RATE` |
| request_hash | char(64) nullable | La misma clave con otro contenido se rechaza |
| detail | jsonb nullable | Solo en `LIST` y `EXCHANGE_RATE`: `listCode` o `day`, y `changes` (lista de `field`, `before`, `after`). Un `CHECK` exige la lista o el día |
| changed_count | integer | |
| reason | varchar(300) nullable | Motivo opcional (FR-028) |
| actor_id, at | | |

**PriceChange** (`pricing.price_change`): change_set_id, variant_id, list_code (PK compuesta), before numeric nullable, after numeric, currency, tax_included. Índice `(variant_id, change_set_id)`.

## Vistas publicadas

| Vista | Columnas | La usan |
|---|---|---|
| `catalog.pub_variant_ref` | variant_id, product_id, sku, barcode, name (producto y variante), brand_id, brand_name, category_id, category_name, parent_category_id, tracking_mode, active (variante activa y producto activo sin eliminar), search_text | `inventory` (CU-25 y R19), después `purchasing` y `reports` |
| `pricing.pub_variant_price` | variant_id, list_code, amount, currency, tax_included, revision | `catalog` (listado, ficha y tabla de precios) |
| `pricing.pub_price_change` | change_set_id, kind, variant_id nullable, list_code nullable, before, after, currency, detail, reason, actor_id, actor_name, at | `catalog` (historial) |

Orden de la tabla de precios: primero las variantes activas sin precio Público, después por nombre (FR-012).

## Requisitos previos y siguientes

| Pieza | Sprint | Uso aquí |
|---|---|---|
| Permisos, perfiles y contexto de autorización de `identity` | 3 | Permiso de cada caso de uso y quién hizo cada cambio, con su nombre de ese momento (research R22) |
| SeaweedFS en `infra/compose` (ADR-022) | 1 | Fotos |
| `inventory.inventory_unit`, `inventory.stock` e `inventory.movement` con `variant_id` | 5 | US10: stock y costo |
| `sales` | 9 | Prueba de punta a punta de `quoteForSale` (RF-CAT-E21) |
| `warranty` | 11 | Copia de la política al vender (RF-CAT-E30) |

## Eventos y API pública

Ver [contracts/events.md](contracts/events.md): `ProductStatusChanged`, `CatalogChanged` y `PricingChanged`; `CatalogApi` y `PricingApi`.
