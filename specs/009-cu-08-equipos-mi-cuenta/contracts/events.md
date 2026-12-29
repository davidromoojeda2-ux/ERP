# Evento y API pública de `identity` para los equipos (propuesta)

`contract-designer` incorpora el evento a `contracts/events/device-changed.json` antes de implementarlo (constitución II). Se publica con el registro de Spring Modulith, en la transacción del cambio; quien lo recibe no lo repite, por `eventId`.

## `DeviceChanged` (`identity` → `audit`)

| Campo | Tipo | Nota |
|---|---|---|
| eventId, occurredAt, reason, changes | | Los comunes de CU-19. `reason` solo con `REMOVED` |
| actor | `{ userId?, name, channel, client? }` | Con `REGISTERED` no hay persona: `name` es «Equipo por registrar», `channel` es `APP` y `client` es el modelo |
| deviceId | uuid | El mismo desde que se genera el código (R5) |
| deviceName | string | Nombre y sucursal: «Caja 3, Centro» |
| branchId | uuid | |
| kind | enum | `CODE_CREATED`, `CODE_CANCELLED`, `REGISTERED`, `APPROVED`, `REJECTED`, `REMOVED` |

- `audit` lo guarda con tipo `DEVICE` y acción `device.code_created`, `device.approved`, etc.
- Generar otro código para el mismo nombre publica `CODE_CANCELLED` del anterior y `CODE_CREATED` del nuevo.
- **Nunca lleva** el código, su resumen, la clave pública ni las tres palabras.
- CU-17 podrá escucharlo para revocar la clave de biometría del equipo quitado (`specs/001`, `data-model.md`).

## `identity.api`

| Elemento | Para qué |
|---|---|
| `DeviceGate.verify(SignedCall)` | `channels` entrega lo que recibió y obtiene el equipo o el código de rechazo de R8 |
| `DeviceGate.claimSession(sid, equipo, persona)` | Une la sesión con el equipo, o dice que ya es de otro (R16) |
| `AppDevice` | Equipo de la solicitud: id, nombre, sucursal, uso y dueña. `channels` lo pone en la autenticación, y CU-17 lo leerá de ahí |
| `IdentityPermissions.DEVICE_*` | `device:view`, `device:create`, `device:approve`, `device:revoke` y `device:enroll` (R4) |

## `audit.api`

`DeniedAttempt.entityType` suma `DEVICE`, y su `client` pasa de «App» al nombre del equipo (FR-012, E18).
