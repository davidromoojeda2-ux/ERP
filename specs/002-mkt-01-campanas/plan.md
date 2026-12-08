# Implementation Plan: Campañas con código y enlaces para anuncios (MKT-01)

**Branch**: `feat/mkt-01-campanas` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/002-mkt-01-campanas/spec.md` (aprobada el 2026-12-04)

## Summary

El Responsable de marketing crea campañas con un código único y obtiene los enlaces para sus anuncios.
- **Backend:** agregado `Campaign` en el módulo nuevo `marketing` (hexagonal, esquema `marketing`), con estados `BORRADOR`, `ACTIVA`, `PAUSADA` y `CERRADA`, código fijo desde la primera activación, unicidad que incluye campañas eliminadas, bloqueo optimista y cierre automático diario idempotente.
- **Enlaces:** se derivan al leer: clic a WhatsApp (`wa.me`) con mensaje prellenado que siempre incluye el código, y parámetros UTM por canal con `utm_campaign` = código en minúsculas; la URL de destino por defecto se guarda en la campaña.
- **Seguridad:** permisos `campaign:*` declarados en el catálogo de `marketing` (ADR-014), filtro por sucursal, auditoría por el evento `CampaignChanged`.
- **Web:** lista con filtros, formulario y detalle con botones de copiar, con componentes de `ui`.
- **Para después:** `CampaignApi.findByCode` y `findByUtmCampaign` quedan listos para la captura de leads (RF-MKT-03..06).

Decisiones en [research.md](research.md).

## Technical Context

**Language/Version**: Java 25 (LTS) en el backend; TypeScript con Angular en la web. Las versiones exactas las fija el esqueleto del Sprint 2.

**Primary Dependencies**: Spring Boot + Spring Modulith (eventos con outbox, `@Scheduled` para el cierre diario), Spring Security (`PermissionEvaluator` propio), Spring Data JPA, Flyway. Web: Angular (standalone, signals), Angular Material envuelto en `ui` (ADR-008), cliente generado desde `contracts/openapi/admin-api.yaml`. Sin dependencias nuevas.

**Storage**: PostgreSQL, esquema `marketing` (tablas `campaign` y `whatsapp_number`; migraciones Flyway nuevas).

**Testing**: JUnit 5, AssertJ, Testcontainers (PostgreSQL), Spring Modulith `ApplicationModuleTest` y `verify()`, ArchUnit (permiso declarado en cada puerto de entrada), pruebas de contrato contra el OpenAPI. Web: pruebas unitarias de componentes y servicios. Navegador: Playwright para Python (`tests/e2e`). Cada prueba lleva su ID `MKT-01-E<n>` en el nombre.

**Target Platform**: servidor Linux con Docker (nube, ADR-015; la tienda no tiene servidor local); navegadores de RNF-14.

**Project Type**: aplicación web + API (monolito modular), más el contrato. Sin cambios en la app Kotlin.

**Performance Goals**: lista de campañas < 1 s con 500 registros (SC-006), medida en una prueba de rendimiento aparte. Sin objetivo propio para las escrituras (RNF-01 trata de consultas de catálogo, stock y garantía).

**Constraints**: código nunca reutilizado; zona America/Lima para vigencia y cierre automático; dinero con `Money` en PEN; sin datos personales en la auditoría de campañas; denegación por defecto (RN-23).

**Scale/Scope**: decenas de campañas al mes, hasta 500 en la tabla en el primer año; 3 vistas web nuevas; 1 componente nuevo de `ui` como máximo (campo con copiar).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cumple | Cómo |
|---|---|---|
| I. Especificación primero | Sí | `spec.md` aprobada el 2026-12-04; el plan no agrega comportamiento. `allowedActions` en el detalle solo refleja permisos y estado ya definidos en la spec |
| II. Contrato primero | Sí | Operaciones y evento propuestos en [contracts/](contracts/); `contract-designer` los pasa a `contracts/openapi/admin-api.yaml` y `contracts/events/` como primera tarea |
| III. Módulos con límites | Sí | Todo en `marketing`; usa `BranchApi` y `AuthorizationContext` de `identity` y `CatalogApi` de `catalog` por su API pública; `audit` y `notifications` por el evento `CampaignChanged`. Sin acceso a tablas de otro módulo |
| IV. Pruebas primero | Sí | TDD con pruebas `MKT-01-E1..E24`: dominio (código, transiciones, mensaje con código, UTM), integración con Testcontainers (unicidad, cierre automático, filtro por sucursal), contrato, componentes web y Playwright |
| V. Negocio peruano | Sí | Presupuesto con `Money` en PEN; vigencia y cierre a las 23:59 America/Lima; sin datos personales en la campaña |
| VI. Seguridad y auditoría | Sí | Permisos `campaign:view/create/edit/pause/close/delete` declarados en el catálogo de `marketing`; verificación en la capa de aplicación; filtro por sucursal (R10); auditoría de todo cambio; idempotencia en la creación (`Idempotency-Key`), en las transiciones de estado (si la campaña ya está en el estado pedido responde 200 sin evento; se revisa antes que `If-Match`, R14) y en el cierre automático (R5); `CloseExpiredCampaigns` es `@SystemOperation`, solo lo invoca el job |
| VII. Offline primero en la app | No aplica | La historia no toca la app |
| VIII. Simplicidad | Sí | Sin dependencias nuevas; enlaces derivados al leer, sin tablas extra; números de WhatsApp solo de lectura (R7); sin candado distribuido (R5) |
| IX. Componentes reutilizables | Sí | Usa de `ui`: tabla de datos, barra de filtros, campos de formulario, selector múltiple, selector de fechas, insignia de estado, diálogo con motivo y botón con permiso. Si falta el "campo de solo lectura con copiar", se agrega a `ui` con catálogo visual y pruebas (commit `feat(ui)`) |

**Re-evaluación tras la fase 1:** sin violaciones. El modelo agrega a `marketing.campaign` los campos `was_activated`, `status_reason`, `whatsapp_number_id`, `whatsapp_message`, `destination_url`, `created_by` y `deleted_at`, todos exigidos por la spec (FR-003 a FR-009, FR-012); `docs/02` §2.4 se actualiza en esta rama para coincidir. También se agrega `campaign:view` al perfil SUPERVISOR en `docs/02` §3.2 (MKT-01-E22).

## Project Structure

### Documentation (this feature)

```text
specs/002-mkt-01-campanas/
├── spec.md
├── plan.md              # este archivo
├── research.md          # fase 0
├── data-model.md        # fase 1
├── quickstart.md        # fase 1
├── contracts/           # fase 1 (propuesta para contract-designer)
│   ├── admin-api.campaigns.yaml
│   └── events.md
├── checklists/requirements.md
└── tasks.md             # lo crea /speckit-tasks
```

### Source Code (repository root)

```text
contracts/
├── openapi/admin-api.yaml           # listCampaigns, createCampaign, suggestCampaignCode, getCampaign,
│                                    # updateCampaign, deleteCampaign, activateCampaign, pauseCampaign,
│                                    # resumeCampaign, closeCampaign, getCampaignUtmLink, listWhatsAppNumbers
└── events/campaign-changed.json     # CampaignChanged

backend/src/main/java/com/techstore/marketing/
├── package-info.java                # @ApplicationModule; dependencias permitidas: identity::api, catalog::api, shared
├── api/                             # CampaignApi (findByCode, findByUtmCampaign), CampaignRef,
│                                    # MarketingPermissions (catálogo campaign:*), CampaignChanged
├── domain/campaign/                 # Campaign, CampaignCode (+ propuesta), CampaignStatus, Channel, Objective,
│                                    # WhatsAppClickLink, UtmParameters (sin Spring)
├── application/                     # CreateCampaign, UpdateCampaign, ActivateCampaign, PauseCampaign,
│                                    # ResumeCampaign, CloseCampaign, DeleteCampaign, SuggestCampaignCode,
│                                    # ListCampaigns, GetCampaign, BuildUtmLink, ListWhatsAppNumbers,
│                                    # CloseExpiredCampaigns (@SystemOperation)
│   └── port/                        # in: casos de uso · out: CampaignRepository, WhatsAppNumberRepository,
│                                    # BranchDirectory, CatalogDirectory, Clock
└── infrastructure/
    ├── persistence/                 # entidades JPA, repositorios, especificaciones de filtro
    ├── web/                         # controlador generado desde el operationId
    └── scheduling/                  # CampaignClosingJob (00:05 America/Lima)
backend/src/main/java/com/techstore/channels/webbff/   # rutas del BFF hacia marketing
backend/src/main/resources/db/migration/              # V<n>__marketing_schema.sql, V<n+1>__marketing_campaign.sql,
                                                      # V<n+2>__marketing_whatsapp_number.sql
backend/src/test/java/com/techstore/marketing/        # unitarias, integración, módulo, contrato, permisos

web/
├── projects/erp-admin/src/app/marketing/campaigns/   # campaigns-list, campaign-form, campaign-detail (+ rutas con permissionGuard)
├── libs/ui/                                           # copy-field (si no existe)
└── libs/api-client/                                   # regenerado desde el contrato
tests/e2e/test_mkt_01_campanas.py                      # Playwright (Python)
infra/seed/                                            # números de WhatsApp por entorno (sin secretos)
```

**Structure Decision**: monolito modular (backend) + workspace Angular, como en `docs/02` §2 y §9. El cambio vive en el módulo nuevo `marketing` y en una sección nueva del ERP web. `identity` y `catalog` no cambian: solo se usan por su API pública. `audit` y `notifications` agregan un consumidor del evento.

## Dependencias y orden

1. **Antes (otras historias):** esqueleto del Sprint 2; Sprint 3 con catálogo de permisos, perfiles, `AuthorizationContext`, `BranchApi` y `permissionGuard` en la web. `CatalogApi` (Sprint 4) solo para la parte de productos y categorías (R9).
2. **En esta historia:** contrato → módulo `marketing` y migraciones → dominio (código, estados, enlaces) → casos de uso con permisos y evento → cierre automático → consumidores en `audit` y `notifications` → web (lista, formulario, detalle) → productos y categorías cuando exista `CatalogApi`.
3. **Calendario:** Sprint 3 del stream H (`docs/01` §7.2.1); el selector de productos y categorías puede cerrarse en el Sprint 4 sin bloquear el resto.
4. **Prototipo:** `prototipos-v2/web/web-campanas.html` (stream H, Sprint 2) aprobado antes de las tareas de la web.
5. **Documentación:** en esta rama, `docs/02` §2.3 (evento `CampaignChanged`), §2.4 (campos nuevos de `marketing.campaign` y tabla `marketing.whatsapp_number`) y §3.2 (`campaign:view` en SUPERVISOR).

## Complexity Tracking

Sin violaciones que justificar.
