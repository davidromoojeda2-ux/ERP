# Implementation Plan: Esqueleto andante (H1)

**Branch**: `feat/h1-plan` (documentos); cada historia usa `feat/h1-<NN>-<slug>` | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

**Input**: `specs/005-h1-esqueleto-andante/spec.md`, aprobada el 2026-12-07

## Summary

Ana ingresa en la web y en la app, y ve su nombre y sus sucursales leídos del servidor en staging. El recorrido usa la arquitectura definitiva con lo mínimo en cada capa:

- **Backend:** módulo `identity` (usuario, sucursal, asignación y permiso base `self:view`), `channels` (sesión web, token de la app, cadenas de seguridad) y pruebas de arquitectura desde el primer esqueleto.
- **Ingreso:** Keycloak con el realm en el repositorio. La web usa una cookie y la app un token; una credencial no sirve en el otro canal.
- **Web y app:** esqueletos con componentes v2, Inicio y cierre de sesión. La app guarda cifrados los últimos datos.
- **Staging:** GitHub Actions construye las imágenes; Dokploy las publica por digest con dos copias y vuelve a la anterior si la nueva no arranca.

Las decisiones están en [research.md](research.md) (R1 a R17).

## Technical Context

**Language/Version**: Java 25; TypeScript con Angular 22.3; Kotlin 2.5 (R1)

**Primary Dependencies**: Spring Boot 4.2.0, Spring Modulith 2.2.0, Spring Security, `mongodb-spring-session` 4.0.0, ArchUnit 1.5.1; Angular Material y CDK detrás de `ui`; Compose, Hilt, AppAuth 0.11.1, Room y SQLCipher. Keycloak 26.8

**Storage**: PostgreSQL (esquemas `identity` y `platform`; base aparte para Keycloak), MongoDB para sesiones web, Room con SQLCipher en la app

**Testing**: JUnit, AssertJ, Testcontainers (PostgreSQL, MongoDB, Keycloak con el realm del repositorio), ArchUnit, `ApplicationModules.verify()`, contrato; pruebas de componentes en Angular y Compose; Playwright para Python. Cada prueba cita su `H1-E<n>`

**Target Platform**: Linux con Docker (staging, Dokploy); navegadores de escritorio; Android 10+

**Project Type**: backend, web y app en tres repositorios (ADR-019)

**Performance Goals**: los de SC-002 (tiempo de ingreso) y SC-004 (publicación en 15 min)

**Constraints**: sesión web de 30 min sin uso; app de 12 h desde el ingreso, también sin conexión; usuario desactivado sin datos en 60 s; sin secretos en git; Docker de WSL2 no monta carpetas de Windows

**Scale/Scope**: 4 cuentas ficticias, 3 sucursales, 3 operaciones HTTP propias y 23 historias

## Constitution Check

*Revisado antes de la investigación y después del diseño: pasa, con excepciones en los principios II y VI, justificadas en Complexity Tracking.*

| Principio | Cumple | Cómo |
|---|---|---|
| I. Especificación primero | Sí | Spec aprobada. Las historias no agregan comportamiento; H1-01 tiene además su spec 006, por aprobar |
| II. Contrato primero | Con excepción | H1-02 lleva [contracts/me.yaml](contracts/me.yaml) a `contracts/openapi/` antes del código. `/health` y las rutas de ingreso quedan fuera: ver Complexity Tracking |
| III. Módulos con límites | Sí | `identity` no conoce `channels`; capas de `docs/02` §2.2 y orden de §2.1, con pruebas desde H1-04 |
| IV. Pruebas primero | Sí | Los 25 escenarios llevan prueba automática, también los de publicación (E21 a E24) |
| V. Negocio peruano | Sí | Horas en America/Lima. Sin dinero ni comprobantes en H1 |
| VI. Seguridad y auditoría | Con excepciones | `self:view` en la capa de aplicación y cadenas de ADR-004. Sin firma del dispositivo ni auditoría: ver Complexity Tracking |
| VII. Offline primero | Sí | La app lee de Room. En H1 no escribe operaciones |
| VIII. Simplicidad | Sí | Sin perfiles, caché de permisos, sincronización ni observabilidad completa |
| IX. Componentes | Sí | Puertas de RNF-24 en el CI. `ui` y `:core:designsystem` con tokens v2; la página de Keycloak usa solo los tokens |

## Project Structure

### Documentation (this feature)

```text
specs/005-h1-esqueleto-andante/
├── spec.md · plan.md · research.md · data-model.md · quickstart.md
├── contracts/me.yaml
└── tasks.md              # lo crea /speckit-tasks
```

### Source Code

```text
techstore (base)
├── contracts/openapi/                   # admin-api.yaml y mobile-api.yaml v0
├── infra/
│   ├── compose/                         # entorno local (H1-01)
│   ├── keycloak/                        # realm sin secretos, tema v2, script de cuentas
│   └── dokploy/                         # staging: servicios, dos copias, Traefik y WAF
├── .github/workflows/                   # verificar, construir imagen, publicar
├── backend/src/main/java/com/techstore/
│   ├── shared/                          # errores e ids, sin Spring
│   ├── identity/
│   │   ├── api/                         # AuthorizationContext, IdentityPermissions (self:view)
│   │   ├── domain/                      # AppUser, Branch
│   │   ├── application/                 # GetMyProfile y sus puertos
│   │   └── infrastructure/              # persistence/, security/ (PermissionEvaluator),
│   │                                    # web/ (MeController, MobileMeController)
│   └── channels/
│       ├── security/                    # cadena final que niega todo, errores, traceId
│       ├── webbff/                      # ingreso, sesión en MongoDB, CSRF, cierre
│       └── mobileapi/                   # resource server con aud fijo
├── backend/src/main/resources/db/{migration/{identity,platform},seed/h1}/
├── backend/src/test/java/com/techstore/{architecture,identity,channels}/
└── tests/e2e/

web (techstore-web)
├── contrato/ · libs/{ui,api-client,auth}/
└── projects/erp-admin/src/app/inicio/{data,ui,pages}/

mobile (techstore-app)
├── contrato/ · app/
├── core/{domain,designsystem,network,database,data,security}/
└── feature/session/                     # ingreso e Inicio
```

**Structure Decision**: la de `docs/02` §2.2, §8 y §9. `:core:sync`, `:core:voice` y las demás features se crean cuando tengan contenido.

## Historias de implementación

Cada historia lleva un PR por repositorio que toca. Todas se implementan contra esta spec; una historia solo necesita spec propia si agrega comportamiento, como H1-01. La columna «Cierra» dice dónde queda demostrado cada escenario.

| ID y rama | Qué queda funcionando | Repositorio | Agente | Depende de | Cierra | Tamaño |
|---|---|---|---|---|---|---|
| 01 `h1-01-entorno-local` | PostgreSQL, Keycloak y MongoDB en el equipo con un comando | base | `devops-agent` | – | – | S |
| 02 `h1-02-contratos-v0` | Contratos v0 con errores, ejemplos y mocks | base | `contract-designer` | – | – | S |
| 03 `h1-03-cuentas-ingreso` | Realm, clientes y cuentas de prueba; prueba de cambio de persona (R5) | base | `devops-agent` | 01 | – | M |
| 04 `h1-04-esqueleto-backend` | Servidor con `/health`, código por solicitud, rutas negadas y pruebas de arquitectura | base | `backend-implementer` | 01, 02 | – | M |
| 05 `h1-05-mis-datos` | `identity` entrega el nombre y las sucursales activas | base | `backend-implementer` | 04 | – | M |
| 06 `h1-06-servidor-web` | Ingreso y cierre web; sesión compartida por dos copias | base | `backend-implementer` | 03, 05 | – | M |
| 07 `h1-07-servidor-app` | `/mobile/**` con token y pruebas cruzadas de credenciales | base | `backend-implementer` | 06 | E18, E19, E20 | M |
| 08 `h1-08-esqueleto-web` | Proyecto Angular con lint de límites y cliente generado | web | `angular-implementer` | 02 | – | S |
| 09 `h1-09-componentes-web` | Tokens v2, menú lateral, botón y estados en Storybook | web | `angular-implementer` | 08 | – | M |
| 10 `h1-10-inicio-web` | Inicio, cierre de sesión y error con «Reintentar» | web, E2E en base | `angular-implementer`, `qa-engineer` | 06, 09 | E1, E2, E3, E4, E6, E13 | M |
| 11 `h1-11-avisos-sesion-web` | Avisos de sesión vencida, cuenta sin acceso y servicio de ingreso caído | web, E2E en base | `angular-implementer`, `qa-engineer` | 10 | E16 | S |
| 12 `h1-12-esqueleto-app` | Proyecto Android con `:core:domain`, límites de Gradle y cliente generado | app | `android-implementer` | 02 | – | M |
| 13 `h1-13-componentes-app` | Tema v2, botón y estados | app | `android-implementer` | 12 | – | M |
| 14 `h1-14-ingreso-app` | Ingreso e Inicio en la app | app | `android-implementer` | 03, 07, 13 | E7, E8, E9, E12 | M |
| 15 `h1-15-datos-sin-conexion` | Últimos datos cifrados, con su hora | app | `android-implementer` | 14 | E10, E11 | M |
| 16 `h1-16-cierre-sesion-app` | Cierre con y sin red, cambio de persona y límite de 12 h | app | `android-implementer` | 15 | E14, E15, E17 | M |
| 17 `h1-17-pagina-ingreso` | Página de ingreso con la vista aprobada | base | `angular-implementer` | 03 | – | S |
| 18 `h1-18-ci-base` | Verificaciones de la base en cada PR | base | `devops-agent` | 04 | – | M |
| 19 `h1-19-ci-web-app` | Verificaciones de web y app; `main` protegida en los tres | web, app | `devops-agent` | 08, 12, 18 | E22 | S |
| 20 `h1-20-staging-servicios` | Servicios de staging con HTTPS, límite de peticiones y WAF en solo detección | base | `devops-agent` | 03, 18 | – | M |
| 21 `h1-21-publicar-servidor` | Publicación del servidor con dos copias y vuelta atrás | base | `devops-agent` | 07, 20 | E24 | M |
| 22 `h1-22-publicar-web-app` | Publicación de la web e instalable de la app | web, app | `devops-agent` | 10, 16, 19, 21 | E21, E23 | M |
| 23 `h1-23-aceptacion-staging` | Los 25 escenarios con prueba y SC-001 a SC-007 medidos | base | `qa-engineer` | 11, 17, 22 | E5, E25 | M |

`security-reviewer` revisa 03, 06, 07, 14, 16, 20 y 21.

### Requisitos y sus historias

| Requisito | Historias | Requisito | Historias |
|---|---|---|---|
| FR-001 | 03, 06, 14 | FR-009 | 05, 07 |
| FR-002 | 03, 10 | FR-010 | 09, 11, 13, 15 |
| FR-003 | 02, 05, 14 | FR-011 | 08, 09, 12, 13, 17 |
| FR-004 | 05, 07 | FR-012 | 18, 22 |
| FR-005 | 02, 04, 05, 07 | FR-013 | 06, 22 |
| FR-006 | 06, 16 | FR-014 | 01, 03, 18, 20 |
| FR-007 | 03, 06, 11, 16 | FR-015 | 02, 04, 23 |
| FR-008 | 15, 16 | FR-016 | 01, 04, 08, 12, 23 |

### Orden y plazo

```text
Camino más largo: 01 y 02 → 04 → 05 → 06 → 07 → 14 → 15 → 16 → 22 → 23   (10 en serie)
Staging:          18 → 20 → 21 → 22
```

- **En paralelo:** 01 con 02. Después, servidor (04 a 07), web (08, 09) y app (12, 13) a la vez, los dos últimos contra los mocks. 06 y 07 van en serie porque comparten la seguridad.
- **Plazo:** 10 historias en serie, a un estimado de 3 días cada una, son 30 días hábiles. Del 04/01 al 29/01/2027 hay 20. **A ese ritmo, hay que empezar en diciembre.**

### Lo que depende de la persona

Las fechas son estimadas, contando hacia atrás desde el 29/01/2027.

| Pendiente | Bloquea | Fecha límite |
|---|---|---|
| Integrar los PR de arquitectura (ADR-001) | 04, 08 y 12 | Antes de empezar |
| Aprobar la spec 006 | 01 | Antes de empezar |
| Aprobar las vistas de ingreso de `web-acceso.html` y `app-acceso.html` | 11, 14 (y con ella 15 y 16) y 17 | 08/01, antes de empezar 14 |
| GitHub Pro o Team y una cuenta aparte para los PR de agentes (R13) | 19 (E22) | 08/01 |
| VPS asegurado y con memoria suficiente (R14) | 20 a 22 | 13/01 |
| Dominio propio para staging (R4) | 20 a 22 | 13/01 |

Integrada la arquitectura y aprobada la spec 006, 12 historias avanzan sin nada más: 01 a 10, 12 y 13.

## Riesgos

| Riesgo | Cómo se detecta | Respuesta |
|---|---|---|
| Keycloak no deja ingresar a otra persona si quedó una sesión anterior en el navegador | Prueba con Ana y Luis en H1-03 | Cerrar primero la sesión de Keycloak (R5) |
| `mongodb-spring-session` 4.0.0 se construyó con Spring Session 4.0.0 y puede no servir con Boot 4.2 | Prueba al inicio de H1-06 | Spring Session JDBC en `platform` (ADR-004) |
| El VPS tiene 7,8 GiB y ADR-015 cuenta con 16 GB | Medición al iniciar H1-20 | Ampliar el VPS; la arquitectura no cambia |
| El plazo | Avance semanal del camino más largo | Avisar al cierre de cada semana. No se recorta seguridad |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| `/mobile/**` sin firma del dispositivo (ADR-004, principio VI) | El registro de dispositivos llega en el Sprint 3; la spec lo acepta solo en local y staging | Adelantarlo alarga el camino más largo. El servidor no arranca con el perfil `prod` mientras falte la firma (R9) |
| Ingresos sin auditoría (principio VI) | `audit` llega después de H1 | Una auditoría provisional habría que migrarla. H1 solo usa cuentas ficticias |
| Desactivar una cuenta sin auditoría (principio VI) | H1-E20 necesita desactivar cuentas antes de que exista `audit`, que la spec deja fuera de H1 | El comando rechaza cualquier entorno que no sea local o staging y se retira cuando CU-19 traiga la pantalla |
| `/health` y las rutas de ingreso fuera de `contracts/` (principio II) | Las define Spring y las fija ADR-004; ningún cliente generado las usa | Describirlas en OpenAPI no agrega ninguna garantía: las cubren `DefaultDenyIT` y `WebLoginIT` |
