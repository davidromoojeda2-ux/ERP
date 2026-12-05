# Contratos de sincronización y eventos para CU-17 (propuesta)

`contract-designer` los incorpora a `contracts/openapi/sync-api.yaml` y a `contracts/events/` antes de implementarlos (constitución II).

## Pull: recurso `branch_sellers`
Va dentro del pull incremental por `rowVersion` de la sucursal del dispositivo (diseño §4.4).

| Campo | Tipo | Nota |
|---|---|---|
| userId | uuid | |
| displayName | string | "Diego Ramos" |
| badgeQrId | string? | |
| hasPin | bool | false → "Sin PIN" (E34) |
| canAttribute | bool | Siempre true en el pull (si es false, no se envía); se deja explícito para auditar |
| activeShift | bool | Ordena primero a quienes tienen turno abierto |
| pinVerifier | string? | PHC Argon2id; el dispositivo lo cifra con Keystore al recibirlo (R3) |
| rowVersion | int64 | |
| deleted | bool | true al cesar, reasignar o perder `sale:attribute` → la app borra la fila (E23) |

## Push: operación `SALE_CREATED` (cambio)
Agrega `sellerAttestations[]` por vendedor:

```json
{
  "attestationId": "uuidv7",
  "userId": "uuid",
  "method": "PIN | QR_PIN | BIOMETRIC",
  "verifiedAt": "2027-04-28T15:42:10-05:00",
  "saleDraftHash": "base64url",
  "deviceId": "uuid",
  "sharePct": "50.00",
  "signature": "base64 ECDSA P-256 sobre el JSON canónico de los campos anteriores sin sharePct"
}
```

El servidor responde por operación:
- `APPLIED`: firma válida, constancia no usada, vendedor activo, asignado a la sucursal y con `sale:attribute` en `verifiedAt` (E21).
- `APPLIED_WITH_WARNINGS` con `warnings: [SELLER_ATTRIBUTION_CONFLICT]`: la venta queda registrada y la atribución va a la bandeja (E22).

## Push: operaciones nuevas
| Tipo | Payload | Efecto |
|---|---|---|
| `SELLER_PIN_ATTEMPT` | userId, result (`OK`/`FAILED`), at, deviceId | Auditoría y sincronización del bloqueo (E24). Sin PIN. |
| `SELLER_UNLOCK` | userId, supervisorAuthorization (constancia CU-09 firmada), at | Desbloqueo hecho sin conexión |

## Eventos de dominio (outbox de Spring Modulith)
| Evento | Emisor | Consumidores | Payload mínimo |
|---|---|---|---|
| `SellerVerified` | identity | audit | userId, deviceId, branchId, method, verifiedAt, offline |
| `SellerVerificationFailed` | identity | audit | userId, deviceId, branchId, reason (`PIN_INVALID`, `NOT_ELIGIBLE`, `LOCKED`), at |
| `SellerLocked` | identity | audit, notifications (push a los supervisores de la sucursal, FR-014) | userId, deviceId, branchId, at |
| `SellerUnlocked` | identity | audit | userId, deviceId, by (`SUPERVISOR`/`SELF_FULL_LOGIN`), supervisorId?, at |
| `DeviceSessionStarted` (nuevo si CU-08 no lo define) | identity, al aceptar `POST /devices/session` tras un inicio de sesión completo en Keycloak (UML 12) | identity (desbloqueo propio, E11), audit | userId, deviceId, branchId, at |
| `SaleConfirmed` (cambio) | sales | compensation y demás | por vendedor: employeeId, sharePct, authMethod, attributionStatus (`VALIDA`/`EN_CONFLICTO`) |

Ningún evento lleva el PIN, el hash ni la firma biométrica (SC-005).
