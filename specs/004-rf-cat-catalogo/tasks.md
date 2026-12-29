---
description: "Tareas del catálogo, precios y garantías (RF-CAT, Sprints 4 y 5)"
---

# Tasks: Catálogo, precios y garantías (RF-CAT, Sprints 4 y 5)

**Input**: `specs/004-rf-cat-catalogo/` ([plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md))

**Prerequisites**: Sprint 1 (PostgreSQL y SeaweedFS en el compose de desarrollo); Sprint 2 (esqueleto, `Money`, `ProblemDetail`, `ui`); Sprint 3 (permisos, perfiles, `AuthorizationContext`, `permissionGuard`, auditoría); Sprint 5 solo para US10. Prototipo `prototipos-v2/web/web-catalogo.html`, aprobado el 2026-12-07.

**Tests**: obligatorias por la constitución (principio IV, TDD). Cada prueba lleva en su nombre el ID del escenario (`RF-CAT-E<n>`; en métodos de Java, `RFCAT_E<n>_…`), se escribe primero y debe fallar antes de implementar. La venta real de E21 y la copia de garantía de E30 quedan escritas con `@Disabled("Sprint 9")` y `@Disabled("Sprint 11")`.

**Organization**: un PR para el contrato (T001 a T003), otro para la base del servidor, otro para la base de la web y uno por historia de usuario. Puesto al día el 2026-12-29 (research R22). Un commit atómico por tarea o grupo lógico, con Conventional Commits y el id `RF-CAT` (por ejemplo `feat(catalog): crear producto con variantes (RF-CAT)`). Agentes: `contract-designer` (contratos), `ux-designer` (prototipo), `backend-implementer` (backend), `angular-implementer` (web), `devops-agent` (infra), `qa-engineer` (navegador y rendimiento).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (otros archivos, sin dependencias pendientes)
- **[Story]**: historia de usuario de `spec.md` (US1…US11)

## Path Conventions

- Backend: `backend/src/main/java/com/techstore/<módulo>/…` (abreviado `catalog/…`, `pricing/…`, `inventory/…`, `audit/…`); pruebas en `backend/src/test/java/com/techstore/<módulo>/…` (abreviado `test/catalog/…`, `test/pricing/…`, `test/inventory/…`, `test/audit/…`, `test/architecture/…`); migraciones en `backend/src/main/resources/db/migration/<módulo>/` (abreviado `migration/<módulo>/`), con nombre `V<yyyyMMddHHmm>__…`
- Web: `web/projects/erp-admin/src/app/catalog/…` (abreviado `web/…/catalog/`); librería en `web/libs/ui/`
- Navegador: `tests/e2e/`
- Contrato: `contracts/` (solo lo edita `contract-designer`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: contrato primero, prototipo al día, dependencias y datos de prueba.

- [X] T001 Incorporar las 36 operaciones y los esquemas de `specs/004-rf-cat-catalogo/contracts/admin-api.catalog.yaml` a `contracts/openapi/admin-api.yaml`, con `x-permission` en cada una; `getProductStock` y `listVariantCosts` se marcan para el Sprint 5 (agente `contract-designer`)
- [X] T002 [P] Crear los esquemas JSON de `ProductStatusChanged`, `CatalogChanged` y `PricingChanged` según `specs/004-rf-cat-catalogo/contracts/events.md` en `contracts/events/product-status-changed.json`, `contracts/events/catalog-changed.json` y `contracts/events/pricing-changed.json` (agente `contract-designer`)
- [X] T003 [P] Vectores compartidos: `tools/contracts/generar_price_math.py` (con `decimal` de Python, semilla fija y 1 000 casos; incluye los montos de E22, E44, E46, E50 y E51) genera `contracts/examples/price-math.json`; `contracts/examples/ean13.json` con los casos de research R4 (agente `contract-designer`)
- [ ] T004 Regenerar los stubs del servidor en `backend/` y el cliente Angular en `web/libs/api-client/` desde el contrato (skill `endpoint`)
- [X] T005 [P] Agregar a `prototipos-v2/web/web-catalogo.html` los cuatro detalles de research R21 (agregar un valor en el paso de variantes, los tres atributos, el aviso de precios al importar sin permiso, eliminados con «Recuperar») y sus comprobaciones en `tests/prototipos/verificar_prototipos.py`; dibujados y **aprobados por una persona el 2026-12-07**, condición de T055, T097 y T108 (agente `ux-designer`)
- [ ] T006 [P] Librerías en `backend/pom.xml`, cada una con la historia que la usa: el cliente S3 y un contenedor de SeaweedFS para las pruebas (ADR-022) con T052; `poi-ooxml` y `commons-csv` con T103
- [ ] T007 [P] Bucket privado de fotos y variables `TECHSTORE_S3_*` documentadas sin valores en `infra/README.md` y en el compose de desarrollo de `infra/`; excluir `/api/catalog/product-photos` y `/api/catalog/product-imports` de la inspección del cuerpo del WAF (ADR-018) (agente `devops-agent`)
- [ ] T008 [P] Propiedades con sus valores por defecto, las de fotos con T052 y las de importación con T105 (fotos: 5 MB y 24 h sin enlazar; importación: 5 MB, 5 000 filas y 7 días) en `catalog/infrastructure/config/CatalogProperties.java` y `backend/src/main/resources/application.yml`
- [X] T009 [P] Datos de `quickstart.md` (personas, 20 productos, precios, garantías y tipo de cambio) en `backend/src/test/resources/seed/rf-cat.sql`; los seis archivos de importación en `backend/src/test/resources/import/` llegan con T099

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: esquemas, permisos, cálculo de montos, garantía que vale, historial y componentes que usan todas las historias.

**⚠️ CRITICAL**: ninguna historia empieza antes de terminar esta fase.

- [X] T010 Migración `migration/catalog/V<fecha>__catalog_organization.sql`: extensión `pg_trgm`, función `catalog.fn_search_key` y tablas con `data-model.md` `Category.parent_id`, `Category.name`, `Category.name_key`, `Category.default_tracking_mode`, `Category.icon_key`, `Category.version`, `CategoryAttribute.position`, `Attribute.name`, `Attribute.name_key`, `AttributeValue.name`, `AttributeValue.name_key`, `AttributeValue.position`, `Brand.name`, `Brand.name_key`, `Brand.active` y `Brand.version`
- [X] T011 Migración `migration/catalog/V<fecha>__catalog_product.sql` con `data-model.md` `Product.name`, `Product.name_key`, `Product.brand_id`, `Product.category_id`, `Product.tracking_mode`, `Product.tax_affectation`, `Product.status`, `Product.used_at`, `Product.deleted_at`, `Product.creation_key`, `Product.creation_hash`, `Product.version`; `Variant.product_id`, `Variant.combination_key`, `Variant.label`, `Variant.sku`, `Variant.barcode`, `Variant.active`, `Variant.position`, `Variant.search_text`; `VariantValue` (PK compuesta); `ProductPhoto.product_id`, `ProductPhoto.position`, `ProductPhoto.object_key`, `ProductPhoto.content_type` y `ProductPhoto.size_bytes`, con los índices y el `CHECK` de esas secciones
- [X] T012 [P] Migración `migration/catalog/V<fecha>__catalog_warranty_history.sql` con `data-model.md` `WarrantyPolicy.scope`, `WarrantyPolicy.target_id`, `WarrantyPolicy.store_months`, `WarrantyPolicy.manufacturer_months`, `WarrantyPolicy.expiring_threshold_days`, `WarrantyPolicy.extend_on_repair`, `WarrantyPolicy.version`, `ChangeLog.entity_type`, `ChangeLog.kind`, `ChangeLog.changes` y `ChangeLog.reason`
- [X] T013 [P] Migración `migration/catalog/V<fecha>__catalog_import.sql` con `data-model.md` `ProductImport.file_name`, `ProductImport.status`, `ProductImport.total_rows`, `ProductImport.new_rows`, `ProductImport.update_rows`, `ProductImport.rejected_rows`, `ProductImport.imported_rows`, `ProductImport.prices_loaded`, `ProductImportRow.row_number`, `ProductImportRow.kind`, `ProductImportRow.data`, `ProductImportRow.error_code` y `ProductImportRow.error_text`
- [X] T014 [P] Migración `migration/pricing/V<fecha>__pricing.sql` con `data-model.md` `PriceList.code`, `PriceList.currency`, `PriceList.tax_included`, `PriceList.version`, `PriceList.revision`, `Price.variant_id`, `Price.list_code`, `Price.amount`, `Price.revision`, `ExchangeRate.day`, `ExchangeRate.rate`, `ExchangeRate.version`, `PriceChangeSet.id`, `PriceChangeSet.kind`, `PriceChangeSet.request_hash`, `PriceChangeSet.detail`, `PriceChangeSet.changed_count`, `PriceChangeSet.reason`, `PriceChange.before` y `PriceChange.after`, y las tres listas con sus valores iniciales (FR-010)
- [X] T015 [P] Prueba de integración `CatalogSchemaIT`: `fn_search_key` con mayúsculas, tildes, ñ y espacios; códigos, códigos de barras y nombres únicos sin distinguir mayúsculas; código ocupado por un producto eliminado; precio 0 y tipo de cambio 37.42 rechazados, en `test/catalog/infrastructure/persistence/CatalogSchemaIT.java`
- [X] T016 Datos iniciales (11 categorías del prototipo con su dibujo y control propuesto, 7 atributos con sus valores) en `migration/catalog/V<fecha>__catalog_initial_data.sql` (research R5)
- [X] T017 Función `catalog.fn_refresh_search` y vistas publicadas con las columnas de `data-model.md` (Vistas publicadas) en `migration/catalog/R__catalog_fn_refresh_search.sql`, `migration/catalog/R__catalog_pub_variant_ref.sql` y `migration/pricing/R__pricing_views.sql`, con su prueba `PublishedViewsIT` en `test/catalog/infrastructure/persistence/PublishedViewsIT.java`
- [X] T018 [P] Permisos y módulo Catálogo del paquete Básico (research R20) en `catalog/api/CatalogPermissions.java`, `pricing/api/PricingPermissions.java` y `catalog/infrastructure/config/CatalogModule.java`, con su prueba `CatalogPermissionsTest` contra `docs/02` §3.2: ADMIN todos y COMPRADOR ver, crear, editar y exportar (FR-026, FR-027). Se suma a `PermissionDeclaredTest`; el `@Bean` que lo publica va en T039
- [X] T019 [P] Pruebas unitarias `BarcodeTest` (recorre `contracts/examples/ean13.json`, base de `RF-CAT-E17`) y `SkuTest` en `test/catalog/domain/product/`
- [X] T020 Objetos de valor según `data-model.md` `Variant.sku`, `Variant.barcode`, `Product.tracking_mode` y `Product.tax_affectation` en `catalog/domain/product/Sku.java`, `Barcode.java`, `TrackingMode.java` y `TaxAffectation.java`
- [X] T021 [P] Prueba unitaria `PriceMathTest`: los 1 000 casos de `contracts/examples/price-math.json` (SC-003) y los montos de `RF-CAT-E22`, en `test/pricing/domain/PriceMathTest.java`
- [X] T022 Dominio de `pricing` (`PriceList`, `Price`, `ExchangeRate` según `data-model.md` `ExchangeRate.rate`, y `PriceMath` de research R9) en `pricing/domain/`
- [ ] T023 [P] `price-math.ts` y `ean13.ts`, probados con los mismos vectores (SC-003, `RF-CAT-E17`, `RF-CAT-E22`), en `web/…/catalog/shared/`
- [X] T024 [P] Prueba unitaria `WarrantyResolverTest`: producto, marca, categoría, categoría donde está y ninguna (`RF-CAT-E27`, `RF-CAT-E28`, `RF-CAT-E29`) en `test/catalog/domain/warranty/WarrantyResolverTest.java`
- [X] T025 `WarrantyPolicy` (rangos de `data-model.md` `WarrantyPolicy.store_months`, `WarrantyPolicy.manufacturer_months` y `WarrantyPolicy.expiring_threshold_days`) y `WarrantyResolver` en `catalog/domain/warranty/`
- [X] T026 Puerto de salida `ChangeLogStore` en `catalog/application/port/out/` y su almacén con `JdbcClient` en `catalog/infrastructure/persistence/JdbcChangeLogStore.java`. Los demás puertos y almacenes llegan con el primer caso de uso que los usa (research R22)
- [X] T027 [P] Eventos `ProductStatusChanged`, `CatalogChanged` y `PricingChanged` según `contracts/events/` en `catalog/api/events/` y `pricing/api/events/`; `ChangeRecorder` (escribe `ChangeLog` y publica `CatalogChanged` en la misma transacción) en `catalog/application/ChangeRecorder.java`, con su prueba `ChangeRecorderIT`. Quién hace el cambio sale de `identity/api/CurrentActor.java`
- [X] T028 [P] Código o código de barras repetido traducido a 422 con el campo exacto, como `variants[1].sku` (research R4); los nombres repetidos de categorías, marcas y atributos son 409 `*_NAME_EXISTS` y llegan con su historia, en `catalog/infrastructure/persistence/UniqueFields.java`, con su prueba. El 409 con persona y hora (FR-029), el 428 y el 422 por campo ya los traduce `channels/security`; la comprobación de «sin cambios» antes de `If-Match` (research R6) va en cada caso de uso, como en `identity`
- [X] T029 [P] Reglas de arquitectura: cada puerto de entrada declara permiso (RNF-22), `pricing` no depende de `catalog`, `catalog` no depende de `inventory` ni de `sales`, y solo se leen vistas publicadas de otro esquema (ADR-009). Las revisan `PermissionDeclaredTest`, donde se suma `CatalogModule`, `ModuleOrderTest` y `CrossSchemaArchTest` para todos los módulos, sin una prueba aparte. `ModuleOrderTest` y `LayerRulesTest` (`docs/02` §11.1) quedan en verde.
- [ ] T030 [P] Componentes que falten en `ui` (pasos, interruptor, campo de monto, placa de categoría, etiqueta de precio, panel de historial) con tokens v2, catálogo visual y pruebas, en `web/libs/ui/` (commits `feat(ui)`)
- [ ] T031 Rutas de Catálogo con `permissionGuard`, menú y servicio de datos comunes (categorías, atributos, marcas, listas y tipo de cambio) en `web/…/catalog/catalog.routes.ts` y `web/…/catalog/shared/catalog-data.service.ts`

**Checkpoint**: base lista; las historias pueden empezar.

---

## Phase 3: User Story 1 - Encontrar un producto y ver sus datos (Priority: P1) 🎯 MVP

**Goal**: cualquier persona con `product:view` busca, filtra y ve la etiqueta de precio y los datos de un producto.

**Independent Test**: con los 20 productos de la semilla, buscar, filtrar, pasar de página y entrar como Ana, Jorge y Elena.

### Tests for User Story 1 ⚠️

- [ ] T032 [P] [US1] Prueba de integración `ListProductsIT`: «iphone azul» sin distinguir mayúsculas ni tildes (`RF-CAT-E1`); código de barras, también con 12 dígitos (`RF-CAT-E2`); Computadoras incluye Laptops y Monitores (`RF-CAT-E3`); inactivos solo si se piden y eliminados solo con `product:delete` (`RF-CAT-E4`); sin resultados (`RF-CAT-E5`); página y total, en `test/catalog/application/ListProductsIT.java`
- [ ] T033 [P] [US1] Prueba de integración `GetProductIT`: variantes, precios, garantía que vale o «Sin garantía de tienda», `allowedActions` según el permiso y ningún costo, en `test/catalog/application/GetProductIT.java`
- [ ] T034 [P] [US1] Prueba de contrato de `listProducts`, `getProduct`, `listCategories`, `listAttributes`, `listBrands` y `getPricingSettings` (401, 403, 404, ETag) en `test/catalog/infrastructure/web/CatalogReadContractTest.java`
- [ ] T035 [P] [US1] Pruebas de la pantalla: variante que coincide en la etiqueta (`RF-CAT-E1`, `RF-CAT-E2`), filtros (`RF-CAT-E3`), «Ver inactivos» (`RF-CAT-E4`), «Ningún producto coincide» con «Ver todos» (`RF-CAT-E5`), sin botones para Ana (`RF-CAT-E6`) y «Falta el código de barras», en `web/…/catalog/product-list/product-list.component.spec.ts`

### Implementation for User Story 1

- [ ] T036 [US1] `ListProducts` sobre `data-model.md` `Variant.search_text` (research R15) en `catalog/application/ListProducts.java` y `catalog/infrastructure/persistence/ProductSearchQueries.java`
- [ ] T037 [P] [US1] `GetProduct`, `ListCategories`, `ListAttributes` y `ListBrands` en `catalog/application/`, y `GetPricingSettings` en `pricing/application/GetPricingSettings.java`
- [ ] T038 [P] [US1] `findProducts` y `findCategories` de `CatalogApi`, que usa MKT-01, con su prueba `CatalogApiIT`, en `catalog/api/CatalogApi.java`, `catalog/application/CatalogApiService.java` y `test/catalog/api/CatalogApiIT.java`
- [ ] T039 [US1] Publicar el módulo Catálogo (`@Bean` de `CatalogModule`), sumar sus etiquetas a `apis` en `backend/pom.xml` y ajustar las pruebas que cuentan los módulos; controladores de las seis lecturas en `catalog/infrastructure/web/ProductController.java`, `catalog/infrastructure/web/OrganizationController.java` y `pricing/infrastructure/web/PricingController.java`
- [ ] T040 [US1] Pantalla Catálogo › Productos con buscador, filtros, páginas, etiqueta de precio y ficha de solo lectura, en `web/…/catalog/product-list/`

**Checkpoint**: US1 se puede probar sola con los datos de la semilla.

---

## Phase 4: User Story 2 - Crear un producto paso a paso (Priority: P1)

**Goal**: Elena y Jorge crean un producto completo; Jorge, sin precios.

**Independent Test**: crear un celular con dos variantes como Elena y otro como Jorge, y probar los errores de cada paso.

### Tests for User Story 2 ⚠️

- [ ] T041 [P] [US2] Prueba unitaria `ProductCreationTest`: combinaciones (`RF-CAT-E8`), «Única», una variante activa como mínimo, hasta 100, un valor por atributo, sin repetidas, código repetido en el mismo guardado y nombre vacío (`RF-CAT-E9`), en `test/catalog/domain/product/ProductCreationTest.java`
- [ ] T042 [P] [US2] Prueba de integración `CreateProductIT`: categoría hoja y marca activa; precio Público obligatorio con `price:edit` (`RF-CAT-E10`); sin él queda sin precio y enviar `prices` responde 403 sin guardar nada (`RF-CAT-E11`); reintento con la misma clave (`RF-CAT-E12`) y 409 con otro contenido; garantía propia solo con su permiso, en `test/catalog/application/CreateProductIT.java`
- [ ] T043 [P] [US2] Prueba de concurrencia `UniqueCodesConcurrencyIT`: dos personas crean el mismo código a la vez y gana una; la otra recibe 422 en el campo exacto, en `test/catalog/application/UniqueCodesConcurrencyIT.java`
- [ ] T044 [P] [US2] Prueba de integración `AddAttributeValueIT`: «1 TB» nuevo y repetido (`RF-CAT-E13`), y 403 sin `product:edit`, en `test/catalog/application/AddAttributeValueIT.java`
- [ ] T045 [P] [US2] Prueba de integración `ProductPhotosIT` con SeaweedFS: tipo por contenido, 5 MB, hasta 8, solo enlaza quien la subió, y borrado de las que nadie enlazó, en `test/catalog/application/ProductPhotosIT.java`
- [ ] T046 [P] [US2] Prueba de contrato de `createProduct`, `findTakenCodes`, `addAttributeValue`, `uploadProductPhoto` y `getProductPhoto` en `test/catalog/infrastructure/web/CreateProductContractTest.java`
- [ ] T047 [P] [US2] Pruebas de los pasos: control propuesto (`RF-CAT-E7`), códigos propuestos (`RF-CAT-E8`), «Escribe el nombre.» (`RF-CAT-E9`), Web copia el Público y «Falta el precio.» (`RF-CAT-E10`), cuatro pasos para Jorge (`RF-CAT-E11`), la misma clave al reintentar (`RF-CAT-E12`) y valor nuevo (`RF-CAT-E13`), en `web/…/catalog/product-wizard/product-wizard.component.spec.ts` y `web/…/catalog/shared/sku.spec.ts`

### Implementation for User Story 2

- [ ] T048 [US2] Agregado `Product` con `Variant` y `ProductPhoto` según `data-model.md` `Product.name`, `Variant.combination_key`, `Variant.label` y `ProductPhoto.position`, sin Spring ni JPA, en `catalog/domain/product/Product.java`, `Variant.java` y `ProductPhoto.java`
- [ ] T049 [US2] `PricingApi.applyPrices` con montos escritos a mano: exige `price:edit`, bloquea las listas en orden, sube `data-model.md` `PriceList.revision`, guarda `PriceChangeSet` y `PriceChange` y publica `PricingChanged` (research R7), en `pricing/api/PricingApi.java` y `pricing/application/ApplyPrices.java`
- [ ] T050 [US2] `CreateProduct`: una transacción con datos, variantes, fotos, precios y garantía; idempotencia con `data-model.md` `Product.creation_key` y `Product.creation_hash` (research R6); bloqueo de la categoría y la marca (research R5) y errores con la ruta de su fila, como `variants[1].sku`, en `catalog/application/CreateProduct.java`
- [ ] T051 [P] [US2] `FindTakenCodes` y `AddAttributeValue` en `catalog/application/FindTakenCodes.java` y `catalog/application/AddAttributeValue.java`
- [ ] T052 [P] [US2] `UploadProductPhoto`, `GetProductPhoto`, `S3PhotoStorage` y `UnlinkedPhotosJob` (diario, ShedLock), según `data-model.md` `ProductPhoto.content_type`, `ProductPhoto.size_bytes` y `ProductPhoto.uploaded_by`, en `catalog/application/` y `catalog/infrastructure/photos/`
- [ ] T053 [US2] Controladores de las cinco operaciones en `catalog/infrastructure/web/ProductController.java`, `OrganizationController.java` y `ProductPhotoController.java`
- [ ] T054 [P] [US2] Código propuesto y reducción de fotos a 1 600 px en `web/…/catalog/shared/sku.ts` y `web/…/catalog/shared/photo-resize.ts`
- [ ] T055 [US2] Creación en cinco pasos (cuatro sin `price:edit`) con errores junto al campo, en `web/…/catalog/product-wizard/`; necesita T005 aprobada

**Checkpoint**: Elena y Jorge crean productos reales.

---

## Phase 5: User Story 3 - Editar un producto por partes (Priority: P1)

**Goal**: cambiar datos, variantes, garantía propia o fotos con un solo guardado, sin perder códigos ni pisar a otra persona.

**Independent Test**: editar el iPhone 15, agregar y quitar un color, repetir un código y guardar desde dos sesiones.

### Tests for User Story 3 ⚠️

- [ ] T056 [P] [US3] Prueba unitaria `ProductEditTest`: agregar un color conserva lo anterior (`RF-CAT-E14`); quitarlo lo deja inactivo y volver a encenderlo recupera sus códigos (`RF-CAT-E15`); control bloqueado si ya se usó (`RF-CAT-E19`); agregar el primer valor de un atributo (`RF-CAT-E59`) o quitar el único (`RF-CAT-E60`) conserva id, códigos y estado; cambiar un valor por otro se rechaza (research R3), en `test/catalog/domain/product/ProductEditTest.java`
- [ ] T057 [P] [US3] Prueba de integración `UpdateProductIT`: código ocupado (`RF-CAT-E16`), código de barras mal escrito (`RF-CAT-E17`), conflicto con persona y hora (`RF-CAT-E18`), reintento del mismo guardado con 200 y sin eventos, 428 sin `If-Match`, 403 por parte sin permiso aunque lo haya perdido mientras editaba, cambio de impuesto o categoría sin tocar variantes, y variante con un valor más o uno menos, con el mismo id y precios, sin eventos (`RF-CAT-E59`, `RF-CAT-E60`), y códigos intercambiados entre dos variantes en un solo guardado, en `test/catalog/application/UpdateProductIT.java`
- [ ] T058 [P] [US3] Prueba de integración `MarkUsedIT`: escribe una sola vez, en la transacción de quien llama, y no se cruza con cambiar el control ni con eliminar (`RF-CAT-E19`), en `test/catalog/api/MarkUsedIT.java`
- [ ] T059 [P] [US3] Prueba de contrato de `updateProduct` en `test/catalog/infrastructure/web/UpdateProductContractTest.java`
- [ ] T060 [P] [US3] Pruebas de la ficha: partes, nada se aplica hasta guardar, «Ya es de iPhone 15 128 GB negro.» (`RF-CAT-E16`), «Revisa los números.» (`RF-CAT-E17`), aviso de conflicto y cargar esa versión (`RF-CAT-E18`), control bloqueado con su motivo (`RF-CAT-E19`), «Tus variantes pasan a ser 8 GB y conservan su stock.» (`RF-CAT-E59`) y quitar el único valor (`RF-CAT-E60`), en `web/…/catalog/product-editor/product-editor.component.spec.ts`

### Implementation for User Story 3

- [ ] T061 [US3] Edición en el agregado (variantes, fotos, control) según `data-model.md` `Variant.active`, `Variant.combination_key`, `Product.tracking_mode` y `Product.used_at` en `catalog/domain/product/Product.java`
- [ ] T062 [US3] `UpdateProduct` con `data-model.md` `Product.version`; códigos provisionales y bloqueo de la marca (research R4 y R5); historial por parte, `fn_refresh_search` y `ProductStatusChanged` con las variantes que cambiaron de estado, en `catalog/application/UpdateProduct.java`
- [ ] T063 [P] [US3] `CatalogApi.markUsed` (research R13) en `catalog/api/CatalogApi.java` y `catalog/application/MarkUsed.java`
- [ ] T064 [US3] Controlador de `updateProduct` en `catalog/infrastructure/web/ProductController.java` y su ruta del BFF
- [ ] T065 [US3] Ficha por partes (datos, variantes, precios de solo lectura, garantía y fotos) en `web/…/catalog/product-editor/`

**Checkpoint**: el catálogo se mantiene sin ayuda técnica.

---

## Phase 6: User Story 4 - Poner y cambiar precios (Priority: P1)

**Goal**: Elena trabaja las tres listas en una tabla, registra el tipo de cambio y ve lo que paga el cliente.

**Independent Test**: poner el precio que falta, cambiar otros, registrar el tipo de cambio y comparar con un cálculo a mano.

### Tests for User Story 4 ⚠️

- [ ] T066 [P] [US4] Prueba de integración `ListVariantPricesIT`: sin precio Público primero, solo variantes activas, filtros, páginas y `basis` (`RF-CAT-E20`), en `test/catalog/application/ListVariantPricesIT.java`
- [ ] T067 [P] [US4] Prueba de integración `SavePricesIT`: guarda el precio que faltaba (`RF-CAT-E20`); 0 o letras responden 422 y no se guarda ninguno (`RF-CAT-E24`, FR-016); un precio cambiado por otra persona rechaza todos con su nombre; `PRICE_LIST_CHANGED`; reintento con la misma clave, en `test/catalog/application/SavePricesIT.java`
- [ ] T068 [P] [US4] Prueba `QuoteForSaleTest`: variante inactiva, producto inactivo o eliminado, sin precio Público (`RF-CAT-E21`), sin tipo de cambio (`RF-CAT-E23`), exonerado y total en soles (`RF-CAT-E22`); más la venta real de `RF-CAT-E21` con `@Disabled("Sprint 9")` (SC-005), en `test/catalog/api/QuoteForSaleTest.java`
- [ ] T069 [P] [US4] Prueba de integración `PricingSettingsIT`: registrar y corregir el de hoy, otra fecha rechazada, medianoche de America/Lima (`RF-CAT-E23`); reintento sin conflicto; cambiar moneda o IGV no toca los montos (`RF-CAT-E25`), en `test/pricing/application/PricingSettingsIT.java`
- [ ] T070 [P] [US4] Prueba de concurrencia `SavePricesConcurrencyIT`: dos guardados que se cruzan nunca pierden un cambio, en `test/pricing/application/SavePricesConcurrencyIT.java`
- [ ] T071 [P] [US4] Prueba de contrato de `listVariantPrices`, `savePrices`, `updatePriceList` y `setExchangeRate`, con 403 para Jorge en las cuatro (`RF-CAT-E26`), en `test/catalog/infrastructure/web/PricesContractTest.java`
- [ ] T072 [P] [US4] Pruebas de la tabla y de la parte Precios: «Falta el precio» primero (`RF-CAT-E20`), S/ 3 355.83 (`RF-CAT-E22`), aviso del tipo de cambio (`RF-CAT-E23`), «Escribe un precio» (`RF-CAT-E24`), aviso de que no se convierte (`RF-CAT-E25`), Jorge sin editar ni menú (`RF-CAT-E26`), en `web/…/catalog/prices/prices.component.spec.ts`

### Implementation for User Story 4

- [ ] T073 [US4] `ListVariantPrices` y `SavePrices` (montos a mano, `expectedCount` y `basis`, `Idempotency-Key` = `data-model.md` `PriceChangeSet.id`, contenido con `PriceChangeSet.request_hash`) en `catalog/application/ListVariantPrices.java` y `catalog/application/SavePrices.java`
- [ ] T074 [US4] Conflictos por `data-model.md` `Price.revision` y `PriceList.version` (research R7) en `pricing/application/ApplyPrices.java`
- [ ] T075 [P] [US4] `QuotePrice` y `CatalogApi.quoteForSale` (research R10) en `pricing/application/QuotePrice.java` y `catalog/application/QuoteForSale.java`
- [ ] T076 [P] [US4] `UpdatePriceList` y `SetExchangeRate` según `data-model.md` `PriceList.currency`, `PriceList.tax_included` y `ExchangeRate.day`, con historial y `PricingChanged`, en `pricing/application/UpdatePriceList.java` y `pricing/application/SetExchangeRate.java`
- [ ] T077 [US4] Controladores en `catalog/infrastructure/web/PricesController.java` y `pricing/infrastructure/web/PricingController.java`
- [ ] T078 [US4] Pantalla Catálogo › Precios (tabla, listas y tipo de cambio, con motivo opcional) en `web/…/catalog/prices/`
- [ ] T079 [US4] Parte Precios editable con `price:edit` en `web/…/catalog/product-editor/`

**Checkpoint**: todo producto con precio se puede vender.

---

## Phase 7: User Story 5 - Definir garantías por producto, marca o categoría (Priority: P1)

**Goal**: Elena define las garantías y cada producto muestra la que vale.

**Independent Test**: definir las tres garantías, ver cuál vale en cada producto y cambiar una.

### Tests for User Story 5 ⚠️

- [ ] T080 [P] [US5] Prueba de integración `WarrantyPoliciesIT`: `warrantyFor` con la semilla (`RF-CAT-E27`, `RF-CAT-E28`, `RF-CAT-E29`); 30 meses rechazados (`RF-CAT-E31`); una por destino; conflicto; usar la heredada borra la propia y queda en el historial; días copiados de la heredada (research R12), en `test/catalog/application/WarrantyPoliciesIT.java`
- [ ] T081 [P] [US5] Prueba `WarrantySnapshotTest`: cambiar la política no cambia una copia ya tomada (`RF-CAT-E30`); la venta real con `@Disabled("Sprint 11")`, en `test/catalog/domain/warranty/WarrantySnapshotTest.java`
- [ ] T082 [P] [US5] Prueba de contrato de `listWarrantyPolicies`, `createWarrantyPolicy` y `updateWarrantyPolicy`, con 403 sin `warranty_policy:edit`, en `test/catalog/infrastructure/web/WarrantyPoliciesContractTest.java`
- [ ] T083 [P] [US5] Pruebas de la pantalla: crear por producto, marca o categoría, aviso de que vale para ventas nuevas (`RF-CAT-E30`) y 0 a 24 (`RF-CAT-E31`), en `web/…/catalog/warranties/warranties.component.spec.ts`

### Implementation for User Story 5

- [ ] T084 [US5] `ListWarrantyPolicies`, `CreateWarrantyPolicy`, `UpdateWarrantyPolicy` y `CatalogApi.warrantyFor`, con `data-model.md` `WarrantyPolicy.target_id` y `WarrantyPolicy.version`, en `catalog/application/`
- [ ] T085 [US5] Controlador en `catalog/infrastructure/web/WarrantyPolicyController.java`
- [ ] T086 [US5] Pantalla Catálogo › Garantías, con motivo opcional, en `web/…/catalog/warranties/`

**Checkpoint**: historias P1 completas; la tienda puede cargar su catálogo.

---

## Phase 8: User Story 6 - Organizar categorías, marcas y lo que se pide de cada una (Priority: P2)

**Goal**: Elena o Jorge agregan categorías, atributos y marcas sin ayuda técnica.

**Independent Test**: crear Relojes con Color, crear un reloj, renombrar la categoría y desactivar una marca.

### Tests for User Story 6 ⚠️

- [ ] T087 [P] [US6] Prueba de integración `OrganizationIT`: Relojes en Accesorios con Color (`RF-CAT-E32`); «samsung» repetida (`RF-CAT-E33`); marca inactiva fuera de productos nuevos y dentro de los que ya la tienen (`RF-CAT-E34`); categoría con productos (`RF-CAT-E35`), también con las dos operaciones a la vez; tercer nivel rechazado; renombrar actualiza la búsqueda, en `test/catalog/application/OrganizationIT.java`
- [ ] T088 [P] [US6] Prueba de contrato de `createCategory`, `updateCategory`, `createAttribute`, `createBrand` y `updateBrand` en `test/catalog/infrastructure/web/OrganizationContractTest.java`
- [ ] T089 [P] [US6] Pruebas de la pantalla con los mensajes de `RF-CAT-E33` y `RF-CAT-E35`, en `web/…/catalog/organization/organization.component.spec.ts`

### Implementation for User Story 6

- [ ] T090 [US6] Agregados `Category`, `Attribute` y `Brand` según `data-model.md` `Category.parent_id`, `Category.default_tracking_mode`, `Category.icon_key`, `CategoryAttribute.position` y `Brand.active` en `catalog/domain/organization/`
- [ ] T091 [US6] `CreateCategory`, `UpdateCategory`, `CreateAttribute`, `CreateBrand` y `UpdateBrand`, con los bloqueos de research R5, en `catalog/application/`, y sus operaciones en `catalog/infrastructure/web/OrganizationController.java`
- [ ] T092 [US6] Pantalla Catálogo › Categorías y marcas en `web/…/catalog/organization/`

**Checkpoint**: la tienda organiza el catálogo sola.

---

## Phase 9: User Story 7 - Desactivar y eliminar productos (Priority: P2)

**Goal**: dejar de vender un producto sin perder su historia; eliminar solo lo creado por error.

**Independent Test**: desactivar y reactivar un producto, y probar eliminar uno usado y otro sin uso.

### Tests for User Story 7 ⚠️

- [ ] T093 [P] [US7] Prueba de integración `ProductLifecycleIT`: desactivar publica `ProductStatusChanged` con sus variantes activas (`RF-CAT-E36`); reactivar conserva precios y códigos (`RF-CAT-E37`); eliminar y recuperar (`RF-CAT-E38`); activo o usado no se elimina (`RF-CAT-E39`); sus códigos siguen ocupados, en `test/catalog/application/ProductLifecycleIT.java`
- [ ] T094 [P] [US7] Prueba de contrato de `deactivateProduct`, `activateProduct`, `deleteProduct` y `restoreProduct` en `test/catalog/infrastructure/web/ProductLifecycleContractTest.java`
- [ ] T095 [P] [US7] Pruebas de la pantalla: confirmación al apagar (`RF-CAT-E36`), sin confirmación al encender (`RF-CAT-E37`), «Recuperar» (`RF-CAT-E38`) y sin botón de eliminar (`RF-CAT-E39`), en `web/…/catalog/product-list/product-lifecycle.spec.ts`

### Implementation for User Story 7

- [ ] T096 [US7] Transiciones de `data-model.md` (Product, Transiciones), con `Product.status`, `Product.deleted_at` y `Product.deleted_by`, en `catalog/domain/product/Product.java`; `DeactivateProduct`, `ActivateProduct`, `DeleteProduct` y `RestoreProduct` en `catalog/application/`, y sus operaciones en `catalog/infrastructure/web/ProductController.java`
- [ ] T097 [US7] Interruptor con confirmación y motivo opcional, eliminar y «Recuperar» en `web/…/catalog/product-list/` y `web/…/catalog/product-editor/`; «Recuperar» necesita T005 aprobada; las unidades se agregan en T127

**Checkpoint**: lo descontinuado deja de venderse y nada se pierde.

---

## Phase 10: User Story 8 - Importar productos desde Excel (Priority: P2)

**Goal**: cargar cientos de productos, revisando antes de guardar.

**Independent Test**: subir 248 filas con 6 errores, importarlas dos veces y como una persona sin permiso de precios.

### Tests for User Story 8 ⚠️

- [ ] T098 [P] [US8] Prueba unitaria `ImportRowCheckerTest`: un caso por cada código de error de `data-model.md` `ProductImportRow.error_code`, filas que forman un producto, celdas vacías y Web vacío, en `test/catalog/domain/importing/ImportRowCheckerTest.java`
- [ ] T099 [P] [US8] Prueba `SpreadsheetReaderTest`: Excel y CSV con coma, punto y coma, UTF-8 y Windows-1252; fórmulas, ZIP que se expande demasiado, vacío, otras columnas y 5 001 filas; y celdas peligrosas escritas como texto, en `test/catalog/infrastructure/spreadsheet/SpreadsheetReaderTest.java`
- [ ] T100 [P] [US8] Prueba de integración `ProductImportIT`: 242 listos y 6 por corregir sin guardar nada (`RF-CAT-E40`); importa 242 y descarga 6 (`RF-CAT-E41`); segunda vez con y sin actualizar, que además exige `product:edit` (`RF-CAT-E42`), sin cambiar un valor por otro (research R3); sin `price:edit` no toca precios (`RF-CAT-E43`); confirmar dos veces; otra persona recibe 404; limpieza a los 7 días, en `test/catalog/application/ProductImportIT.java`
- [ ] T101 [P] [US8] Prueba de contrato de `getProductImportTemplate`, `createProductImport`, `confirmProductImport` y `downloadRejectedRows` en `test/catalog/infrastructure/web/ProductImportContractTest.java`
- [ ] T102 [P] [US8] Pruebas de la pantalla con los textos de `RF-CAT-E40` a `RF-CAT-E43`, en `web/…/catalog/product-import/product-import.component.spec.ts`

### Implementation for User Story 8

- [ ] T103 [P] [US8] `XlsxReader`, `CsvReader` y `XlsxWriter` (research R16) en `catalog/infrastructure/spreadsheet/`
- [ ] T104 [US8] `ProductImport` e `ImportRowChecker` según `data-model.md` `ProductImport.status`, `ProductImport.total_rows`, `ProductImport.prices_loaded` y `ProductImportRow.kind` en `catalog/domain/importing/`
- [ ] T105 [US8] `CreateProductImport`, `ConfirmProductImport` (una transacción, vuelve a revisar; solo para `data-model.md` `ProductImport.created_by`), `GetProductImportTemplate` y `DownloadRejectedRows` en `catalog/application/`; `ChangeRecorder` recibe el `importId`
- [ ] T106 [P] [US8] `ImportCleanupJob` (diario, ShedLock) en `catalog/infrastructure/spreadsheet/ImportCleanupJob.java`
- [ ] T107 [US8] Controlador en `catalog/infrastructure/web/ProductImportController.java`
- [ ] T108 [US8] Pantalla Importar productos en `web/…/catalog/product-import/`; el aviso de precios necesita T005 aprobada

**Checkpoint**: la carga inicial del catálogo toma minutos.

---

## Phase 11: User Story 9 - Cambiar precios por porcentaje (Priority: P2)

**Goal**: subir o bajar precios por lista, categoría o marca, revisando antes de guardar.

**Independent Test**: bajar 15 % los celulares con y sin enteros, comparar con un cálculo a mano, descartar y repetir guardando.

### Tests for User Story 9 ⚠️

- [ ] T109 [P] [US9] Prueba unitaria `PriceAdjustmentTest`: 3 599.00 menos 5 % a enteros son 3 419.00 (`RF-CAT-E44`); menos 15 % son 3 059.15 (`RF-CAT-E46`); 0, 51 y dos decimales rechazados y 7.5 aceptado (`RF-CAT-E47`); resultado 0 marcado, en `test/pricing/domain/PriceAdjustmentTest.java`
- [ ] T110 [P] [US9] Prueba de integración `PriceAdjustmentsIT`: 7 precios y ejemplo (`RF-CAT-E44`); la vista previa no guarda (`RF-CAT-E45`); sin precio o inactivo no cambia (`RF-CAT-E48`); cambio de otra persona rechaza todo con sus nombres (`RF-CAT-E49`); varios porcentajes en orden con un monto a mano encima; el reintento no lo aplica dos veces, en `test/catalog/application/PriceAdjustmentsIT.java`
- [ ] T111 [P] [US9] Prueba de contrato de `previewPriceChanges` y de `savePrices` con `adjustments` en `test/catalog/infrastructure/web/PriceAdjustmentsContractTest.java`
- [ ] T112 [P] [US9] Pruebas del panel: cantidad y ejemplo (`RF-CAT-E44`), salir sin guardar (`RF-CAT-E45`), «Escribe un porcentaje de 1 a 50.» (`RF-CAT-E47`) y lista de lo que cambió (`RF-CAT-E49`), en `web/…/catalog/prices/price-adjustment.component.spec.ts`

### Implementation for User Story 9

- [ ] T113 [US9] `PriceAdjustment` en `pricing/domain/PriceAdjustment.java`, `PreviewPrices` en `pricing/application/PreviewPrices.java` y porcentajes en `pricing/application/ApplyPrices.java` (research R8)
- [ ] T114 [US9] `PreviewPriceChanges` en `catalog/application/PreviewPriceChanges.java`, porcentajes en `catalog/application/SavePrices.java` y la operación en `catalog/infrastructure/web/PricesController.java`
- [ ] T115 [US9] Panel «Cambiar por porcentaje», con los montos nuevos sobre la tabla hasta guardar o descartar, en `web/…/catalog/prices/`

**Checkpoint**: una campaña se prepara en un minuto.

---

## Phase 12: User Story 11 - Dar facultades al Comprador y ver quién cambió qué (Priority: P2)

**Goal**: el Administrador decide qué puede hacer el Comprador, y cada producto muestra sus cambios.

**Independent Test**: dar y quitar cada facultad, entrar como Jorge y revisar el historial con y sin motivo.

### Tests for User Story 11 ⚠️

- [ ] T116 [P] [US11] Prueba de integración `CatalogDelegationIT`: encender y apagar `price:edit` en Comprador vale en un minuto (`RF-CAT-E56`), y lo mismo con `product_cost:view`, `warranty_policy:edit` y `product:delete`, en `test/catalog/application/CatalogDelegationIT.java`
- [ ] T117 [P] [US11] Prueba de integración `GetProductHistoryIT`: fecha, persona, antes, después y motivo (`RF-CAT-E57`); sin motivo (`RF-CAT-E58`); `HistoryCompletenessIT`: un cambio por cada operación de precio y de garantía aparece (SC-007), en `test/catalog/application/`
- [ ] T118 [P] [US11] Prueba de integración `CatalogAuditListenerIT`: una entrada por evento, sin duplicados por `eventId`, en `test/audit/infrastructure/event/CatalogAuditListenerIT.java`
- [ ] T119 [P] [US11] Prueba de contrato de `getProductHistory` en `test/catalog/infrastructure/web/ProductHistoryContractTest.java` y pruebas del panel (`RF-CAT-E57`, `RF-CAT-E58`) en `web/…/catalog/product-editor/product-history.component.spec.ts`

### Implementation for User Story 11

- [ ] T120 [US11] `GetProductHistory` (research R18) en `catalog/application/GetProductHistory.java` y `catalog/infrastructure/persistence/ProductHistoryQueries.java`, y su operación en `catalog/infrastructure/web/ProductController.java`
- [ ] T121 [P] [US11] Consumidores de `CatalogChanged` y `PricingChanged` en `audit/infrastructure/event/CatalogAuditListener.java`
- [ ] T122 [US11] Historial en la ficha, con «Sin motivo» cuando falta, en `web/…/catalog/product-editor/product-history.component.ts`

**Checkpoint**: Sprint 4 completo.

---

## Phase 13: User Story 10 - Ver costo, ganancia y stock (Priority: P2, Sprint 5)

**Goal**: la ficha muestra unidades por sucursal y, con su permiso, costo y ganancia.

**Independent Test**: con entradas a distinto costo en dos sucursales, comparar con un cálculo a mano como Elena, Jorge y Ana.

### Tests for User Story 10 ⚠️

- [ ] T123 [P] [US10] Prueba de integración `ProductStockIT`: solo las sucursales de Jorge con su total (`RF-CAT-E55`); `companyUnits` solo con `product:edit` (`RF-CAT-E36`), en `test/inventory/application/ProductStockIT.java`
- [ ] T124 [P] [US10] Prueba de integración `VariantCostsIT`: promedio de lo que hay en stock con y sin serie (`RF-CAT-E50`), último costo si no queda, sin costo (`RF-CAT-E52`) y 403 sin `product_cost:view` (`RF-CAT-E54`), en `test/inventory/application/VariantCostsIT.java`; prueba de contrato de las dos operaciones en `test/inventory/infrastructure/web/CatalogStockContractTest.java`
- [ ] T125 [P] [US10] Pruebas de la web: «Ganas S/ 375.00 (12 %)» (`RF-CAT-E50`), «Pierdes S/ 82.63» sin bloquear (`RF-CAT-E51`), «Sin costo aún» (`RF-CAT-E52`), precios bajo el costo (`RF-CAT-E53`), sin interruptor para Jorge (`RF-CAT-E54`), parte Stock (`RF-CAT-E55`) y «Quedan 9 unidades y ya no se podrán vender.» (`RF-CAT-E36`), en `web/…/catalog/product-editor/stock-cost.spec.ts`

### Implementation for User Story 10

- [ ] T126 [US10] `GetProductStock` y `ListVariantCosts` (research R19) en `inventory/application/`, con su controlador `inventory/infrastructure/web/CatalogStockController.java`; los ingresos de inventario del Sprint 5 llaman a `CatalogApi.markUsed` (`RF-CAT-E19`, `RF-CAT-E39`)
- [ ] T127 [US10] Parte Stock, «Ver costo y ganancia» en la ficha y en Precios, precios bajo el costo en el porcentaje y unidades al desactivar, en `web/…/catalog/product-editor/`, `web/…/catalog/prices/` y `web/…/catalog/product-list/`

**Checkpoint**: las 11 historias funcionan.

---

## Phase 14: Polish & Cross-Cutting Concerns

- [ ] T128 [P] Prueba de navegador con Playwright (Python) del recorrido del quickstart, con capturas, en `tests/e2e/test_rf_cat_catalogo.py` (agente `qa-engineer`)
- [ ] T129 [P] Pruebas de rendimiento (`@Tag("perf")`): `ProductSearchPerformanceIT` con 5 000 productos y 50 personas, p95 < 300 ms y `EXPLAIN` con el índice GIN (SC-002); `ProductImportPerformanceIT` con 1 000 y 5 000 filas (SC-004), en `test/catalog/application/`
- [ ] T130 [P] Prueba `CatalogAccessTest`: cada operación sin su permiso responde 403 sin cambios (`RF-CAT-E6`) y ninguna respuesta sin `product_cost:view` trae costos (`RF-CAT-E54`, SC-006), en `test/catalog/infrastructure/web/CatalogAccessTest.java`
- [ ] T131 [P] Comparar las pantallas con `prototipos-v2/web/web-catalogo.html` y correr `python tests/prototipos/verificar_prototipos.py`; diferencias justificadas en el PR
- [ ] T132 [P] Verificar que `docs/02-diseno-sistema.md` §2.1, §2.3, §2.4 y §14 coinciden con el código, regenerar los SVG si cambió una dependencia y pasar `python tools/docs/generar_indice.py --check`
- [ ] T133 Ejecutar en `backend/` `mvn verify` (módulos y cobertura que falla si `catalog.domain` o `pricing.domain` bajan de 80 %, constitución IV), la suite `perf`, `pnpm lint` y `pnpm test` en `web/` y la prueba de navegador; comandos y salida en el PR
- [ ] T134 Prueba con dos personas: crear un producto con dos variantes en menos de 3 minutos (SC-001) y cambiar una categoría por porcentaje en menos de 1 minuto (SC-008), con el método de `specs/004-rf-cat-catalogo/quickstart.md`; resultados en el PR
- [ ] T135 Revisión con `reviewer` (módulos, dinero, idempotencia, historial) y `security-reviewer` (costos, archivos subidos, permisos) antes de cada PR; aviso en `#techstore-avisos` con `tools/notify/slack-notify.ps1`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Fase 1)**: T001–T003 antes de T004; T005–T009 en paralelo con T001.
- **Foundational (Fase 2)**: depende de la Fase 1 y bloquea todas las historias. T010 antes de T011; T010–T014 antes de T016, T017 y T026; cada prueba antes de su dominio (T019, T021 y T024).
- **US1 (Fase 3)**: depende de la Fase 2.
- **US2 (Fase 4)**: depende de la Fase 2; su pantalla, de T005 aprobada. T118 y T121 se hacen antes de T050, aunque sean de US11: un evento que nadie escucha no se guarda, y esos cambios nunca llegarían a la auditoría (FR-028).
- **US3 (Fase 5)**: depende de US2 (agregado `Product` y `ApplyPrices`).
- **US4 (Fase 6)**: depende de US2; T079, de US3.
- **US5 (Fase 7)**: depende de la Fase 2; puede ir en paralelo con US4.
- **US6 (Fase 8)**: depende de la Fase 2; `RF-CAT-E32` se termina de probar con US2.
- **US7 (Fase 9)**: depende de US3.
- **US8 (Fase 10)**: depende de US3 (crear y actualizar).
- **US9 (Fase 11)**: depende de US4.
- **US11 (Fase 12)**: depende de US4 y US5.
- **US10 (Fase 13)**: Sprint 5, con inventario; depende de US4, US7 y US9.
- **Polish (Fase 14)**: T128–T135 al cerrar el Sprint 4; se repiten con US10 al cerrar el Sprint 5.

### Within Each User Story

- Pruebas primero, fallando; luego dominio → casos de uso → controlador → web.
- `Product.java`, `ApplyPrices.java`, `SavePrices.java`, `ProductController.java`, `product-editor`, `product-list` y `prices` los tocan varias historias: una tarea a la vez sobre esos archivos.

### Parallel Opportunities

- Fase 1: T002, T003 y T005–T009 con T001.
- Fase 2: T012–T014 en paralelo después de T011; T015, T018, T019, T021, T023, T024, T027–T030 en paralelo.
- En cada historia, sus pruebas [P] en paralelo.
- US5 con US4; US6 con US3; US8 con US9, porque tocan archivos distintos.
- Fase 14: T128–T132 en paralelo.

## Parallel Example: User Story 4

```text
Agente backend-implementer (catalog): T066, T067, T068, T071 → T073 → T077
Agente backend-implementer (pricing): T069, T070 → T074, T075, T076
Agente angular-implementer: T072 → T078 → T079
```

## Implementation Strategy

### MVP First (US1 + US2)

1. Fases 1 y 2.
2. US1: buscar y ver productos.
3. US2: crear productos con variantes, precios y fotos.
4. **Validar** con Elena y Jorge antes de seguir.

### Incremental Delivery

1. MVP → demo con productos reales.
2. US3, US4 y US5 → el catálogo se mantiene, tiene precios y garantías.
3. US8 → carga inicial desde Excel (puede adelantarse si la tienda ya tiene su lista).
4. US6, US7, US9 y US11 → cierre del Sprint 4.
5. US10 → Sprint 5, con el inventario.

## Notes

- Los 60 escenarios tienen prueba: E1–E6 en T032–T035 y T130; E7–E13 en T041–T047; E14–E19, E59 y E60 en T056–T060; E20–E26 en T066–T072; E27–E31 en T024 y T080–T083; E32–E35 en T087–T089; E36–E39 en T093–T095 (las unidades de E36 en T123 y T125); E40–E43 en T098–T102; E44–E49 en T109–T112; E50–E55 en T123–T125; E56–E58 en T116–T119.
- Criterios de éxito: SC-001 y SC-008 en T134; SC-002 y SC-004 en T129; SC-003 en T021 y T023; SC-005 en T068; SC-006 en T029 y T130; SC-007 en T117.
- `contracts/` solo lo edita `contract-designer` (T001–T003).
- `product:export` se declara (T018), pero no tiene pantalla ni operación en esta historia (spec, Out of Scope).
