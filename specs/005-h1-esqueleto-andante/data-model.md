# Data Model: Esqueleto andante (H1)

Esquema `identity` en PostgreSQL (ADR-009). Instantes en `timestamptz`.

## `identity.app_user`

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid | PK |
| keycloak_sub | uuid | `sub` de Keycloak; único y obligatorio |
| display_name | varchar(120) | Obligatorio, no vacío |
| status | varchar(10) | `ACTIVO` o `INACTIVO` (`CHECK`) |
| created_at, updated_at | timestamptz | Obligatorios |
| version | bigint | Bloqueo optimista |

El ERP no guarda la contraseña. Un usuario `INACTIVO` no recibe ningún dato (FR-009).

## `identity.branch`

| Campo | Tipo | Reglas |
|---|---|---|
| id | uuid | PK |
| name | varchar(80) | Obligatorio; único sin distinguir mayúsculas |
| status | varchar(10) | `ACTIVO` o `INACTIVO` (`CHECK`) |
| created_at, updated_at | timestamptz | Obligatorios |
| version | bigint | Bloqueo optimista |

## `identity.user_branch`

| Campo | Tipo | Reglas |
|---|---|---|
| user_id | uuid | PK con `branch_id`; FK a `app_user` |
| branch_id | uuid | FK a `branch`; con índice |
| assigned_at | timestamptz | Obligatorio |

La reemplaza `identity.user_profile` en el Sprint 3 (research R2).

## Lectura `MyProfile`

`userId`, `displayName` y las sucursales activas del usuario, ordenadas por nombre. Puede venir sin sucursales (H1-E6). Si el usuario no existe o está `INACTIVO`, responde `NO_ACCESS`.

## Sesión web (MongoDB)

Principal propio con `sub`, más `id_token` para el cierre. Vence a los 30 min sin uso. Sin tokens de acceso ni de renovación.

## App (Room con SQLCipher)

| Entidad | Campos | Reglas |
|---|---|---|
| `ProfileEntity` | sub (PK), userId, displayName, updatedAt | Una sola fila |
| `BranchEntity` | id (PK), name | Se reemplazan todas en cada actualización |

Fuera de Room, cifrados con Keystore: tokens, clave de la base y marcas de la sesión (`loginAt`, `elapsedAtLogin`, `bootCount`, `lastSeenAt`; research R10).

| Qué pasa en la app | Datos guardados | Siguiente paso |
|---|---|---|
| Cierra sesión, con o sin red | Se borran | Ingresar |
| Recibe `NO_ACCESS` | Se borran | Aviso sin acceso |
| Pasan 12 h, el reloj retrocede más de 5 min o Keycloak rechaza la renovación | Se ocultan | Ingresar; si entra otra persona, se borran antes de mostrar nada |

## Datos de ejemplo (`db/seed/h1`)

Identificadores fijos: `01940000-0000-7000-8000-000000000` más el final de la tabla. H1-03 y H1-05 los toman de aquí.

| Usuario | Estado | Sucursales | `id` | `keycloak_sub` |
|---|---|---|---|---|
| Ana Torres | ACTIVO | Miraflores, San Isidro | `001` | `201` |
| Luis Rojas | ACTIVO | Miraflores | `002` | `202` |
| Rocío Salinas | ACTIVO | ninguna | `003` | `203` |
| Pedro Díaz | INACTIVO | Miraflores | `004` | `204` |
| Cuenta solo en Keycloak | – | – | – | `205` |

| Sucursal | `id` |
|---|---|
| Miraflores | `101` |
| San Isidro | `102` |
| Surco | `103` |

Las tres están activas y Surco no es de nadie. Las pruebas crean aparte una sucursal `INACTIVO`.
