# Data Model: Usuarios, perfiles y permisos (CU-19)

Esquema `identity`, salvo donde se indica. UUIDv7, `timestamptz` en UTC. Nombres en inglés; estados en español, como en H1.

## Tablas

### `identity.app_user` (existe; se amplía)

| Campo | Tipo | Reglas |
|---|---|---|
| username | varchar(30) | Obligatorio, en minúsculas, único; `^[a-z0-9.-]{3,30}$`; no cambia (FR-015) |
| display_name | varchar(120) | Ya existe. El contrato acepta 80 al crear o corregir |
| email | varchar(254)? | Opcional; se puede repetir (R12) |
| status | `ACTIVO/INACTIVO` | Ya existe. El bloqueo no es un estado: lo lleva Keycloak (R15) |
| search_key | varchar(160) | Nombre y usuario sin tildes ni mayúsculas |
| phone_connected_at | timestamptz? | Cuándo se creó la credencial del celular en Keycloak; se lee al entrar (R10) y se vacía al quitarlo |
| last_login_at | timestamptz? | Último ingreso, web o app |
| sessions_valid_from | timestamptz? | Un ingreso anterior ya no vale (R14) |
| delegation_notice | boolean | Debe leer el aviso de su designación (FR-035) |
| creation_key / creation_hash | uuid? / char(64)? | Idempotencia al crear (R12); clave única |
| updated_by / updated_at / version | uuid? / timestamptz / bigint | `version` sube con los datos, las asignaciones, la designación o el estado |

### `identity.app_module` y `identity.permission` (las llena el código, R4)

| Tabla | Campos |
|---|---|
| `app_module` | code (PK), name, menu_group?, menu_order, retired_at? |
| `permission` | code (PK, `recurso:acción`), module_code (FK), action (`VIEW/CREATE/EDIT/DELETE/VOID/APPROVE/EXPORT/PRINT/OWN`), label, position, sensitive, administrator_only, retired_at? |

Índice `permission (module_code, position)`.

### `identity.profile`

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid | |
| code | varchar(20)? | Solo en los doce iniciales; único; no cambia |
| name / name_key | varchar(60) / varchar(60) | `name_key` único, sin tildes ni mayúsculas (FR-007) |
| status | `ACTIVO/INACTIVO` | `code = 'ADMIN'` nunca queda inactivo (`CHECK`) |
| created_by / updated_by / updated_at / version | uuid? / uuid? / timestamptz / bigint | Vacío: lo hizo el sistema |

### `identity.profile_permission`, `identity.profile_limit`

| Tabla | Campos | Reglas |
|---|---|---|
| `profile_permission` | profile_id + permission_code (PK) | Con cualquier acción de un módulo está también su `VIEW` (RN-24) |
| `profile_limit` | profile_id + limit_type (PK), value | `DISCOUNT_PCT` 0 a 100; `VOID_AMOUNT`, `RETURN_AMOUNT`, `PO_APPROVAL_AMOUNT` 0 a 999 999; enteros. Sin fila vale 0 |

Índice `profile_permission (permission_code)`. Puede guardar permisos retirados: quien lea o cambie un perfil usa solo los que tienen `retired_at` vacío.

### `identity.user_profile` (reemplaza a `user_branch`)

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid | |
| user_id, profile_id | uuid | |
| branch_id | uuid? | Vacío solo con el perfil Administrador: vale en todas (FR-018). Lo exige un disparador |
| assigned_by, assigned_at | uuid?, timestamptz | |

Único `(user_id, profile_id, branch_id) NULLS NOT DISTINCT`. Índices `(profile_id)` y `(branch_id, user_id)`.

### `identity.profile_delegation` (designación)

| Campo | Tipo | Reglas |
|---|---|---|
| user_id + branch_id + permission_code | PK | Permiso entre `profile:view`, `profile:create`, `profile:edit`, `profile:deactivate` y `profile:assign`; `profile:view` va siempre |
| delegated_by, delegated_at | uuid, timestamptz | |

Se borra al quitar la designación o al dar de baja; lo ocurrido queda en el registro.

### `identity.temporary_password`

| Campo | Tipo | Reglas |
|---|---|---|
| user_id | uuid (PK) | Una por persona; darle otra reemplaza la fila |
| issued_at, expires_at | timestamptz | `expires_at` = emisión + 24 h. La contraseña no se guarda |

### `audit.audit_entry`

| Campo | Tipo | Reglas |
|---|---|---|
| seq | bigint (PK) | Sin saltos |
| event_id | uuid | Único: un evento entregado dos veces deja una fila |
| at | timestamptz | Cuándo ocurrió |
| actor_id, actor_name | uuid?, varchar(120) | El nombre de ese momento; «Sistema» o «Equipo técnico» sin id |
| channel, client | varchar(10), varchar(60) | `WEB/APP/SYSTEM`; «Chrome en Windows» |
| action | varchar(60) | `profile.updated`, `user.deactivated`… |
| entity_type, entity_id, entity_label | varchar(20)?, uuid?, varchar(120)? | `PROFILE`, `USER`. Vacíos solo en un intento rechazado que no apuntaba a nadie |
| outcome | `DONE/DENIED` | |
| detail | text | JSON con antes, después y `code` del rechazo; es el texto que entra al HMAC |
| reason | varchar(300)? | |
| key_id, prev_hash, hash | smallint, char(64), char(64) | HMAC-SHA256 de todos los campos y `prev_hash` (R8) |

Índice `(entity_type, entity_id, at DESC, seq DESC)`: el historial va por la hora del cambio, porque `seq` es el orden de llegada y un evento repetido llega tarde. Disparador que rechaza `UPDATE`, `DELETE` y `TRUNCATE`. Se conserva 5 años como mínimo: nada la borra.

### `audit.audit_head`
Una sola fila: `seq` y `hash` de la última entrada, y `seal`, su HMAC con la misma clave (vacío solo si no hay entradas). Se bloquea al agregar. Sin el sello, quien borre el final podría corregir esta fila y no se notaría. No se puede borrar.

Si alguien repone una copia antigua de las dos tablas, la cadena sigue siendo válida: por eso la revisión de cada noche deja el número de entradas en los registros del servidor, fuera de la base.

### Esquema `platform`
`event_publication` (registro de Spring Modulith) y `shedlock` (R9).

## Datos iniciales
Doce perfiles con su `code` y sus límites. Los permisos no van en la migración: los da el catálogo al arrancar (R4).

| Perfil | Descuento | Anulación | Devolución | Órdenes de compra |
|---|---|---|---|---|
| Gerente | 30 % | 20 000 | 20 000 | 50 000 |
| Supervisor | 15 % | 3 000 | 3 000 | 0 |
| Cajero | 5 % | 0 | 0 | 0 |
| Comprador | 0 | 0 | 0 | 5 000 |
| Los demás | 0 | 0 | 0 | 0 |

Son los del prototipo aprobado; el Administrador los cambia cuando quiera.

## Agregados e invariantes

| Agregado | Contiene | Invariantes |
|---|---|---|
| `Profile` | permisos, límites, estado | Nombre único; `VIEW` antes que el resto; solo permisos vigentes; `administrator_only` solo en Administrador; los iniciales no se eliminan |
| `UserAccount` | datos, estado, asignaciones, designación, vencimiento de la temporal | Sin sucursal solo con Administrador; no se asigna un perfil inactivo; al darla de baja pierde la designación y sus sesiones |

Las reglas que miran más de un agregado están en las políticas de research R7 y corren bajo el bloqueo de R6.

**Valores derivados, nunca guardados:**
- `requiresCode(persona)`: algún perfil activo o la designación le da un permiso sensible.
- `sucursales(persona)`: las de sus perfiles activos; todas las activas si es Administradora.
- Nivel de un módulo: «Sin acceso», «Solo ver», «Todo» o «A medida», según sus permisos.

## Estados de una cuenta

| De | A | Quién | Efecto |
|---|---|---|---|
| — | Activa | `user:create` + `profile:assign` | Contraseña temporal de 24 h |
| Activa | Bloqueada (Keycloak) | 5 fallos seguidos | 15 minutos sin entrar; las sesiones abiertas siguen |
| Bloqueada | Activa | Pasa el tiempo, o `user:edit` | |
| Activa | De baja | `user:deactivate`, con motivo | Cierra sesiones, quita la designación, conserva perfiles e historial |
| De baja | Activa | `user:deactivate` | Contraseña temporal nueva; perfiles activos; sin designación |

## Vistas y consultas
- `identity.v_module_limit` y `identity.v_menu_opening`: los límites que se fijan en cada módulo y el módulo del menú que abre cada permiso, solo de lo vigente y contratado. `profile:assign` también abre Usuarios (research R4).
- `identity.v_user_access`: persona, sucursal, permiso, sensible. Dice lo mismo que el contexto, que suma en `EffectiveAccess` (RN-23) porque también necesita los límites; `AccessDecisionIT` compara los dos. Las designaciones solo las suma la vista hasta T081. La usan la lista de usuarios, `requiresCode` y los avisos por permiso de otros módulos por `IdentityApi`.
- `identity.v_sensitive_person`: personas con algún acceso delicado asignado, aunque hoy no abra nada (perfil apagado, módulo no contratado, sucursal cerrada). Decide solo quién maneja su cuenta (FR-028).
- Lista de usuarios: bloqueados (ids de R15), luego quien debe conectar su celular, luego el resto por nombre y al final las bajas (FR-019).
