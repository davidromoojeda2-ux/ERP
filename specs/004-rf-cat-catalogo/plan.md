# Implementation Plan: Catálogo, precios y garantías (RF-CAT, Sprints 4 y 5)

**Branch**: `feat/rf-cat-catalogo` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/004-rf-cat-catalogo/spec.md` (aprobada el 2026-12-07 con el prototipo `web-catalogo.html`)

## Summary

La tienda lleva un solo catálogo: qué vende, a cuánto y con qué garantía.
- **Backend (`catalog`):** agregados `Category`, `Attribute`, `Brand`, `Product` (con sus variantes y fotos), `WarrantyPolicy` y `ProductImport`. Guarda la ficha completa en una transacción, busca con `pg_trgm`, escribe el historial y publica `ProductStatusChanged` y `CatalogChanged`.
- **Backend (`pricing`):** tres listas fijas, montos por variante y tipo de cambio del día. Cada lista tiene un contador (`revision`) que detecta cambios de otra persona; los guardados son todo o nada. `PriceMath` hace la única cuenta que se guarda.
- **Dirección:** `catalog` usa la API pública de `pricing`; `pricing` no conoce `catalog`. `inventory`, `sales`, `warranty` y `marketing` usan `CatalogApi`.
- **La variante es lo que se vende y se cuenta:** el inventario, los mínimos, las separaciones y las sugerencias guardan `variant_id`.
- **Web:** catálogo, creación en pasos, ficha por partes, precios, garantías, organización e importación, con componentes de `ui`, fieles al prototipo.
- **Sprint 5:** `inventory` agrega el stock y el costo por variante para la ficha y la tabla de precios.

Decisiones en [research.md](research.md).

## Technical Context

**Language/Version**: Java 25 (LTS) en el backend; TypeScript con Angular en la web. Las versiones exactas las fija el esqueleto del Sprint 2.

**Primary Dependencies**: Spring Boot + Spring Modulith (outbox, `@ApplicationModuleListener`), Spring Security (`PermissionEvaluator` propio), Spring Data JPA, Flyway. Nuevas en el backend: Apache POI (`poi-ooxml`, lectura por eventos) y Apache Commons CSV para importar (R16), cliente S3 para MinIO (R17) y ShedLock si los sprints anteriores no lo trajeron. Web: Angular (standalone, signals), Angular Material envuelto en `ui` (ADR-008), cliente generado desde `contracts/openapi/admin-api.yaml`.

**Storage**: PostgreSQL con la extensión `pg_trgm`. `catalog`: 13 tablas, función `fn_search_key`, función `fn_refresh_search` y vista `v_variant_ref`. `pricing`: 5 tablas y vistas `v_variant_price` y `v_price_change`. Fotos en MinIO. Migraciones Flyway versionadas y repetibles (`R__` para vistas y `fn_refresh_search`).

**Testing**: JUnit 5, AssertJ, Testcontainers (PostgreSQL y MinIO), Spring Modulith `ApplicationModuleTest`, `Scenario` y `verify()`, ArchUnit (permiso declarado en cada puerto de entrada; sin consultas a tablas de otro esquema), pruebas de contrato contra el OpenAPI, pruebas de concurrencia (códigos, precios, categoría con productos), rendimiento con `@Tag("perf")` y `EXPLAIN`. Vectores compartidos `price-math.json` y `ean13.json`, que corren en Java y en TypeScript. Web: pruebas de componentes y servicios. Navegador: Playwright para Python (`tests/e2e`). Cada prueba lleva su ID `RF-CAT-E<n>` en el nombre.

**Target Platform**: servidor Linux con Docker en la nube (ADR-015, dos réplicas); navegadores de RNF-14.

**Project Type**: aplicación web + API (monolito modular), más los contratos. La app no cambia en esta historia.

**Performance Goals**: 95 % de las búsquedas en menos de 1 s con 5 000 productos y 50 personas (SC-002; p95 < 300 ms en el servidor, RNF-01); importar 1 000 filas en menos de 1 min (SC-004); 5 000 filas en menos de 20 s por paso en el servidor (R16).

**Constraints**: montos con `BigDecimal` y texto decimal en el contrato; un solo redondeo al final, medio céntimo hacia arriba; día y tipo de cambio en America/Lima; guardados de precios todo o nada; ningún costo en respuestas sin `product_cost:view`; denegación por defecto (RN-23); cuerpos pequeños por el límite del WAF (ADR-018), salvo fotos e importación.

**Scale/Scope**: 5 000 productos, unas 15 000 variantes y 45 000 precios; 2 a 5 personas editan; 36 operaciones HTTP (34 en el Sprint 4 y 2 de `inventory` en el Sprint 5); 3 eventos; 7 pantallas web con las 45 vistas del prototipo (5 por aprobar, T005).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cumple | Cómo |
|---|---|---|
| I. Especificación primero | Sí | `spec.md` aprobada el 2026-12-07 con el prototipo. El plan no agrega comportamiento; los cuatro detalles que el prototipo aún no muestra ya están en la spec, y la tarea T005 los dibuja y pide la aprobación de una persona (R21) |
| II. Contrato primero | Sí | Operaciones, eventos y vectores propuestos en [contracts/](contracts/); `contract-designer` los pasa a `contracts/` como primera tarea |
| III. Módulos con límites | Sí | `catalog` → `PricingApi` y vistas publicadas de `pricing`; `pricing` sin dependencia de `catalog`; los demás módulos usan `CatalogApi` y `catalog.v_variant_ref` (ADR-009). Dominio sin Spring ni JPA. Una transacción toca dos agregados: ver Complexity Tracking |
| IV. Pruebas primero | Sí | TDD con `RF-CAT-E1..E58`: dominio, integración con Testcontainers, módulo, contrato, permisos, concurrencia, componentes web y Playwright. La parte con ventas de E21 (Sprint 9) y de E30 (Sprint 11) queda escrita y deshabilitada con su ID; su regla se prueba ahora en `CatalogApi` |
| V. Negocio peruano | Sí | `Money` con `BigDecimal`, IGV 18 %, afectación del producto, soles y dólares, tipo de cambio por día de America/Lima (RN-12) |
| VI. Seguridad y auditoría | Sí | Siete permisos del catálogo más `product:export`, sin pantalla todavía, verificados en la capa de aplicación (R20); `If-Match` en las ediciones, `Idempotency-Key` en crear y en guardar precios, y ningún reintento repite un cambio (R6); historial y eventos de auditoría con antes, después y motivo; costos solo con su permiso; lectura segura de Excel y fotos (R16, R17); credenciales de MinIO fuera del repo |
| VII. Offline primero en la app | No aplica | Historia solo web. La app recibirá el catálogo con la sincronización (Sprint 8); `v_variant_ref` y `CatalogApi` ya quedan listas |
| VIII. Simplicidad | Sí | Búsqueda con PostgreSQL, sin otro servicio; importación en la petición, sin cola; tres listas fijas, sin editor de listas; la ganancia se calcula en la pantalla. Las dos dependencias nuevas están en Complexity Tracking |
| IX. Componentes reutilizables | Sí | Pasos, interruptor, tabla, campo de monto, placa de categoría, etiqueta de precio y panel de historial en `ui`, con catálogo visual y pruebas (commits `feat(ui)`) |

**Re-evaluación tras la fase 1:** una excepción justificada (Complexity Tracking) y ninguna otra violación. El diseño precisa lo siguiente, y `docs/02`, los UML y los documentos técnicos de las specs 001 y 003 se ajustan en esta rama:
- la variante como unidad de venta y de conteo: `variant_id` en `inventory`, `sales.separation` y `reports.stock_suggestion` (R2);
- la dependencia `catalog` → `pricing` y quién usa `CatalogApi` (R1);
- la garantía con `scope` y `target_id`, en lugar de `product.warranty_policy_id` (R12);
- `ProductStatusChanged` con `variantIds`, y los eventos nuevos `CatalogChanged` y `PricingChanged` (R14, R18);
- la vista `catalog.v_variant_ref`, que reemplaza a `catalog.v_product_ref` antes de que exista.

## Project Structure

### Documentation (this feature)

```text
specs/004-rf-cat-catalogo/
├── spec.md
├── plan.md              # este archivo
├── research.md          # fase 0
├── data-model.md        # fase 1
├── quickstart.md        # fase 1
├── contracts/           # fase 1 (propuesta para contract-designer)
│   ├── admin-api.catalog.yaml
│   └── events.md
├── checklists/requirements.md
└── tasks.md             # lo crea /speckit-tasks
```

### Source Code (repository root)

```text
contracts/
├── openapi/admin-api.yaml           # 36 operaciones de catalog, pricing e inventory (Sprint 5)
├── events/                          # product-status-changed.json, catalog-changed.json, pricing-changed.json
└── examples/                        # price-math.json, ean13.json

backend/src/main/java/com/techstore/catalog/
├── api/                             # CatalogApi, ProductRef, CategoryRef, SaleQuote, WarrantyTerms, CatalogPermissions,
│                                    # ProductStatusChanged, CatalogChanged
├── domain/
│   ├── organization/                # Category, Attribute, AttributeValue, Brand
│   ├── product/                     # Product, Variant, Sku, Barcode, TrackingMode, TaxAffectation, ProductPhoto
│   ├── warranty/                    # WarrantyPolicy, WarrantyResolver
│   ├── importing/                   # ProductImport, ImportRow, ImportRowChecker
│   └── history/                     # ChangeLogEntry
├── application/                     # un servicio por caso de uso (tasks.md)
│   └── port/                        # in: casos de uso · out: repositorios, ProductSearchQuery, PhotoStorage,
│                                    # SpreadsheetReader, SpreadsheetWriter, UserDirectory, Clock
└── infrastructure/
    ├── persistence/                 # entidades JPA y consultas nativas
    ├── photos/                      # MinioPhotoStorage, UnlinkedPhotosJob
    ├── spreadsheet/                 # XlsxReader, CsvReader, XlsxWriter, ImportCleanupJob
    └── web/                         # controladores generados desde el operationId
backend/src/main/java/com/techstore/pricing/
├── api/                             # PricingApi, PriceChangeCommand, PriceChangeResult, PricePreview, PriceQuote,
│                                    # PricingPermissions, PricingChanged
├── domain/                          # PriceList, Price, PriceMath, PriceAdjustment, ExchangeRate
├── application/                     # ApplyPrices, PreviewPrices, QuotePrice, GetPricingSettings, UpdatePriceList, SetExchangeRate
└── infrastructure/                  # persistence/, web/
backend/src/main/java/com/techstore/inventory/          # Sprint 5: GetProductStock, ListVariantCosts
backend/src/main/java/com/techstore/channels/webbff/    # rutas del BFF hacia catalog, pricing e inventory
backend/src/main/resources/db/migration/                # V<n>__catalog_organization.sql, V<n+1>__catalog_product.sql,
                                                        # V<n+2>__catalog_warranty_history.sql, V<n+3>__catalog_import.sql,
                                                        # V<n+4>__pricing.sql, V<n+5>__catalog_initial_data.sql,
                                                        # R__catalog_fn_refresh_search.sql, R__catalog_v_variant_ref.sql,
                                                        # R__pricing_views.sql
backend/src/test/java/com/techstore/catalog/            # unitarias, integración, módulo, contrato, permisos, concurrencia, rendimiento
backend/src/test/java/com/techstore/pricing/
backend/src/test/resources/seed/rf-cat.sql              # personas, 20 productos y precios del prototipo

web/
├── projects/erp-admin/src/app/catalog/                 # product-list, product-wizard, product-editor, prices, warranties,
│                                                       # organization, product-import, shared (price-math.ts, ean13.ts, sku.ts)
├── libs/ui/                                            # stepper, switch, money-input, category-plate, price-tag, history-panel
│                                                       # (solo los que falten)
└── libs/api-client/                                    # regenerado desde el contrato

tests/e2e/test_rf_cat_catalogo.py                       # Playwright (Python)
tools/contracts/generar_price_math.py                   # genera price-math.json con decimal de Python
prototipos-v2/web-catalogo.html                         # T005: cuatro detalles por aprobar
infra/                                                  # bucket de fotos y variables de MinIO por entorno (sin secretos)
```

**Structure Decision**: monolito modular (backend) + workspace Angular, como en `docs/02` §2 y §9. El cambio vive en `catalog` y `pricing`; `inventory` agrega dos consultas en el Sprint 5 y `audit` dos consumidores.

## Dependencias y orden

1. **Antes (otras historias):** Sprint 1 (MinIO en `infra/compose`), Sprint 2 (esqueleto, `ui`, `Money`, `ProblemDetail`) y Sprint 3 (catálogo de permisos, perfiles, `AuthorizationContext`, API de usuarios de `identity`, `permissionGuard`, auditoría).
2. **En el Sprint 4:** contrato → migraciones → dominio común → US1 (buscar) y US2 (crear) → US3 (editar) → US4 (precios) y US5 (garantías) → US6 a US9 → US11. Un PR por historia de usuario.
3. **En el Sprint 5:** el inventario nace con `variant_id` y llama a `CatalogApi.markUsed`; después, US10 (stock, costo y ganancia).
4. **Después:** CU-25 (Sprint 6) usa `v_variant_ref` y `ProductStatusChanged`; la sincronización (Sprint 8) agrega `row_version`; ventas (Sprint 9) activan la prueba de E21; garantías (Sprint 11), la de E30.
5. **Prototipo:** `prototipos-v2/web-catalogo.html` aprobado el 2026-12-07. T005 agrega cuatro detalles y espera la aprobación de una persona antes de las pantallas que los usan (R21); el backend no espera.
6. **Documentación:** en esta rama, `docs/02` §2.1, §2.3, §2.4 y §14, `uml/02-componentes`, `uml/04-clases-dominio` y los documentos técnicos de las specs 001 y 003; índice regenerado.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| `createProduct`, `updateProduct` y `confirmProductImport` guardan en una transacción el producto (`catalog`), su garantía propia y sus precios (`pricing`), más de un agregado | El prototipo aprobado tiene un solo botón para guardar la ficha, y FR-016 pide que los precios sean todo o nada | Guardar cada parte por separado, o los precios por evento, dejaría productos a medias si una parte falla. Las dos partes están en la misma base y la llamada pasa por `PricingApi`, así que el límite de módulos se mantiene |
| Dependencias nuevas: Apache POI y Apache Commons CSV (principio VIII) | FR-021 pide leer y escribir Excel y leer CSV | Leer el formato `.xlsx` con código propio es más código y más riesgo que una librería conocida, usada detrás de los puertos `SpreadsheetReader` y `SpreadsheetWriter`. El cliente S3 y `pg_trgm` ya estaban previstos (`02-componentes`, ADR-009) |
