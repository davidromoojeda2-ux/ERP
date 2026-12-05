# Data Model: Autenticar al vendedor en cada venta (CU-17)

Claves UUIDv7, horas en `timestamptz` (se muestran en `America/Lima`). Decisiones en [research.md](research.md).

## Backend (PostgreSQL, un esquema por módulo)

### `identity.seller_credential` (existe en el diseño, `docs/02` v1.3 §2.4)
| Campo | Tipo | Regla |
|---|---|---|
| user_id | uuid PK | Colaborador con usuario |
| pin_hash | text | Formato PHC Argon2id (R2); nunca se expone por la API salvo como `pinVerifier` cifrado para la caja (R3) |
| badge_qr_id | text único, nullable | Fotocheck |
| rotated_at | timestamptz | Cambia al registrar o cambiar el PIN (otra historia) |
| global_locked_at | timestamptz null | Se fija al 8.º fallo en 24 h entre todas las cajas (FR-015, E35); bloquea en todas |
| global_unlocked_at | timestamptz null | Solo con `SELF_FULL_LOGIN` (E36); desde ahí cuentan solo los fallos nuevos |
| ~~failed_attempts, locked_until~~ | — | No van aquí: el contador por caja está en `seller_lockout` y los fallos del límite global, en `seller_pin_failure` |

### `identity.seller_lockout` (nueva)
| Campo | Tipo | Regla |
|---|---|---|
| user_id, device_id | PK compuesta | Un contador por vendedor y caja (supuesto 4) |
| failed_attempts | smallint | 0..5; un acierto lo vuelve a 0 (E9) |
| locked_at | timestamptz null | Se fija al quinto fallo seguido (E10) |
| unlocked_at, unlocked_by, unlock_reason | null | Supervisor (CU-09) o `SELF_FULL_LOGIN` (E11) |

Estados: `ABIERTO (0..4 fallos)` → al 5.º fallo → `BLOQUEADO` → desbloqueo → `ABIERTO (0)`.

### `identity.seller_pin_failure` (nueva, FR-015)
| Campo | Tipo | Regla |
|---|---|---|
| id | uuid PK | |
| user_id, device_id | uuid | Vendedor y caja del intento |
| failed_at | timestamptz | Hora del intento; sin conexión, la que trae `SELLER_PIN_ATTEMPT` (E37) |
| offline | boolean | Si llegó por sincronización |

Índice `(user_id, failed_at)`. Cuentan los fallos con `failed_at` posterior a `now() − 24 h` y a `seller_credential.global_unlocked_at`; con 8 se fija `global_locked_at` (E35). Un acierto no borra filas (FR-015). Se purgan a los 30 días; la auditoría guarda el registro permanente.

Bloqueo global: `SIN_BLOQUEO` → 8.º fallo en 24 h → `BLOQUEADO_EN_TODAS` → inicio de sesión completo del vendedor → `SIN_BLOQUEO` (E36). El desbloqueo de supervisor no lo levanta.

### `identity.seller_verification` (existe; cambia)
| Campo | Tipo | Regla |
|---|---|---|
| id | uuid PK | En línea: lo genera el servidor (`verificationId`). Sin conexión: el `attestationId` del dispositivo |
| user_id, branch_id, device_id | uuid | Ligada a vendedor, sucursal y caja (E15) |
| sale_draft_hash | text | Huella JCS + SHA-256 (R4) |
| method | enum `PIN`, `QR_PIN`, `BIOMETRIC` | |
| verified_at, expires_at | timestamptz | `expires_at = verified_at + 5 min` (E13) |
| offline | boolean | true si llegó como constancia sincronizada |
| device_signature | text null | Firma ECDSA de la constancia (R6) o de la biometría (R8) |
| used_by_sale_id | uuid null | Uso único: solo pasa de null a una venta (E14) |

Índices y restricciones: `UNIQUE (id)`, `CHECK (expires_at > verified_at)`, índice parcial `WHERE used_by_sale_id IS NULL` para el consumo.

### `identity.seller_biometric_key` (nueva, US6)
| Campo | Tipo | Regla |
|---|---|---|
| user_id, device_id | PK compuesta | Solo si `device.assigned_user_id = user_id` |
| public_key | text (SPKI base64) | Clave EC P-256 de Keystore |
| registered_at, revoked_at | timestamptz | Se revoca con el dispositivo o al cesar |

### `identity.device` (existe por RF-SEC-07; agrega campo)
- `assigned_user_id uuid null`: teléfono propio de un vendedor (habilita la biometría).

### `sales.sale_seller` (existe; cambia)
| Campo | Tipo | Regla |
|---|---|---|
| sale_id, employee_id | PK compuesta | |
| share_pct | numeric(5,2) | Suma por venta = 100.00 (FR-008, RN-17) |
| verification_id | uuid | La verificación consumida (en línea) o la constancia (sin conexión) |
| auth_method, verified_at, device_id | | Copia para la constancia de la venta (FR-009) |
| device_signature | text null | Solo sin conexión |
| attribution_status | enum `VALIDA`, `EN_CONFLICTO` (nuevo) | `EN_CONFLICTO` si la revalidación falló (R11) |

### `sync.conflict` (de CU-12; agrega tipo)
- `type = SELLER_ATTRIBUTION`, con `sale_id`, `employee_id`, `reason` (`FIRMA_INVALIDA`, `CONSTANCIA_USADA`, `VENDEDOR_INACTIVO`, `OTRA_SUCURSAL`, `SIN_PERMISO_ATRIBUCION`, `BLOQUEO_GLOBAL`).

### `audit.audit_entry` (existe)
- Acciones nuevas: `SELLER_VERIFIED`, `SELLER_PIN_FAILED`, `SELLER_LOCKED`, `SELLER_UNLOCKED`, `SELLER_NOT_ELIGIBLE`; `SELLER_LOCKED` y `SELLER_UNLOCKED` llevan el alcance (`DEVICE` o `GLOBAL`). Campos: usuario, método, caja, sucursal, venta o borrador, resultado. **Nunca el PIN** (FR-004, SC-005).

## App (Room + SQLCipher)

| Entidad | Campos | Regla |
|---|---|---|
| `BranchSellerEntity` | userId, displayName, badgeQrId, hasPin, canAttribute, activeShift, pinVerifierEnc, globallyLocked, rowVersion | Llega por el pull `branch_sellers` (R9). `pinVerifierEnc` cifrado con una clave AES de Keystore (R3). Se borra si el vendedor sale del pull (E23). Con `globallyLocked = true`, la caja no lo deja autenticarse (E37) |
| `SellerLockoutEntity` | userId, failedAttempts, lockedAt? | Contador local de esta caja (E24) |
| `SellerVerificationEntity` | id, userId, method, verifiedAt, expiresAt, saleDraftHash, offline, signature? | Vive solo mientras dura el cobro. Se borra al cancelar o volver al carrito (E30), al cambiar la huella (E12) o al caducar |
| `PendingOperation` (existe) | tipos nuevos `SALE_CREATED` con `sellerAttestations[]`, `SELLER_PIN_ATTEMPT`, `SELLER_UNLOCK` | Idempotencia UUIDv7 (RN-10) |

## Reglas de validación (de la spec)
- Sin una verificación vigente y no usada por cada vendedor de `sellers[]`, la venta no se confirma (FR-001, E5).
- La huella del carrito debe coincidir con la que recalcula el servidor (FR-005, E12).
- La verificación vale 5 minutos y en una sola caja (E13, E15).
- El reparto entre vendedores suma 100 % y cada uno debe tener `share_pct > 0` (E18).
- Elegibilidad del vendedor (activo, sucursal, `sale:attribute`) antes de comparar el PIN (FR-013, R10).
- Bloqueo por caja con 5 fallos seguidos (FR-006) y en todas con 8 fallos en 24 h (FR-015); un vendedor bloqueado en todas no se verifica ni en línea ni sin conexión (E35, E37).
- La biometría solo se acepta si `device.assigned_user_id` es el vendedor (E25, E26).
