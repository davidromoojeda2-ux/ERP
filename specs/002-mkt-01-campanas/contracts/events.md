# Eventos y API pública de `marketing` para MKT-01 (propuesta)

`contract-designer` los incorpora a `contracts/events/` antes de implementarlos (constitución II).

## Evento `CampaignChanged` (outbox de Spring Modulith)

Se publica en la misma transacción de cada cambio. Consumidores: `audit` (siempre) y `notifications` (solo `CLOSED` con `automatic = true`, para avisar a `createdBy`).

| Campo | Tipo | Nota |
|---|---|---|
| eventId | uuid (v7) | Idempotencia del consumidor |
| occurredAt | timestamp (UTC) | Se muestra en America/Lima |
| campaignId | uuid | |
| code | string | |
| change | enum `CREATED`, `UPDATED`, `ACTIVATED`, `PAUSED`, `RESUMED`, `CLOSED`, `DELETED` | |
| automatic | bool | true solo en el cierre por fin de vigencia (MKT-01-E17) |
| actorUserId | uuid? | null si `automatic` |
| reason | string? | Obligatorio en `PAUSED` y `CLOSED` |
| before | object? | Campos de la campaña antes del cambio (null en `CREATED`) |
| after | object? | Campos después (null en `DELETED`) |
| createdBy | uuid | Para el aviso del cierre automático |

`before` y `after` no llevan datos personales; solo los campos de la campaña (FR-012, MKT-01-E6, E15, E19).

## API pública del módulo (`marketing.api.CampaignApi`)

Para las historias siguientes del stream H (FR-013); en esta historia solo se implementa y se prueba.

| Método | Devuelve | Uso |
|---|---|---|
| `findByCode(String code)` | `Optional<CampaignRef>` (id, code, status, channels, branchIds, startDate, endDate) | Atribuir un lead por el código en el mensaje (RF-MKT-06) |
| `findByUtmCampaign(String utmCampaign)` | `Optional<CampaignRef>` | Atribuir por UTM (comparación sin distinguir mayúsculas) |

## Dependencias de otros módulos (API pública)

| Módulo | Operación | Para |
|---|---|---|
| `identity` | `BranchApi.findActive(ids)`, `AuthorizationContext` | Validar sucursales y filtrar la lista (R10) |
| `catalog` | `CatalogApi.findProducts(ids)`, `findCategories(ids)` | Validar productos y categorías (R9, desde el Sprint 4) |
