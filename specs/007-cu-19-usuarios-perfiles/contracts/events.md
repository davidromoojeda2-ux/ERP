# Eventos y API pública de `identity` y `audit` (propuesta)

`contract-designer` los incorpora a `contracts/events/` antes de implementarlos (constitución II). Se publican con el registro de Spring Modulith en la transacción del cambio; los consumidores son idempotentes por `eventId`. Ninguno lleva contraseñas, códigos ni claves.

## Campos comunes

| Campo | Tipo | Nota |
|---|---|---|
| eventId | uuid (v7) | |
| occurredAt | timestamp (UTC) | |
| actor | `{ userId?, name, channel, client? }` | `channel`: `WEB`, `APP` o `SYSTEM`. Sin `userId` si lo hizo el sistema o el equipo técnico |
| reason | string? | Hasta 300 caracteres; obligatorio donde lo pide FR-036 |
| changes | array `{ field, before?, after? }` | Solo lo que cambió, con nombres legibles de ese momento |

## `ProfileChanged` (`identity` → `audit`, `sync` desde el Sprint 8)

| Campo | Tipo | Nota |
|---|---|---|
| profileId, profileName | uuid, string | |
| kind | enum `CREATED`, `UPDATED`, `DEACTIVATED`, `ACTIVATED`, `CATALOG` | `CATALOG`: llegó o se retiró un módulo (research R4) |

`identity` también lo escucha: si cambia quién necesita código, ajusta el grupo en Keycloak.

## `UserProfilesChanged` (`identity` → `audit`, `sync` desde el Sprint 8)

| Campo | Tipo | Nota |
|---|---|---|
| userId, userName | uuid, string | |
| kind | enum `ASSIGNMENTS`, `DELEGATED`, `DELEGATION_REVOKED` | |

`identity` también lo escucha, para el grupo en Keycloak.

## `UserAccountChanged` (`identity` → `audit`)

| Campo | Tipo | Nota |
|---|---|---|
| userId, userName | uuid, string | |
| kind | enum `CREATED`, `DATA`, `TEMPORARY_PASSWORD`, `PHONE_REMOVED`, `UNLOCKED`, `SESSIONS_CLOSED`, `DEACTIVATED`, `REACTIVATED`, `RECOVERED` | `RECOVERED`: lo hizo el equipo técnico (research R18) |

`identity` también lo escucha, para poner la cuenta nueva o reactivada en el grupo del código, y para desactivar la cuenta y cerrar sus sesiones en Keycloak.

## `identity.api`

| Elemento | Para qué |
|---|---|
| `AuthorizationContext`, `BranchGrants` | Lo que puede hacer quien actúa, por sucursal; `branchesWith(permiso)` para filtrar listas |
| `AppModuleDefinition`, `PermissionDefinition`, `LimitType`, `InitialProfile` | Con esto cada módulo declara su entrada de menú, sus permisos y sus límites |
| `IdentityApi.usersWith(permiso, sucursal)` | Destinatarios de avisos de otros módulos |
| `IdentityApi.requireVisibleUser(id)` / `requireVisibleProfile(id)` | El historial de `audit` respeta lo que la persona puede ver |
| `LoginFacts` | Lo que `channels` sabe del ingreso: cuenta, hora, si hubo código y navegador |
| `RegisterLogin`, `SessionValidity` | `channels` avisa un ingreso y pregunta si una sesión sigue valiendo (research R14) |
| `OpenSessions` | Interfaz que `channels` implementa con las sesiones web |

## `audit.api`

| Elemento | Para qué |
|---|---|
| `AuditApi.recordDenied(acción, entidad?, code)` | Lo llama el manejador común de errores con cada 403 (FR-037) |
