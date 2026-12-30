# Data Model: Equipos de la app (CU-08, Parte A)

Esquema `identity`. UUIDv7, `timestamptz` en UTC. Nombres en inglés; estados en español, como en CU-19. Decisiones en [research.md](research.md).

## Tablas nuevas

### `identity.device_code`

Permiso para registrar un equipo. Una fila por código generado (FR-001, FR-002).

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid PK | Lo hereda el equipo que use el código (R5) |
| branch_id | uuid FK `branch` | Sucursal activa al generarlo |
| use | varchar(10) | `CAJA`, `DEPOSITO` o `CELULAR` |
| name / name_key | varchar(60) / varchar(60) | `name_key` sin tildes ni mayúsculas (`SearchKey`) |
| assigned_user_id | uuid? FK `app_user` | Obligatorio con `CELULAR` y vacío en los demás (`CHECK`). Persona activa con un perfil en esa sucursal |
| code_hash | bytea (32) | HMAC-SHA256; el código no se guarda |
| created_by / created_at | uuid / timestamptz | |
| expires_at | timestamptz | `created_at` + 15 minutos |
| used_at | timestamptz? | |
| cancelled_at / cancelled_by | timestamptz? / uuid? | A mano, o porque se generó otro |

- Únicos parciales, sobre los que no se usaron ni se anularon: `(branch_id, name_key)` y `(code_hash)`.
- `CHECK`: no puede estar usado y anulado a la vez.

### `identity.device`

El equipo registrado (FR-005 a FR-007).

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid PK | El de su código |
| branch_id, use, name, name_key, assigned_user_id | | Copiados del código; no cambian (Out of Scope) |
| model | varchar(80) | Lo informa el equipo; solo para mostrar |
| public_key | bytea (91) | P-256, formato SPKI |
| key_id | varchar(43) único | Huella: SHA-256 de `public_key` en base64url. Es el `k` de la firma |
| status | varchar(12) | `POR_APROBAR`, `ACTIVO`, `RECHAZADO` o `QUITADO` |
| created_by / code_created_at | uuid / timestamptz | Quién generó el código y cuándo |
| registered_at | timestamptz | Cuándo se usó el código |
| decided_by / decided_at | uuid? / timestamptz? | Quién aprobó o rechazó |
| removed_by / removed_at / removal_reason | uuid? / timestamptz? / varchar(300)? | Juntos y solo con `QUITADO` (`CHECK`) |
| last_seen_at | timestamptz? | Como mucho una escritura cada 5 minutos (R10) |

- Único parcial `(branch_id, name_key)` con estado `POR_APROBAR` o `ACTIVO`: un equipo rechazado o quitado libera su nombre.
- `CHECK`: `decided_*` vacío solo con `POR_APROBAR`.
- Índice `(branch_id, status, name_key)` para la lista, que siempre se pide por sucursales.
- Nunca se borra una fila (FR-014, RN-27).

### `identity.device_request`

Números de un solo uso ya vistos (R3).

| Campo | Tipo | Reglas |
|---|---|---|
| key_id + nonce | varchar(43) + bytea (16) | PK: el segundo intento con el mismo número no entra. Sin FK: quien usa un código todavía no es un equipo |
| received_at | timestamptz | Índice. Se borra a los 11 minutos |

Se guarda en su propia transacción, antes de atender la solicitud: si esta falla, el número sigue usado. Solo se guarda si la firma es buena; crear claves es gratis, y lo que puede crecer lo limitan el freno de Traefik (R6) y el borrado a los 11 minutos.

### `identity.device_session`

En qué equipo nació cada sesión de la app (R16).

| Campo | Tipo | Reglas |
|---|---|---|
| session_id | varchar(64) PK | El `sid` de Keycloak. El primer equipo que la usa se la queda |
| device_id | uuid FK | |
| user_id | uuid FK `app_user` | |
| started_at | timestamptz | Hora del ingreso. Se borra a las 24 horas: una sesión de la app dura 12 |

### `identity.device_code_attempt`

Freno a los códigos incorrectos (R6).

| Campo | Tipo | Reglas |
|---|---|---|
| source | varchar(43) PK | Huella de la clave, o `*` para el conteo de todos |
| failures | int | Seguidos por equipo; en `*`, los de la ventana |
| window_started_at | timestamptz | Solo cuenta para `*` |
| blocked_until | timestamptz? | |

Un código bueno borra la fila de ese equipo. Las filas sin cambios en 24 horas se borran.

## Cambios en lo que existe

| Dónde | Cambio |
|---|---|
| `identity.app_module`, `permission` | El catálogo suma «Dispositivos» (`devices`, Administración, orden 160, paquete Básico), con cuatro permisos delicados que de inicio solo tiene el Administrador: `device:view` (`VIEW`), `device:create` (`CREATE`), `device:approve` (`APPROVE`) y `device:revoke` (`OWN`, «Quitar equipos»). Los escribe el servidor al arrancar |
| `audit.audit_entry` | Sin cambios de tabla: nuevo tipo `DEVICE`. El historial guarda hasta 60 caracteres del aparato y 120 del nombre con su sucursal, y recorta lo que pase; el dato entero queda en `identity` |

Una migración, `V<fecha>__identity_devices.sql`, en la historia 1. No hay datos que convertir.

## Dominio

| Clase | Qué protege |
|---|---|
| `DeviceCode` | Vigente si no venció, no se usó y no se anuló. `use(key, model, now)` devuelve el `Device` |
| `CodeText` | Los 28 caracteres, la normalización (sin espacios ni guiones, en mayúsculas) y el azar |
| `Device` | Los pasos de estado: `approve`, `reject` y `remove` devuelven el equipo en su estado nuevo, o nada si ya se había decidido. El evento lo publica el caso de uso, porque el dominio no usa `identity/api` |
| `CodeBrake` | Cuántos códigos incorrectos van, de un equipo y de todos, y cuánto hay que esperar (R6) |
| `DeviceKey` | Clave P-256 válida, su huella y sus tres palabras |
| `SignedRequest` | El texto que se firma y su revisión |
| `DevicePresence` | «Sin conexión» si pasaron más de 24 horas |
| `DeviceAccess` | Quién puede entrar: recorta `EffectiveAccess` según el uso (R9) |

Sin Spring ni JPA: la firma usa solo `java.security`.

## Estados

```text
código:  VIGENTE ──usar──► (nace el equipo)
            ├──anular, o generar otro igual──► ANULADO
            └──15 min──► VENCIDO

equipo:  POR_APROBAR ──aprobar──► ACTIVO ──quitar + motivo──► QUITADO
              └──rechazar──► RECHAZADO
```

| Paso | Quién | Condición | Efecto |
|---|---|---|---|
| Generar código | `device:create` en la sucursal | Nombre libre; sucursal activa; dueña válida | Anula el vigente del mismo nombre. Evento `CODE_CREATED` |
| Anular código | `device:create` en la sucursal | Vigente | `CODE_CANCELLED` |
| Usar código | El equipo (`device:enroll`) | Vigente y sin freno | Nace `POR_APROBAR`. `REGISTERED` |
| Aprobar | `device:approve` en la sucursal | `POR_APROBAR` | `APPROVED` |
| Rechazar | `device:approve` en la sucursal | `POR_APROBAR` | `REJECTED` |
| Quitar | `device:revoke` en la sucursal | `ACTIVO`, con motivo | `REMOVED` |

- `RECHAZADO` y `QUITADO` son finales: para volver hace falta un código nuevo y otra clave.
- Dos decisiones a la vez: el cambio exige el estado anterior (`UPDATE … WHERE status = …`). La segunda recibe `409` con quién decidió y cuándo.
- «Activo» y «Sin conexión» son la misma fila `ACTIVO`; la web muestra `RECHAZADO` y `QUITADO` como «Sin acceso».
- La sucursal del equipo decide quién lo administra, también en un celular cuya dueña trabaja en varias.

## Concurrencia
- Generar un código bloquea la fila de la sucursal: dos personas no pueden reservar el mismo nombre a la vez, ni contra un equipo ni contra otro código.
- Usar un código lo bloquea (`FOR UPDATE`): de dos equipos simultáneos, uno se registra y el otro recibe «Ese código ya no sirve».
- El intento incorrecto se guarda aunque la respuesta sea un error.

## Limpieza
Un trabajo cada 10 minutos, en una sola réplica (ShedLock), borra las filas vencidas de `device_request`, `device_session` y `device_code_attempt`.

## En la app

| Qué | Dónde |
|---|---|
| Clave del equipo | Android Keystore, alias `equipo`. Se borra al perder el acceso |
| Registro (id, nombre, sucursal, uso, palabras, estado) | Archivo cifrado `equipo`, con `EncryptedFile` |

Cerrar la sesión o dejar que venza no toca ninguno de los dos (FR-011).
