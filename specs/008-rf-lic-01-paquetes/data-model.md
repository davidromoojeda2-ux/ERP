# Data Model: Acceso según los paquetes contratados

## PackageCode (lista en el código)
| Código | Paquete |
|---|---|
| `BASIC` | Básico; siempre contratado |
| `PURCHASING` | Compras |
| `WARRANTY_SERVICE` | Garantías y taller |
| `FINANCE_PAYROLL` | Finanzas y remuneraciones |
| `MARKETING` | Marketing |
| `REPORTS` | Reportes |

## app_module (columnas nuevas)
| Campo | Tipo | Regla |
|---|---|---|
| `app_module.package_code` | `varchar(30)` | Obligatorio. Los módulos existentes (Usuarios y Perfiles) quedan en `BASIC` |
| `app_module.available` | `boolean` | Obligatorio. Verdadero si su paquete está contratado. Lo escribe solo la sincronización del arranque. Por defecto, falso |
| `app_module.limits` | `varchar(20)[]` | Límites que se fijan en el módulo. Vacío por defecto |

`AppModuleDefinition` recibe un `PackageCode` obligatorio: sin él, el módulo no compila.

## Vistas
- **`v_permission`** (nueva): permisos con `retired_at` vacío, de módulos con `retired_at` vacío y `available` verdadero, con los datos de su módulo.
- **`v_profile_limit`** (nueva; desde CU-19 historia 2, solo los que están en `v_module_limit`): límites de los perfiles, sin los de un módulo no contratado. Se leen así al decidir; al editar un perfil se conserva lo guardado.
- **`v_module_limit`** (nueva, con CU-19 historia 2): límites que se fijan en cada módulo vigente y contratado. De aquí salen los del catálogo y los que se ven en un perfil.
- **`v_user_access`** (cambia): usa `v_permission` en lugar de la tabla `permission`.

## Lo que no cambia
`profile_permission`, `profile_limit` y `user_profile` conservan lo asignado aunque el módulo no esté disponible.

## Cambios de disponibilidad
| De | A | Efecto |
|---|---|---|
| Disponible | No disponible | Desaparece para todos; nada se borra |
| No disponible | Disponible | Cada perfil recupera lo que tenía; se revisa quién necesita el código del celular |
| Módulo nuevo sin contratar | — | Los perfiles iniciales reciben sus permisos de fábrica, sin efecto hasta contratarlo |
