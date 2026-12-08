---
description: "Tareas de MKT-01: campañas con código y enlaces para anuncios"
---

# Tasks: Campañas con código y enlaces para anuncios (MKT-01)

**Input**: `specs/002-mkt-01-campanas/` ([plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md))

**Prerequisites**: esqueleto del Sprint 2; catálogo de permisos, perfiles, `AuthorizationContext`, `BranchApi` y `permissionGuard` del Sprint 3; prototipo `prototipos-v2/web/web-campanas.html` aprobado antes de las tareas de la web; `CatalogApi` (Sprint 4) solo para T059–T063.

**Tests**: obligatorias por la constitución (principio IV, TDD). Cada prueba lleva en su nombre el ID del escenario (`MKT-01-E<n>`), se escribe primero y debe fallar antes de implementar.

**Organization**: por historia de usuario; cada fase se puede probar por sí sola. Un commit atómico por tarea o grupo lógico, con Conventional Commits y el id `MKT-01` (por ejemplo `feat(marketing): crear campaña en borrador (MKT-01)`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (otros archivos, sin dependencias pendientes)
- **[Story]**: historia de usuario de `spec.md` (US1…US4)

## Path Conventions

- Backend: `backend/src/main/java/com/techstore/marketing/…` (abreviado `marketing/…`), pruebas en `backend/src/test/java/com/techstore/marketing/…`, migraciones en `backend/src/main/resources/db/migration/`
- Web: `web/projects/erp-admin/src/app/marketing/campaigns/…` (abreviado `web/…/campaigns/`), librería en `web/libs/ui/`
- Navegador: `tests/e2e/`
- Contrato: `contracts/` (solo lo edita `contract-designer`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: contrato primero y módulo `marketing`.

- [ ] T001 Incorporar las 12 operaciones y los esquemas de `specs/002-mkt-01-campanas/contracts/admin-api.campaigns.yaml` a `contracts/openapi/admin-api.yaml`, con `x-permission` en cada operación (agente `contract-designer`)
- [ ] T002 [P] Crear el esquema JSON de `CampaignChanged` según `specs/002-mkt-01-campanas/contracts/events.md` en `contracts/events/campaign-changed.json` (agente `contract-designer`)
- [ ] T003 Crear el módulo `marketing` con `/nuevo-modulo marketing` si el andamiaje del stream H no lo hizo: `backend/src/main/java/com/techstore/marketing/package-info.java` (`@ApplicationModule`, dependencias permitidas `identity::api`, `catalog::api`, `shared`), carpetas `api`, `domain`, `application`, `infrastructure` y la prueba de módulo `backend/src/test/java/com/techstore/marketing/MarketingModuleTest.java`
- [ ] T004 Regenerar el stub del servidor en `backend/` y el cliente Angular en `web/libs/api-client/` desde el contrato (skill `endpoint`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: esquema, tipos del dominio, permisos, evento y lectura de números de WhatsApp que usan todas las historias.

**⚠️ CRITICAL**: ninguna historia empieza antes de terminar esta fase.

- [ ] T005 Migración `V<n>__marketing_schema.sql` (esquema `marketing`) y `V<n+1>__marketing_campaign.sql` con todas las columnas, el índice único de `data-model.md` `Campaign.code` (incluye filas con `data-model.md` `Campaign.deleted_at`), `CHECK` de `data-model.md` `Campaign.end_date` ≥ `data-model.md` `Campaign.start_date`, `CHECK` de `data-model.md` `Campaign.budget` ≥ 0, enumeraciones de `data-model.md` `Campaign.objective`, `data-model.md` `Campaign.channels` y `data-model.md` `Campaign.status`, `data-model.md` `Campaign.was_activated` por defecto `false`, `data-model.md` `Campaign.version`, y los índices `(status, end_date)` y GIN de `data-model.md` `Campaign.branch_ids` y `data-model.md` `Campaign.channels` en `backend/src/main/resources/db/migration/`
- [ ] T006 [P] Migración `V<n+2>__marketing_whatsapp_number.sql` con `data-model.md` `WhatsAppNumber.phone_e164` (único y `CHECK` de formato), `data-model.md` `WhatsAppNumber.display_name` y `data-model.md` `WhatsAppNumber.active` en `backend/src/main/resources/db/migration/`
- [ ] T007 [P] Script de datos por entorno con los números de la tienda (sin secretos) en `infra/seed/marketing-whatsapp-numbers.sql` y su uso documentado en `infra/README.md` (research R7)
- [ ] T008 [P] Enumeraciones de dominio `CampaignStatus`, `Channel` y `Objective` según `data-model.md` `Campaign.status`, `data-model.md` `Campaign.channels` y `data-model.md` `Campaign.objective` en `marketing/domain/campaign/`
- [ ] T009 [P] Declarar en el catálogo `campaign:view`, `campaign:create`, `campaign:edit`, `campaign:pause`, `campaign:close` y `campaign:delete`, más la entrada de menú Marketing › Campañas, en `marketing/api/MarketingPermissions.java`; agregarlos a la plantilla MARKETING y `campaign:view` a SUPERVISOR en la semilla de perfiles de `identity` (FR-011, ADR-014)
- [ ] T010 [P] Evento `CampaignChanged` según `contracts/events/campaign-changed.json` en `marketing/api/events/CampaignChanged.java`
- [ ] T011 [P] Puertos de salida `CampaignRepository`, `WhatsAppNumberRepository`, `BranchDirectory` (sobre `BranchApi`), `CatalogDirectory` (sobre `CatalogApi`) y `Clock` (America/Lima) en `marketing/application/port/out/`
- [ ] T012 Entidades JPA y repositorios de `Campaign` y `WhatsAppNumber` con mapeadores al dominio y `@Version` sobre `data-model.md` `Campaign.version` en `marketing/infrastructure/persistence/`
- [ ] T013 [P] Prueba de integración `ListWhatsAppNumbersIT` (solo activos) en `backend/src/test/java/com/techstore/marketing/application/ListWhatsAppNumbersIT.java`
- [ ] T014 Caso de uso `ListWhatsAppNumbers` (permiso `campaign:view`) y operación `listWhatsAppNumbers` en `marketing/application/ListWhatsAppNumbers.java` y `marketing/infrastructure/web/WhatsAppNumberController.java`
- [ ] T015 [P] Prueba de arquitectura que falla si un puerto de entrada de `marketing` no declara permiso o `@SystemOperation` (RNF-22) en `backend/src/test/java/com/techstore/marketing/MarketingPermissionsArchTest.java`. `ModuleOrderTest` y `LayerRulesTest` (`docs/02` §11.1) quedan en verde.

**Checkpoint**: base lista; las historias pueden empezar.

---

## Phase 3: User Story 1 - Crear una campaña con su código (Priority: P1) 🎯 MVP

**Goal**: Carla registra una campaña en `BORRADOR` con un código único propuesto o elegido.

**Independent Test**: crear una campaña completa, verla en la lista con su código y comprobar que el código no se puede repetir (quickstart, pasos 1–3).

### Tests for User Story 1 ⚠️

- [ ] T016 [P] [US1] Prueba unitaria `CampaignCodeTest`: formato y mayúsculas de `data-model.md` `Campaign.code` (`MKT-01-E2`, parte de `MKT-01-E4`) y propuesta "Vuelta a clases 2027" → `VUELTACLASES27` con sufijos `-2`, `-3` (research R2) en `backend/src/test/java/com/techstore/marketing/domain/campaign/CampaignCodeTest.java`
- [ ] T017 [P] [US1] Prueba unitaria `CampaignCreationTest`: validaciones de `data-model.md` `Campaign.name`, `data-model.md` `Campaign.end_date`, `data-model.md` `Campaign.channels`, `data-model.md` `Campaign.branch_ids` y `data-model.md` `Campaign.budget` (`MKT-01-E4`); campaña sin productos ni categorías aceptada (`MKT-01-E5`) en `backend/src/test/java/com/techstore/marketing/domain/campaign/CampaignCreationTest.java`
- [ ] T018 [P] [US1] Prueba de integración `CreateCampaignIT`: crea en `BORRADOR` (`MKT-01-E1`), rechaza `clases27` contra una campaña cerrada y una eliminada con `CAMPAIGN_CODE_TAKEN` y `suggestedCode` (`MKT-01-E3`), idempotencia por `Idempotency-Key`, publica `CampaignChanged` `CREATED` (`MKT-01-E6`) y rechaza una sucursal inactiva, en `backend/src/test/java/com/techstore/marketing/application/CreateCampaignIT.java`
- [ ] T019 [P] [US1] Prueba de contrato de `createCampaign` y `suggestCampaignCode` en `backend/src/test/java/com/techstore/marketing/infrastructure/web/CampaignContractTest.java`
- [ ] T020 [P] [US1] Prueba de integración `CampaignAuditListenerIT`: por cada `CampaignChanged` (`CREATED`, `UPDATED`, `ACTIVATED`, `PAUSED`, `RESUMED`, `CLOSED`, `DELETED`) queda una entrada `CAMPAIGN_CHANGED` con actor (o sistema si `automatic`), hora America/Lima, motivo y antes/después, sin datos personales y sin duplicados por `eventId` (`MKT-01-E6`, SC-005) en `backend/src/test/java/com/techstore/audit/infrastructure/event/CampaignAuditListenerIT.java`

### Implementation for User Story 1

- [ ] T021 [P] [US1] Objeto de valor `CampaignCode` (validación y propuesta) según `data-model.md` `Campaign.code` y research R2 en `marketing/domain/campaign/CampaignCode.java`
- [ ] T022 [US1] Agregado `Campaign` con creación en `BORRADOR` y validaciones de `data-model.md` `Campaign.name`, `data-model.md` `Campaign.start_date`, `data-model.md` `Campaign.end_date`, `data-model.md` `Campaign.channels`, `data-model.md` `Campaign.branch_ids`, `data-model.md` `Campaign.budget` (`Money` en PEN) y `data-model.md` `Campaign.created_by` en `marketing/domain/campaign/Campaign.java`
- [ ] T023 [US1] Caso de uso `SuggestCampaignCode` (permiso `campaign:create`; prueba con el repositorio hasta encontrar un código libre) en `marketing/application/SuggestCampaignCode.java`
- [ ] T024 [US1] Caso de uso `CreateCampaign` (permiso `campaign:create`, sucursales activas por `BranchDirectory`, traducción de la violación del índice único a `CAMPAIGN_CODE_TAKEN` con sugerencia, evento `CREATED`) en `marketing/application/CreateCampaign.java`
- [ ] T025 [US1] Operaciones `createCampaign` y `suggestCampaignCode` con `ProblemDetail` (`CAMPAIGN_INVALID` con errores por campo, `CAMPAIGN_CODE_TAKEN`) en `marketing/infrastructure/web/CampaignController.java`
- [ ] T026 [P] [US1] Listener de auditoría de `CampaignChanged` (acción `CAMPAIGN_CHANGED` con antes, después y motivo; idempotente por `eventId`) que hace pasar T020, en `backend/src/main/java/com/techstore/audit/infrastructure/event/CampaignAuditListener.java`
- [ ] T027 [P] [US1] Pruebas del formulario: código propuesto al escribir nombre y fecha, mayúsculas, errores por campo y sugerencia ante código repetido (`MKT-01-E1`..`E5`) en `web/…/campaigns/campaign-form/campaign-form.component.spec.ts`
- [ ] T028 [US1] Formulario de campaña con componentes de `ui` (campos, selector múltiple de canales y sucursales, selector de fechas, monto en soles) y ruta `/marketing/campaigns/new` con `permissionGuard('campaign:create')` en `web/…/campaigns/campaign-form/`

**Checkpoint**: se crean campañas con código único y quedan auditadas.

---

## Phase 4: User Story 2 - Obtener los enlaces para los anuncios (Priority: P1)

**Goal**: el detalle muestra el enlace de WhatsApp con el código y los UTM de cada canal, listos para copiar.

**Independent Test**: abrir el enlace en Android e iOS y comprobar el chat con el código; revisar los UTM (quickstart, pasos 4–7).

### Tests for User Story 2 ⚠️

- [ ] T029 [P] [US2] Prueba unitaria `WhatsAppClickLinkTest`: URL `wa.me` con el número sin `+` y el mensaje codificado (tildes y signos) según `data-model.md` `WhatsAppNumber.phone_e164` (`MKT-01-E7`); mensaje sin el código como palabra completa o de más de 500 caracteres rechazado según `data-model.md` `Campaign.whatsapp_message` (`MKT-01-E8`) en `backend/src/test/java/com/techstore/marketing/domain/campaign/WhatsAppClickLinkTest.java`
- [ ] T030 [P] [US2] Prueba unitaria `UtmParametersTest`: `utm_source` por canal (`whatsapp`; Messenger → `facebook`; `instagram`; Meta Lead Ads → `facebook` con `utm_content=lead_ads`; `tiktok`), `utm_medium=paid_social` y `utm_campaign` en minúsculas (`MKT-01-E9`); URL con `?ref=bio#top` conserva parámetros y fragmento y reemplaza `utm_*` repetidos; rechaza URL que no sea `https` según `data-model.md` `Campaign.destination_url` (`MKT-01-E10`) en `backend/src/test/java/com/techstore/marketing/domain/campaign/UtmParametersTest.java`
- [ ] T031 [P] [US2] Prueba de integración `GetCampaignIT`: detalle con `whatsappLink` y `utm`; elección del número cuando hay varios y por defecto con uno (`MKT-01-E11`); `numberInactive = true` si `data-model.md` `WhatsAppNumber.active` es falso; una sucursal desactivada después aparece con `branches[].active = false` (caso borde); `getCampaignUtmLink` sin `destinationUrl` usa `data-model.md` `Campaign.destination_url` y, sin ninguna, responde `CAMPAIGN_DESTINATION_URL_REQUIRED`; canal ajeno → `CAMPAIGN_CHANNEL_NOT_IN_CAMPAIGN` en `backend/src/test/java/com/techstore/marketing/application/GetCampaignIT.java`

### Implementation for User Story 2

- [ ] T032 [P] [US2] Objeto de valor `WhatsAppClickLink` (mensaje por defecto de research R6, validación de `data-model.md` `Campaign.whatsapp_message`) en `marketing/domain/campaign/WhatsAppClickLink.java`
- [ ] T033 [P] [US2] Objeto de valor `UtmParameters` y armado de URL con destino (research R8, `data-model.md` `Campaign.destination_url`) en `marketing/domain/campaign/UtmParameters.java`
- [ ] T034 [US2] Guardar `data-model.md` `Campaign.whatsapp_number_id`, `data-model.md` `Campaign.whatsapp_message` y `data-model.md` `Campaign.destination_url` en `Campaign` (por defecto el número único si hay uno) en `marketing/domain/campaign/Campaign.java` y `marketing/application/CreateCampaign.java`
- [ ] T035 [US2] Casos de uso `GetCampaign` (permiso `campaign:view`, filtro por sucursal, enlaces derivados, sucursales con `active` y `allowedActions`) y `BuildUtmLink` (URL de la consulta o la guardada) en `marketing/application/GetCampaign.java` y `marketing/application/BuildUtmLink.java`
- [ ] T036 [US2] Operaciones `getCampaign` y `getCampaignUtmLink` en `marketing/infrastructure/web/CampaignController.java`
- [ ] T037 [P] [US2] Componente `ui-copy-field` (campo de solo lectura con botón copiar, aviso de copiado accesible, tokens v2), con catálogo visual y pruebas, en `web/libs/ui/src/lib/copy-field/` (commit `feat(ui)`; solo si `ui` no lo tiene, research R13)
- [ ] T038 [P] [US2] Pruebas del detalle: enlace de WhatsApp, UTM por canal, URL con destino, advertencia de número inactivo y sucursal inactiva (`MKT-01-E7`..`E11`) en `web/…/campaigns/campaign-detail/campaign-detail.component.spec.ts`
- [ ] T039 [US2] Vista de detalle con `ui-copy-field`, selector de número de WhatsApp, edición del mensaje prellenado y generador de enlace con UTM; ruta `/marketing/campaigns/:id` con `permissionGuard('campaign:view')` en `web/…/campaigns/campaign-detail/`

**Checkpoint**: US1 + US2 = MVP para preparar los anuncios del piloto.

---

## Phase 5: User Story 3 - Activar, pausar y cerrar una campaña (Priority: P1)

**Goal**: ciclo de vida completo con código fijo desde la activación, cierre automático y borrado solo de borradores.

**Independent Test**: activar, intentar cambiar el código, pausar, reactivar, cerrar y correr el cierre automático (quickstart, pasos 8–11).

### Tests for User Story 3 ⚠️

- [ ] T040 [P] [US3] Prueba unitaria `CampaignLifecycleTest`: transiciones de la tabla de `data-model.md` (`MKT-01-E12`, `E15`, `E16`); activar con fecha de inicio futura permitido (caso borde); activar o reactivar con fin vencido según `data-model.md` `Campaign.end_date` rechazado (`MKT-01-E13`); código fijo con `data-model.md` `Campaign.was_activated` (`MKT-01-E14`); motivo obligatorio en `data-model.md` `Campaign.status_reason`; número obligatorio al activar con canal WhatsApp según `data-model.md` `Campaign.whatsapp_number_id` (`MKT-01-E12`); transición repetida sin cambio (R14); nada cambia en `CERRADA`; eliminar solo borradores nunca activados según `data-model.md` `Campaign.deleted_at` (`MKT-01-E18`) en `backend/src/test/java/com/techstore/marketing/domain/campaign/CampaignLifecycleTest.java`
- [ ] T041 [P] [US3] Prueba de integración `CampaignStatusIT`: activar, pausar, reactivar, cerrar y eliminar por la API con sus permisos y eventos (`ACTIVATED`, `PAUSED`, `RESUMED`, `CLOSED`, `DELETED`); reactivar con fin vencido → `CAMPAIGN_ENDED`; reintentar una pausa ya aplicada con el `If-Match` viejo responde 200 y deja un solo evento (R14); código de una eliminada sigue reservado (`MKT-01-E12`..`E16`, `E18`) en `backend/src/test/java/com/techstore/marketing/application/CampaignStatusIT.java`
- [ ] T042 [P] [US3] Prueba de integración `CloseExpiredCampaignsIT`: cierra a las 00:05 America/Lima las `ACTIVA` y `PAUSADA` con fin anterior a hoy, motivo "Fin de vigencia", un evento `CLOSED` con `automatic = true` por campaña aun con dos ejecuciones simultáneas (`MKT-01-E17`, research R5) en `backend/src/test/java/com/techstore/marketing/application/CloseExpiredCampaignsIT.java`
- [ ] T043 [P] [US3] Prueba `CampaignClosedNotifierTest`: avisa a `data-model.md` `Campaign.created_by` solo cuando `CampaignChanged` es `CLOSED` con `automatic = true`, una vez por `eventId` (`MKT-01-E17`) en `backend/src/test/java/com/techstore/notifications/infrastructure/event/CampaignClosedNotifierTest.java`
- [ ] T044 [P] [US3] Pruebas de las acciones de estado en el detalle: botones según `allowedActions`, diálogo con motivo obligatorio para pausar y cerrar, confirmación para eliminar, código de solo lectura tras activar, aviso de fechas vencidas (`MKT-01-E12`..`E18`) en `web/…/campaigns/campaign-detail/campaign-status-actions.component.spec.ts`

### Implementation for User Story 3

- [ ] T045 [US3] Transiciones `activate`, `pause`, `resume`, `close`, `closeAutomatically` y `delete` en `Campaign` según la tabla de `data-model.md` y `data-model.md` `Campaign.status`, `data-model.md` `Campaign.status_reason`, `data-model.md` `Campaign.was_activated` y `data-model.md` `Campaign.deleted_at`, idempotentes por estado (R14), en `marketing/domain/campaign/Campaign.java`
- [ ] T046 [US3] Casos de uso `ActivateCampaign` (`campaign:edit`), `PauseCampaign` y `ResumeCampaign` (`campaign:pause`), `CloseCampaign` (`campaign:close`) y `DeleteCampaign` (`campaign:delete`), con chequeo de estado destino antes de `If-Match` (R14) y evento solo si hubo cambio, en `marketing/application/`
- [ ] T047 [US3] Caso de uso de sistema `CloseExpiredCampaigns` (`@SystemOperation`, `UPDATE … RETURNING`, evento por fila) en `marketing/application/CloseExpiredCampaigns.java` y job `CampaignClosingJob` (`cron 0 5 0 * * *`, zona `America/Lima`) en `marketing/infrastructure/scheduling/CampaignClosingJob.java`
- [ ] T048 [US3] Operaciones `activateCampaign`, `pauseCampaign`, `resumeCampaign`, `closeCampaign` y `deleteCampaign` con sus `ProblemDetail` (`CAMPAIGN_ENDED`, `CAMPAIGN_INVALID_TRANSITION`, `CAMPAIGN_NOT_DELETABLE`, `CAMPAIGN_WHATSAPP_NUMBER_REQUIRED`) en `marketing/infrastructure/web/CampaignController.java`
- [ ] T049 [P] [US3] Listener en `notifications` que hace pasar T043 en `backend/src/main/java/com/techstore/notifications/infrastructure/event/CampaignClosedNotifier.java`
- [ ] T050 [US3] Acciones de estado en el detalle (botones, diálogo de `ui` con motivo, confirmación, código de solo lectura) que hacen pasar T044 en `web/…/campaigns/campaign-detail/`

**Checkpoint**: ciclo de vida completo y auditado.

---

## Phase 6: User Story 4 - Editar y consultar campañas según el perfil (Priority: P2)

**Goal**: edición concurrente segura, lista con filtros y permisos por perfil y sucursal.

**Independent Test**: editar una campaña activa desde dos sesiones; entrar con el supervisor de Miraflores y con un usuario sin permisos (quickstart, pasos 12–13).

### Tests for User Story 4 ⚠️

- [ ] T051 [P] [US4] Prueba de integración `UpdateCampaignIT`: cambio de presupuesto, canal nuevo con UTM nuevo y `data-model.md` `Campaign.destination_url` editable, evento `UPDATED` con antes y después (`MKT-01-E19`); `If-Match` viejo → `CAMPAIGN_VERSION_CONFLICT` sin perder el primer cambio según `data-model.md` `Campaign.version` (`MKT-01-E20`); código tras activar → `CAMPAIGN_CODE_LOCKED`; `CERRADA` → `CAMPAIGN_CLOSED` en `backend/src/test/java/com/techstore/marketing/application/UpdateCampaignIT.java`
- [ ] T052 [P] [US4] Prueba de integración `ListCampaignsIT`: filtros por estado, canal, sucursal, rango de fechas y texto (`MKT-01-E21`); el supervisor de Miraflores ve solo campañas que incluyen Miraflores según `data-model.md` `Campaign.branch_ids` (`MKT-01-E22`); excluye eliminadas en `backend/src/test/java/com/techstore/marketing/application/ListCampaignsIT.java`
- [ ] T053 [P] [US4] Prueba de seguridad `CampaignPermissionsIT`: sin `campaign:*` toda operación responde 403 (`MKT-01-E23`); con `campaign:edit` sin `campaign:close`, cerrar responde 403 (`MKT-01-E24`); `getCampaign` de una campaña fuera de sus sucursales responde 404 (FR-010) en `backend/src/test/java/com/techstore/marketing/infrastructure/web/CampaignPermissionsIT.java`
- [ ] T054 [P] [US4] Pruebas de la lista: filtros, búsqueda, estados vacío y de error, botones según permisos (`MKT-01-E21`, `E22`) en `web/…/campaigns/campaigns-list/campaigns-list.component.spec.ts`
- [ ] T055 [P] [US4] Pruebas del formulario en modo edición con aviso de conflicto y recarga (`MKT-01-E20`) en `web/…/campaigns/campaign-form/campaign-form-edit.component.spec.ts`, y del menú sin la entrada Marketing › Campañas cuando el usuario no tiene `campaign:*` (`MKT-01-E23`) en `web/projects/erp-admin/src/app/layout/menu.component.spec.ts`

### Implementation for User Story 4

- [ ] T056 [US4] Caso de uso `UpdateCampaign` (`campaign:edit`, `If-Match`, reglas de código y de `CERRADA`, `data-model.md` `Campaign.destination_url`, evento con antes y después) en `marketing/application/UpdateCampaign.java` y operación `updateCampaign` en `marketing/infrastructure/web/CampaignController.java`
- [ ] T057 [US4] Caso de uso `ListCampaigns` (`campaign:view`, filtro por las sucursales del `AuthorizationContext`, filtros y paginación con especificaciones JPA sobre los índices de T005) en `marketing/application/ListCampaigns.java` y operación `listCampaigns` en `marketing/infrastructure/web/CampaignController.java`
- [ ] T058 [US4] Lista de campañas con tabla, barra de filtros e insignia de estado de `ui`; ruta `/marketing/campaigns` con `permissionGuard('campaign:view')`; entrada de menú Marketing › Campañas según la autorización efectiva; modo edición del formulario con aviso de conflicto y recarga; hace pasar T054 y T055, en `web/…/campaigns/campaigns-list/` y `web/…/campaigns/campaign-form/`

**Checkpoint**: las cuatro historias funcionan; falta solo la parte que depende del catálogo.

---

## Phase 7: Productos y categorías (depende de `CatalogApi`, Sprint 4)

**Purpose**: completar FR-001 en lo que toca al catálogo sin bloquear las fases anteriores (research R9). Las tareas llevan la etiqueta de la historia a la que completan (US1 crear, US2 detalle), aunque viven en esta fase por su dependencia.

- [ ] T059 [P] [US1] Prueba de integración `CampaignCatalogScopeIT`: guarda `data-model.md` `Campaign.product_ids` y `data-model.md` `Campaign.category_ids` existentes; rechaza ids inexistentes o inactivos al agregarlos; conserva y marca como inactivo uno que se desactivó después (caso borde) en `backend/src/test/java/com/techstore/marketing/application/CampaignCatalogScopeIT.java`
- [ ] T060 [P] [US1] Pruebas del selector de productos y categorías con búsqueda en el formulario y de su lista con marca de inactivo en el detalle en `web/…/campaigns/campaign-form/campaign-catalog-scope.component.spec.ts`
- [ ] T061 [US1] Adaptador `CatalogDirectory` sobre `CatalogApi` y validación de `data-model.md` `Campaign.product_ids` y `data-model.md` `Campaign.category_ids` en `CreateCampaign` y `UpdateCampaign`, en `marketing/infrastructure/catalog/CatalogDirectoryAdapter.java`
- [ ] T062 [US2] Incluir `products` y `categories` (`CatalogRef` con `active`) en el detalle de `GetCampaign` en `marketing/application/GetCampaign.java`
- [ ] T063 [US1] Selector de productos y categorías (componente de `ui`) en el formulario y su lista en el detalle, que hace pasar T060, en `web/…/campaigns/campaign-form/` y `web/…/campaigns/campaign-detail/`

---

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T064 [P] Prueba de navegador con Playwright (Python) del recorrido del quickstart (crear, copiar enlaces, activar, pausar, cerrar, permisos) con capturas, en `tests/e2e/test_mkt_01_campanas.py`
- [ ] T065 [P] Prueba de `CampaignApi.findByCode` y `findByUtmCampaign` (sin distinguir mayúsculas, incluye cerradas) e implementación en `marketing/api/CampaignApi.java` y `marketing/application/CampaignQueries.java` (FR-013)
- [ ] T066 [P] Prueba de rendimiento `ListCampaignsPerformanceIT` (`@Tag("perf")`, fuera de la suite rápida): 500 campañas, lista con filtros p95 < 1 s (SC-006) en `backend/src/test/java/com/techstore/marketing/application/ListCampaignsPerformanceIT.java`
- [ ] T067 Validación manual en staging: SC-001 con dos usuarias del negocio (crear y copiar enlaces en < 3 min) y SC-002 abriendo el enlace de WhatsApp en un Android y un iPhone; resultado y capturas en el PR (quickstart, Medición)
- [ ] T068 [P] Verificar que `docs/02` §2.3, §2.4 y §3.2 coinciden con el código y que `ApplicationModules.verify()` pasa; regenerar `docs/uml/02-componentes.puml` y su SVG si cambió alguna dependencia
- [ ] T069 Ejecutar `./gradlew test` (con verificación de módulos y reporte de cobertura que falla si `marketing.domain` baja de 80 %, constitución IV), la prueba `perf`, `npm run lint`, `npm test` y la prueba de navegador; dejar comandos y salida en el PR
- [ ] T070 Revisión con `reviewer` (límites de módulo, permisos, auditoría, dinero) antes de abrir el PR; aviso en `#techstore-avisos`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Fase 1)**: T001 antes de T004; T003 en paralelo con T001–T002.
- **Foundational (Fase 2)**: depende de la Fase 1; bloquea todas las historias.
- **US1 (Fase 3)**: depende de la Fase 2.
- **US2 (Fase 4)**: depende de US1 (necesita campañas creadas); T037 puede empezar en cuanto termina la Fase 2.
- **US3 (Fase 5)**: depende de US1; puede ir en paralelo con US2 en el backend (archivos distintos salvo `Campaign.java` y `CampaignController.java`, que se editan en serie).
- **US4 (Fase 6)**: depende de US1; la lista web (T058) usa el detalle de US2 para navegar.
- **Catálogo (Fase 7)**: depende de US1, US2 y de `CatalogApi` (Sprint 4).
- **Polish (Fase 8)**: al final; T067 necesita staging.

### Within Each User Story

- Pruebas primero, fallando; luego dominio → casos de uso → controlador → web.
- `Campaign.java` y `CampaignController.java` los tocan varias historias: una tarea a la vez sobre esos archivos.

### Parallel Opportunities

- Fase 1: T002 y T003 con T001.
- Fase 2: T006, T007, T008, T009, T010, T011, T013 y T015 en paralelo después de T005.
- US1: T016–T020 en paralelo; T021 y T026 en paralelo; T027 en paralelo con el backend.
- US2: T029–T031 en paralelo; T032, T033 y T037 en paralelo; T038 en paralelo con el backend.
- US3: T040–T044 en paralelo; T049 en paralelo con T046–T048.
- US4: T051–T055 en paralelo; T058 en paralelo con T056–T057 una vez listas sus pruebas.
- Fase 7: T059 y T060 en paralelo.
- Fase 8: T064, T065, T066 y T068 en paralelo.

## Parallel Example: User Story 1

```text
Agente backend-implementer: T016 CampaignCodeTest, T017 CampaignCreationTest, T018 CreateCampaignIT, T019 contrato, T020 CampaignAuditListenerIT
Agente backend-implementer: T021 CampaignCode y T026 CampaignAuditListener
Agente angular-implementer: T027 pruebas del formulario → T028 formulario
```

## Implementation Strategy

### MVP First (US1 + US2)

1. Fases 1 y 2.
2. US1: crear campañas con código único.
3. US2: enlaces de WhatsApp y UTM.
4. **Validar**: con esto ya se preparan los anuncios del piloto H-M1 (las campañas se activan desde la base o esperan a US3).

### Incremental Delivery

1. MVP (US1 + US2) → demo con el responsable de marketing.
2. US3 → ciclo de vida y cierre automático; se pueden activar campañas reales.
3. US4 → edición segura, lista con filtros y permisos completos.
4. Fase 7 en el Sprint 4 cuando exista el catálogo.

## Notes

- Cada prueba nombra su escenario; los 24 escenarios `MKT-01-E1..E24` quedan cubiertos (E1–E6 en T016–T020 y T027; E7–E11 en T029–T031 y T038; E12–E18 en T040–T044; E19–E24 en T051–T055).
- Criterios de éxito: SC-001 y SC-002 en T067 (SC-002 también en T029); SC-003 en T016, T018 y T051; SC-004 en T015 y T053; SC-005 en T020; SC-006 en T066.
- `contracts/` solo lo edita `contract-designer` (T001, T002).
- No hay cambios en la app Kotlin.
