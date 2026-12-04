# Data Model: Campañas con código y enlaces para anuncios (MKT-01)

Esquema `marketing` (PostgreSQL, Flyway). Coincide con `docs/02` §2.4 (`marketing.campaign`), que se ajusta con los campos nuevos de esta historia (`was_activated`, `status_reason`, `whatsapp_number_id`, `whatsapp_message`, `destination_url`, `created_by`, `deleted_at`). Las referencias a otros módulos son ids opacos sin clave foránea entre esquemas.

## Campaign (agregado raíz)

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid (v7) | PK |
| code | varchar(20) | Único (incluye eliminadas); `^[A-Z0-9-]{4,20}$`; fijo si `was_activated` (R2, R3) |
| name | varchar(120) | Obligatorio |
| objective | enum `GENERAR_LEADS`, `VENDER_PRODUCTO`, `SEPARACIONES`, `REMARKETING`, `MARCA` | Obligatorio |
| start_date | date | Obligatorio; zona America/Lima |
| end_date | date | Obligatorio; `end_date >= start_date` |
| channels | varchar[] de `WHATSAPP`, `MESSENGER`, `INSTAGRAM`, `META_LEAD_ADS`, `TIKTOK` | Al menos uno, sin repetidos |
| branch_ids | uuid[] | Al menos una; activas al agregarse (`BranchApi`) |
| product_ids | uuid[] | Opcional; validados con `CatalogApi` (R9) |
| category_ids | uuid[] | Opcional; validados con `CatalogApi` (R9) |
| budget | numeric(14,2) nullable | ≥ 0; moneda PEN |
| status | enum `BORRADOR`, `ACTIVA`, `PAUSADA`, `CERRADA` | Ver transiciones |
| status_reason | varchar(300) nullable | Obligatorio al pausar y cerrar |
| was_activated | boolean | `true` desde la primera activación |
| whatsapp_number_id | uuid nullable | Obligatorio si `channels` incluye `WHATSAPP` al activar |
| whatsapp_message | varchar(500) nullable | Debe contener `code` como palabra completa (sin distinguir mayúsculas); por defecto el de R6 |
| destination_url | varchar(2048) nullable | `https://` válida; URL por defecto del enlace con UTM (al pedir el enlace se puede indicar otra) |
| created_by | uuid | Usuario que creó (recibe el aviso de cierre automático) |
| created_at, updated_at | timestamptz | |
| deleted_at | timestamptz nullable | Borrado lógico, solo `BORRADOR` y `!was_activated` |
| version | bigint | Bloqueo optimista |

Índices: único `code`; `(status, end_date)` para el cierre automático; GIN sobre `branch_ids` y `channels` para los filtros; `name` con `pg_trgm` o `ILIKE` según el volumen (500 filas, SC-006).

### Transiciones

| Desde | Acción | Hacia | Permiso | Condiciones |
|---|---|---|---|---|
| — | crear | `BORRADOR` | `campaign:create` | Validaciones de FR-001 y FR-002 |
| `BORRADOR` | activar | `ACTIVA` | `campaign:edit` | `end_date >= hoy`; número de WhatsApp si hay canal WhatsApp; `was_activated = true` |
| `ACTIVA` | pausar | `PAUSADA` | `campaign:pause` | Motivo |
| `PAUSADA` | reactivar | `ACTIVA` | `campaign:pause` | `end_date >= hoy` |
| `ACTIVA`, `PAUSADA` | cerrar | `CERRADA` | `campaign:close` | Motivo |
| `ACTIVA`, `PAUSADA` | cierre automático | `CERRADA` | sistema | `end_date < hoy`; motivo "Fin de vigencia" |
| `BORRADOR` (`!was_activated`) | eliminar | (borrado lógico) | `campaign:delete` | — |

Editar (`campaign:edit`) está permitido en `BORRADOR`, `ACTIVA` y `PAUSADA`; el código solo en `BORRADOR` sin activación previa.

Repetir activar, pausar, reactivar o cerrar sobre una campaña que ya está en el estado destino no cambia nada: devuelve el estado actual, sin nueva versión ni evento (FR-003, R14).

## WhatsAppNumber

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid | PK |
| phone_e164 | varchar(16) | Único; `^\+[1-9][0-9]{7,14}$` |
| display_name | varchar(60) | "Tienda principal" |
| active | boolean | |

Solo lectura en esta historia (R7).

## Valores derivados (no se guardan)

- **Enlace de WhatsApp:** `https://wa.me/{phone sin +}?text={whatsapp_message codificado}`.
- **Parámetros UTM por canal:** según R8.
- **Enlace con UTM:** `destination_url` + parámetros UTM del canal (R8).

## Evento

`CampaignChanged` (outbox) → `audit` y `notifications`. Campos en [contracts/events.md](contracts/events.md).

## Permisos declarados en el catálogo de `marketing`

`campaign:view`, `campaign:create`, `campaign:edit`, `campaign:pause`, `campaign:close` (sensible: no, auditado), `campaign:delete`. Se agregan a la plantilla del perfil MARKETING (todos) y `campaign:view` al SUPERVISOR (docs/02 §3.2).
