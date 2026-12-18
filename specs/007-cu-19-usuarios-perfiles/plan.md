# Implementation Plan: Usuarios, perfiles y permisos (CU-19, Sprint 3)

**Branch**: `feat/cu-19-plan` (este plan); una rama `feat/cu-19-<parte>` por PR | **Date**: 2026-12-16 | **Spec**: [spec.md](spec.md) | **Aprobado**: 2026-12-16 por la persona responsable del proyecto

**Input**: Feature specification from `specs/007-cu-19-usuarios-perfiles/spec.md` (aprobada el 2026-12-16 con los prototipos `web-perfiles.html`, `web-usuarios.html` y `web-acceso.html`)

## Summary

El Administrador decide quién entra a qué, sin llamar a un técnico, y queda escrito quién dio cada acceso.
- **Backend (`identity`):** usuarios, perfiles, asignaciones por sucursal y designaciones. Arma en cada solicitud lo que la persona puede hacer, leyendo PostgreSQL, y aplica las salvaguardas (RN-23 a RN-28).
- **Backend (`audit`, módulo nuevo):** escucha los cambios, guarda un registro que no se puede alterar y sirve el historial.
- **Keycloak:** código del celular, bloqueo de 15 minutos y contraseñas temporales. `identity` administra las cuentas con un cliente de servicio de permisos mínimos.
- **Web:** menú y botones según permisos, Usuarios, Perfiles y permisos, y las páginas de ingreso que faltan.
- **App:** el servidor aplica las mismas reglas a sus solicitudes. La app no cambia en esta parte.

Decisiones en [research.md](research.md).

## Technical Context

**Language/Version**: Java 25 y Spring Boot 4.2.0 con Maven (ADR-023); TypeScript con Angular 22.3; Keycloak 26.8.2.

**Primary Dependencies**: ya están Spring Security (`oauth2Login`, Resource Server), Spring Session MongoDB, Spring Data JPA, Flyway, Lombok y Spring Modulith 2.2.0. Nuevas en el backend: `spring-modulith-starter-jdbc` (entrega asegurada de eventos) y ShedLock con JDBC (trabajos en una sola réplica). Nueva en la web: Angular CDK, solo dentro de `ui` (ADR-020). Keycloak se llama con el `RestClient` de Spring, sin su librería de administración.

**Storage**: PostgreSQL. `identity`: amplía `app_user`, crea 8 tablas y 1 vista y elimina `user_branch`. `audit`: 2 tablas. `platform`: 2 tablas técnicas. MongoDB: las sesiones web de H1, con tres datos más. Ver [data-model.md](data-model.md).

**Testing**: JUnit 5, AssertJ, Testcontainers (PostgreSQL, MongoDB y Keycloak con el realm del repositorio), Spring Modulith (`verify()`, `Scenario`), ArchUnit (permiso declarado en cada puerto de entrada), contrato contra el OpenAPI, concurrencia y rendimiento con `@Tag("perf")`. Web: Vitest y Storybook. Navegador: Playwright para Python (`tests/e2e`), con los códigos del celular calculados en la prueba. Cada prueba lleva su ID `CU-19-E<n>`; en Java, `CU19_E<n>_…`. Los módulos que todavía no existen se prueban con módulos de ejemplo, solo en `src/test`.

**Target Platform**: servidor Linux con Docker, dos réplicas (ADR-015); navegadores de RNF-14.

**Project Type**: aplicación web + API (monolito modular), más la configuración y las páginas de Keycloak.

**Performance Goals**: 95 % de las búsquedas y fichas en menos de 1 s con 300 personas y 50 perfiles (SC-006); armar lo que la persona puede hacer en menos de 20 ms p95 (R2).

**Constraints**: todo cambio rige en 60 s o menos (FR-004, SC-002); denegación por defecto; ninguna contraseña en registros, eventos ni historial; ningún mensaje de ingreso revela si un usuario existe; nunca se compara un nombre de perfil en el código.

**Scale/Scope**: 300 personas, 50 perfiles; 27 operaciones HTTP; 3 eventos; 2 módulos web con 30 vistas del prototipo y 3 páginas de ingreso nuevas.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cumple | Cómo |
|---|---|---|
| I. Especificación primero | Sí | `spec.md` aprobada el 2026-12-16 y prototipos aprobados, con sus ajustes ya hechos. El plan no agrega comportamiento |
| II. Contrato primero | Sí | 27 operaciones y 3 eventos propuestos en [contracts/](contracts/); `contract-designer` los incorpora como primera tarea |
| III. Módulos con límites | Sí | `audit` (nivel 14) escucha a `identity` (nivel 2); `identity` declara `OpenSessions` y `channels` la implementa. Dominio sin Spring ni JPA |
| IV. Pruebas primero | Sí | TDD con `CU-19-E1..E56`: dominio, integración, Keycloak real, contrato, permisos, concurrencia, web y navegador |
| V. Negocio peruano | Sí | Límites en soles enteros o porcentaje entero; horas mostradas en America/Lima |
| VI. Seguridad y auditoría | Sí | Permiso en la capa de aplicación y filtro por sucursal (R3); código del celular (R10); registro encadenado con clave fuera de la base (R8); `Idempotency-Key` al crear usuarios (R12); secretos en variables de entorno. Cada PR pasa por `security-reviewer` |
| VII. Offline primero en la app | No aplica | La app no cambia. Los perfiles llegan a ella con la sincronización (Sprint 8); los eventos ya quedan listos |
| VIII. Simplicidad | Sí | Sin caché de permisos (R2), sin motor de políticas, un solo registro para auditoría e historial. Las dependencias nuevas están en Complexity Tracking |
| IX. Componentes reutilizables | Sí | Tabla, ventana, campo, interruptor, niveles, avisos e historial nacen en `ui`, con Storybook y pruebas (commits `feat(ui)`) |

**Re-evaluación tras la fase 1:** sin violaciones. El diseño cambia o precisa lo siguiente en esta rama, y se aprueba con el plan:
- **Sin caché de permisos** (R2): `docs/02` §2.3 y §3.2, ADR-014 y ADR-015 preveían una en MongoDB;
- el cliente de servicio que administra Keycloak y sus permisos (ADR-004, precisión 6);
- las tablas de `docs/02` §2.4: `user_profile`, `profile_delegation`, `temporary_password` y `audit_entry`;
- el evento `UserAccountChanged` (`docs/02` §2.3);
- los diagramas `04-clases-dominio` y `12-secuencia-autenticacion`.

## Project Structure

### Documentation (this feature)

```text
specs/007-cu-19-usuarios-perfiles/
├── spec.md
├── plan.md              # este archivo
├── research.md          # fase 0
├── data-model.md        # fase 1
├── quickstart.md        # fase 1
├── contracts/           # fase 1 (propuesta para contract-designer)
│   ├── admin-api.access.yaml
│   └── events.md
├── checklists/requirements.md
└── tasks.md             # lo crea /speckit-tasks
```

### Source Code (repository root)

```text
contracts/
├── openapi/admin-api.yaml           # 27 operaciones; sube info.version
└── events/                          # profile-changed.json, user-profiles-changed.json, user-account-changed.json

backend/src/main/java/com/techstore/identity/
├── api/                             # AuthorizationContext, BranchGrants, AppModuleDefinition, PermissionDefinition, LimitType,
│                                    # InitialProfile, IdentityApi, LoginFacts, OpenSessions, SessionValidity, eventos
├── domain/
│   ├── access/                      # Grants, EffectiveAccess (RN-23), PermissionCatalog
│   ├── profile/                     # Profile, ProfileName, Limits, ProfileDiff
│   ├── user/                        # UserAccount, Username, Assignment, Delegation, TemporaryPassword
│   └── policy/                      # AdministratorPolicy, NoEscalationPolicy, SensitiveAccountPolicy
├── application/                     # un servicio por caso de uso (tasks.md)
│   └── port/                        # in: casos de uso · out: repositorios, AccountProvider (Keycloak), AccessLock
└── infrastructure/
    ├── persistence/
    ├── keycloak/                    # KeycloakAccounts (cliente de servicio)
    ├── scheduling/                  # ExpireTemporaryPasswordsJob
    ├── event/                       # KeycloakSyncListener
    ├── cli/                         # AdminAccountCommand (R18)
    ├── security/                    # IdentityPermissionEvaluator
    └── web/                         # controladores generados desde el operationId
backend/src/main/java/com/techstore/audit/
├── api/                             # AuditApi
├── domain/                          # AuditEntry, AuditChain
├── application/                     # RecordEntry, RecordDenied, ListHistory, VerifyAuditTrail
└── infrastructure/                  # event/, persistence/, scheduling/, web/
backend/src/main/java/com/techstore/channels/
├── security/                        # ProblemDetailHandler: 422 por campo y registro de los 403
├── background/                      # trabajos en una sola réplica (ShedLock) y entrega de lo pendiente
├── webbff/                          # LoginFacts en la sesión, MongoOpenSessions, SessionCutoffFilter
└── mobileapi/                       # SessionCutoffFilter y LoginFacts desde el token
backend/src/main/java/com/techstore/shared/             # FieldError en BusinessException; Uuid7
backend/src/main/resources/db/migration/{platform,identity,audit}/
backend/src/test/java/com/techstore/                     # identity/, audit/, channels/, architecture/, fixtures SampleModules

infra/keycloak/
├── realm-techstore.json             # flujo techstore-ingreso, grupo, cliente de servicio, bloqueo de 15 min, eventos
└── themes/techstore/login/          # páginas contraseña nueva, conectar celular y código; aviso de 15 minutos

web/                                 # repositorio techstore-web
├── libs/ui/                         # page-header, filter-bar, data-table, side-panel, form-field, switch, level-picker,
│                                    # dialog, badge, banner, tabs, paginator, history-panel, secret-box, action-button
├── libs/auth/                       # authorization.store, permission.guard, has-permission.directive
└── projects/erp-admin/src/app/      # shell (menú), perfiles/, usuarios/, sin-acceso

tests/e2e/                           # test_cu19_menu.py, test_cu19_ingreso.py, test_cu19_usuarios.py, test_cu19_perfiles.py
docs/operacion/recuperar-administrador.md
```

**Structure Decision**: monolito modular y workspace Angular, como en `docs/02` §2 y §9. El cambio vive en `identity`, el módulo nuevo `audit` y `channels`. Los datos y archivos siguen los nombres que H1 ya usa.

## Dependencias y orden

1. **Antes:** H1 completo en `main` (ingreso web, API de la app y página de ingreso). Las historias H1-10 y H1-12 a H1-18 pueden seguir en paralelo si no tocan `identity`, `channels` ni el realm.
2. **Un PR por parte**, en este orden. Cada parte integra primero la base y después `techstore-web`.

| Orden | Parte | Por qué ahí |
|---|---|---|
| 1 | Base: contrato, errores por campo, eventos, registro, perfiles iniciales y asignaciones | Todo lo usa |
| 2 | US1: menú y accesos | Sin esto no hay dónde poner las pantallas |
| 3 | US5: código del celular | Antes de abrir Administración: con solo una contraseña robada se darían todos los permisos |
| 4 | US3: crear usuarios y asignar | Trae la lista, la ficha y el cliente de Keycloak que usan las demás |
| 5 | US2: crear y cambiar perfiles | |
| 6 | US4: salvaguardas | Cierra las reglas de US2 y US3 |
| 7 | US6: cuidar las cuentas | |
| 8 | US7: designados (P2) | |
| 9 | US8: comparar, «Ver como» e historial (P2) | |

3. **Mientras falten reglas, se niega:** hasta US6 y US7, los casos de uso que cambian usuarios o perfiles rechazan a quien no es Administrador, aunque tenga el permiso.
4. **Después:** la especificación siguiente del Sprint 3 (equipos, Mi cuenta, recuperar la contraseña y recordar el equipo) reutiliza el cliente de Keycloak, el registro y los componentes.

## Riesgos

| Riesgo | Qué se hace |
|---|---|
| **No entra todo en el Sprint 3** (01/02 al 12/02/2027), que también lleva la especificación siguiente | Partes 1 a 7 primero. US7 y US8 son P2: si falta tiempo, pasan al Sprint 4 sin bloquear el catálogo. Se decide con una persona a mitad del sprint |
| La clave del cliente de servicio permite cambiar contraseñas | Permisos mínimos comprobados, API de administración fuera de internet, clave por entorno y revisión de seguridad (R11) |
| Keycloak y PostgreSQL quedan distintos | El acceso lo decide PostgreSQL; lo pendiente se reintenta y un error nunca abre un acceso (R10, R11) |
| Una versión nueva de Keycloak cambia el flujo de ingreso | La versión está fija y las pruebas usan un Keycloak real con el realm del repositorio |
| Se pierde la clave del registro | Va con los secretos respaldados del servidor; `key_id` permite cambiarla sin reescribir lo anterior |
| La lectura de permisos crece con cada módulo | Se mide en la prueba de rendimiento; pasar de 20 ms reabre R2 |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Módulo `audit` desde esta historia | RNF-10 y FR-037 piden un registro inalterable para todo el sistema; `docs/02` §2.1 ya lo prevé | Una tabla de historial en `identity` habría que rehacerla con el siguiente módulo |
| `spring-modulith-starter-jdbc` | Sin entrega asegurada, una caída entre guardar y registrar deja un cambio sin historial (SC-005) | Escribir `audit` desde `identity` en la misma transacción invierte el orden de los módulos |
| ShedLock | Hay dos réplicas y tres trabajos que solo debe hacer una | Un bloqueo propio sería reescribir lo mismo; la spec 004 ya lo pide |
| Angular CDK en `ui` | Ventanas con foco atrapado y lectura correcta (SC-008); ADR-020 ya lo acepta | Hacerlo a mano es más código y menos accesible |
| Permisos repetidos en Keycloak (grupo del código) | Keycloak es quien pide el código al entrar | Preguntar a `identity` desde Keycloak exige una extensión propia |
