# Data Model: Entorno local (H1-01)

Sin tablas del ERP: las crea Flyway desde H1-04 (FR-012).

## Servicios

| Servicio | Dirección | Bases | Usuarios | Volúmenes |
|---|---|---|---|---|
| `postgres` | `127.0.0.1:15432` | `techstore`, `keycloak` | `postgres` (administrador), `techstore`, `keycloak` | `postgres-data` |
| `keycloak` | `http://localhost:18080` | usa `keycloak` | `admin` (administrador local) | – |
| `mongo` | `127.0.0.1:27117` | `techstore` | `admin` (administrador), `techstore` | `mongo-data`, `mongo-config` |

Proyecto de Compose: `techstore-local`. Detener e iniciar conserva los volúmenes; borrar los datos quita solo los de ese proyecto.

## Archivo `infra/compose/.env`

| Variable | Contenido |
|---|---|
| `TECHSTORE_PG_ADMIN_PASSWORD`, `TECHSTORE_PG_ERP_PASSWORD`, `TECHSTORE_PG_KEYCLOAK_PASSWORD` | Generadas, distintas entre sí |
| `TECHSTORE_MONGO_ADMIN_PASSWORD`, `TECHSTORE_MONGO_ERP_PASSWORD` | Generadas, distintas entre sí |
| `TECHSTORE_KEYCLOAK_ADMIN_PASSWORD` | Generada |
| `TECHSTORE_PG_PORT`, `TECHSTORE_KEYCLOAK_PORT`, `TECHSTORE_MONGO_PORT` | 15432, 18080 y 27117; se pueden cambiar |

| Archivo | Volúmenes | Al iniciar |
|---|---|---|
| No | No | Genera contraseñas y crea los datos |
| Sí | Sí | Usa lo que hay |
| Sí | No | Usa las mismas contraseñas y crea los datos |
| No | Sí | Se detiene y explica (H1-01-E9) |
