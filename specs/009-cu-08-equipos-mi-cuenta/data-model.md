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

---

# Parte B sin correo: Mi cuenta y avisos

Mismo esquema y mismas reglas. Dos migraciones: `V<fecha>__identity_own_account.sql` (historia 5) y `V<fecha>__identity_known_clients.sql` (historia 7). No hay datos que convertir. Ninguna tabla guarda contraseñas, códigos ni tokens.

## Historia 5

### `identity.app_user` (cambia)

| Campo | Tipo | Reglas |
|---|---|---|
| kept_session_id | varchar(64)? | `sid` que sigue valiendo aunque ingresó antes de `sessions_valid_from` (R20). Todo corte que no sea un cambio propio lo deja vacío. `CHECK`: solo si hay `sessions_valid_from` |
| code_off_at | timestamptz? | Cuándo apagó el código por última vez (R23). Un ingreso anterior ya no cuenta como hecho con él, aunque después conecte otro celular |

### `identity.account_change`

Cambios de contraseña o celular que hizo la propia persona, para aplicarlos una sola vez (R19).

| Campo | Tipo | Reglas |
|---|---|---|
| event_id | uuid PK | El del evento de Keycloak |
| user_id | uuid FK `app_user` | |
| kind | varchar(10) | `PASSWORD` o `PHONE` |
| occurred_at | timestamptz | La del evento, con milisegundos |
| session_id | varchar(64)? | `sid` que hizo el cambio |
| result | varchar(16) | `PASSWORD_CHANGED`, `PHONE_CONNECTED`, `PHONE_CHANGED` o `PHONE_DISCARDED`. Se decide al insertar y no cambia |
| credentials_to_remove | uuid[] | Celulares que hay que borrar en Keycloak; vacío si ninguno. Uno que ya no existe cuenta como borrado |
| applied_at | timestamptz? | Vacío mientras falte borrarlos: el trabajo lo reintenta |

Se borra a las 48 horas de aplicado; el historial queda en `audit`.

### `identity.phone_change`

Permiso para conectar un celular, al encender o al cambiar (R22). Se borra al usarlo y con cualquier corte ajeno.

| Campo | Tipo | Reglas |
|---|---|---|
| user_id | uuid PK, FK `app_user` | Uno por persona; pedirlo otra vez lo reemplaza |
| session_id | varchar(64) | Solo vale para el cambio hecho desde esa sesión |
| granted_at / expires_at | timestamptz | `granted_at` + 10 minutos. Se comparan con la hora del evento |

### `identity.code_check`

Tope de comprobaciones de código (R21).

| Campo | Tipo | Reglas |
|---|---|---|
| user_id | uuid PK, FK `app_user` | |
| checks | smallint | Buenas y malas en la ventana; máximo 5 |
| window_started_at | timestamptz | La ventana dura 15 minutos |

## Historia 7

### `identity.known_client`

Navegadores y equipos que cada persona ya usó (R25).

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid PK | La sesión web lo guarda para saber con cuál entró |
| user_id | uuid FK `app_user` | |
| browser_hash | bytea (32)? | SHA-256 de la cookie |
| device_id | uuid? FK `device` | `CHECK`: uno de los dos, nunca ambos |
| name | varchar(120) | «Chrome en Windows» o «Caja 1, Centro» |
| first_login_at / last_login_at | timestamptz | |

Únicos parciales `(user_id, browser_hash)` y `(user_id, device_id)`. Se borra tras 400 días sin uso.

### `identity.new_client_notice`

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK `app_user` | Índice `(user_id, expires_at)` |
| known_client_id | uuid? FK `known_client`, vacío si se borra | |
| channel / client_name | varchar(3) / varchar(120) | `WEB` o `APP`; copia del nombre |
| occurred_at / expires_at | timestamptz | `occurred_at` + 30 días |
| rejected_at / rejected_client_id | timestamptz? / uuid? | «No fui yo» y desde qué equipo conocido, a la espera del cambio de contraseña. Juntos (`CHECK`) |

La fila se borra al responder o al vencer; quién respondió y desde dónde queda en `audit`.

### `identity.closed_session`

Sesiones de la app cerradas por su dueña (R24).

| Campo | Tipo | Reglas |
|---|---|---|
| session_id | varchar(64) PK | El `sid`. Se revisa antes de reclamar la sesión en `device_session` |
| user_id | uuid FK `app_user` | |
| closed_at | timestamptz | Se borra a las 24 horas |

### Sesión web (MongoDB)

Suma `sid` y `account_step_at`, cuándo abrió la página de ingreso para un cambio (historia 5), y `known_client` (historia 7). Una sesión anterior sin ellos sigue sirviendo, pero no se conserva tras un cambio propio ni puede responder avisos.

## Dominio

| Clase | Qué protege |
|---|---|
| `SessionCutoff` | Una sesión vale si ingresó desde el corte o es la conservada; un cambio atrasado no retrocede el corte (R20) |
| `PhoneChange` | Permiso de un solo uso, de esa sesión y vigente en la hora del evento; decide qué celular queda (R22) |
| `NewClientNotice` | Quién puede responder: un equipo usado antes y sin aviso propio pendiente (R26) |

## Estados

```text
celular:  SIN CELULAR ──encender, con permiso──► CONECTADO ──código bueno, si no es obligado──► SIN CELULAR
                                       └─ código bueno ─► CAMBIO EN CURSO (10 min) ──conecta otro──► CONECTADO
                                                              └── cancela o vence ──► CONECTADO, el mismo

aviso:    PENDIENTE ──«Sí, fui yo»──► quitado
             ├──«No fui yo»──► RECHAZADO ──cambia la contraseña──► quitado, y el equipo se olvida
             │                     └── cancela, o pasan 15 min ──► PENDIENTE
             └──30 días──► quitado
```

## Concurrencia
- El regreso a Mi cuenta y el trabajo de 20 segundos pueden leer el mismo evento: gana el primero que inserta en `account_change`. Los de una persona se aplican del más antiguo al más nuevo, con su fila bloqueada.
- Una transacción guarda la decisión y el corte, gasta el permiso y publica el evento. Después se borran en Keycloak los celulares anotados. Si falla, `applied_at` queda vacío y se reintenta solo ese borrado.
- Si el Administrador cerró las sesiones entre el cambio y su aplicación, manda su corte y no se conserva ninguna.
- Si alguien ingresa mientras hay un cambio en curso, no se borra ningún celular (R22).

## Limpieza
Un trabajo diario, en una sola réplica, borra lo vencido de `account_change`, `phone_change`, `code_check`, `closed_session`, `known_client` y `new_client_notice`.
