# Implementation Plan: Equipos de la app (CU-08, Parte A, Sprint 3)

**Branch**: `chore/spec-009-equipos-mi-cuenta` (este plan); una rama `feat/cu-08-us<n>` por historia | **Date**: 2026-12-29 | **Spec**: [spec.md](spec.md) | **Aprobado**: 2026-12-29 por la persona responsable del proyecto

**Input**: Feature specification from `specs/009-cu-08-equipos-mi-cuenta/spec.md`, Parte A, aprobada el 2026-12-29: historias 1 a 3, CU-08-E1 a E24, FR-001 a FR-014 y lo que FR-031 a FR-033 dicen de los equipos.

**Fuera de este plan**: la Parte B (Mi cuenta, recuperar la contraseña y avisos por correo), aprobada el 2026-12-29 con el correo opcional. Tendrá su propio plan.

## Summary

La app solo funciona en equipos que la empresa aprobó, y uno perdido se apaga desde la web.
- **Registrar (historia 1):** Elena genera un código de 15 minutos. El equipo crea una clave que no sale de él, usa el código y muestra tres palabras; Elena las compara y lo aprueba.
- **Usar (historia 2):** la app firma cada solicitud con esa clave. El servidor revisa primero el equipo, después a la persona y después el permiso, y entrega solo lo que corresponde a ese equipo.
- **Quitar (historia 3):** Elena lo quita con un motivo. El servidor rechaza su siguiente solicitud y la app borra lo guardado.

Decisiones en [research.md](research.md).

## Technical Context

**Language/Version**: Java 25 y Spring Boot 4.2.0 con Maven; TypeScript con Angular 22.3; Kotlin 2.5 con Compose, Android 10 o superior (`minSdk` 29).

**Primary Dependencies**: el backend no suma ninguna: la firma usa `java.security`. Web: `uqr` 0.1.3, para el cuadro QR. App: `play-services-code-scanner` 16.1.0, para leerlo. Motivos en R13 y en Complexity Tracking.

**Storage**: PostgreSQL, esquema `identity`: 5 tablas nuevas y una migración. En la app: la clave en Android Keystore y un archivo cifrado. Ver [data-model.md](data-model.md).

**Testing**: JUnit 5, AssertJ, Testcontainers (PostgreSQL y Keycloak con el realm del repositorio), ArchUnit y contrato contra el OpenAPI. Web: Vitest y Storybook. App: JUnit, Robolectric, MockWebServer y pruebas en equipo real para Keystore. Navegador: Playwright para Python. Cada prueba lleva su ID `CU-08-E<n>`; en Java, `CU08_E<n>_…`.

**Target Platform**: servidor Linux con Docker, dos réplicas; navegadores de RNF-14; equipos Android con Google Play.

**Project Type**: API (monolito modular), web y app, en tres repositorios.

**Performance Goals**: demostrar el equipo agrega menos de 50 ms en el 95 % de las solicitudes, sumando la app y el servidor (SC-008); lista y ficha en menos de 1 s con 50 equipos (SC-009).

**Constraints**: quitar rige desde la siguiente solicitud; ningún ajuste apaga la firma, en ningún entorno; el código nunca queda en logs, eventos ni historial; solo una respuesta del servidor hace que la app borre.

**Scale/Scope**: 50 equipos; 8 operaciones nuevas para la web y 2 para la app; 1 evento; 4 permisos que se dan en los perfiles y uno propio del equipo.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cumple | Cómo |
|---|---|---|
| I. Especificación primero | Sí | Parte A aprobada el 2026-12-29. Las vistas que faltan se dibujan y las aprueba una persona antes de construir cada pantalla |
| II. Contrato primero | Sí, con una excepción | Operaciones, evento y formato de la firma propuestos en [contracts/](contracts/); `contract-designer` los incorpora como primera tarea de cada historia. `/mobile/me` pasa a exigir la firma en la misma dirección: ver Complexity Tracking |
| III. Módulos con límites | Sí | Todo vive en `identity`, que ya es dueño de los equipos (`docs/02` §2.1). `channels` solo traduce HTTP y llama a `DeviceGate`; `audit` escucha el evento. Dominio sin Spring ni JPA |
| IV. Pruebas primero | Sí | TDD con CU-08-E1 a E24, y una prueba que recorre todas las operaciones de la app con equipos no válidos (SC-002) |
| V. Negocio peruano | Sí | Horas mostradas en America/Lima; textos en español de Perú. No hay montos |
| VI. Seguridad y auditoría | Sí | Permiso y sucursal en la capa de aplicación; cada paso queda en `audit`; código guardado solo como HMAC; clave nueva en variable de entorno. Reintentar es seguro sin `Idempotency-Key`: generar otro código anula el anterior, registrar se reconoce por la clave, y aprobar, rechazar o quitar exigen el estado anterior. Cada PR pasa por `security-reviewer` |
| VII. Offline primero en la app | Sí | El registro se guarda en el equipo y sin internet la app sigue como hoy, con el límite de 12 horas. Registrar, aprobar y quitar necesitan conexión por naturaleza |
| VIII. Simplicidad | Sí | Una firma en vez de otro token (R1); sin caché de equipos (R9); sin notificaciones push para borrar (R11); la hora se corrige, no se compensa (R3) |
| IX. Componentes reutilizables | Sí | `qr-code` nace en `ui`. Lo demás ya existe: tabla, ficha lateral, ventana, motivo, avisos e insignias. En la app, código y tres palabras en `:core:designsystem` |

**Re-evaluación tras la fase 1:** sin violaciones. El diseño precisa estos documentos, que se cambian con la historia indicada y necesitan la aprobación del dueño por ser rutas críticas o documentos que mandan:

| Documento | Cambio | Historia |
|---|---|---|
| ADR-004, precisión 5 | La firma por solicitud es el mecanismo elegido; las dos operaciones que van sin token (R1, R4) | 1 |
| ADR-004 y especificación 005 | Terminó la excepción de H1 | 2 |
| `docs/02` §2.3, §2.4 y §3.2 | `DeviceChanged`, las cinco tablas y los permisos `device:*` | 1 |
| `docs/01`, RF-SEC-07 | Un equipo es de una sucursal o de una persona, y quién entra | 1 |
| `docs/uml/04` y `12` | Clases del equipo; registro, aprobación y firma en la secuencia | 1 |
| `specs/001`, `research.md` R6 | La clave vive en el TEE y no en StrongBox (R2) | 2 |

## Project Structure

### Documentation (this feature)

```text
specs/009-cu-08-equipos-mi-cuenta/
├── spec.md
├── plan.md              # este archivo
├── research.md          # fase 0
├── data-model.md        # fase 1
├── quickstart.md        # fase 1
├── contracts/           # fase 1 (propuesta para contract-designer)
│   ├── admin-api.devices.yaml
│   ├── mobile-api.devices.yaml
│   ├── device-signature.md
│   └── events.md
├── checklists/requirements.md
└── tasks.md             # lo crea /speckit-tasks
```

### Source Code (repository root)

```text
contracts/
├── openapi/{admin-api,mobile-api}.yaml   # suben info.version
├── events/device-changed.json
└── examples/                             # device-signature.json y ejemplos de equipos

backend/src/main/java/com/techstore/identity/
├── api/                    # DeviceGate, SignedCall, AppDevice, IdentityPermissions (Dispositivos), events/DeviceChanged
├── domain/device/          # Device, DeviceCode, CodeText, DeviceKey, SignedRequest, DevicePresence, DeviceAccess
├── application/            # CreateDeviceCode, CancelDeviceCode, RegisterDevice, GetMyDevice, ListDevices, ViewDevice,
│                           # DecideDevice, RemoveDevice, ListDeviceOwners, DeviceGateService
└── infrastructure/
    ├── persistence/        # JdbcDeviceStore, JdbcDeviceRequests, JdbcDeviceSessions, JdbcDeviceCodeAttempts
    ├── scheduling/         # CleanDeviceDataJob
    ├── security/           # RequestAccess (recorte por equipo), IdentityPermissionEvaluator (device:enroll)
    └── web/                # DevicesController, MobileDevicesController
backend/src/main/java/com/techstore/channels/mobileapi/
├── DeviceSignatureFilter.java            # lee cuerpo y cabeceras, llama a DeviceGate
├── DeviceEnrollmentSecurityConfig.java   # cadena de las dos operaciones sin persona
├── MobileSecurityConfig.java             # agrega el filtro antes del token
└── DeviceSignatureGuard.java             # se borra en la historia 2
backend/src/main/java/com/techstore/audit/infrastructure/event/   # IdentityEventsListener
backend/src/main/resources/db/migration/identity/                 # V<fecha>__identity_devices.sql

infra/                      # TECHSTORE_DEVICE_CODE_KEY por entorno; límite de Traefik para POST /mobile/devices

web/                        # repositorio techstore-web
├── libs/ui/                # qr-code
└── projects/erp-admin/src/app/dispositivos/   # lista, ficha, registrar, código, quitar

mobile/                     # repositorio techstore-app
├── core/security/          # DeviceKey (Keystore)
├── core/network/auth/      # DeviceSigner (network interceptor); SessionInterceptor distingue los códigos DEVICE_*
├── core/domain/device/ y core/data/device/    # estado del registro, consulta cada 30 s, borrado
├── core/designsystem/      # campo del código, tres palabras
└── feature/device/         # registrar, por aprobar, aprobado, sin acceso

tests/e2e/                  # test_cu08_equipos.py
```

**Structure Decision**: monolito modular, workspace Angular y app por módulos, como en `docs/02` §2 y §9. No hay módulo nuevo en el backend.

## Dependencias y orden

1. **Antes:** la historia 6 de CU-19 ya está en `develop`. Falta dibujar las vistas de la tabla «Pantallas» de la especificación, cada una antes de su historia.
2. **Una historia a la vez**, y en cada una: base, después web y app.

| Orden | Historia | Base | Web | App |
|---|---|---|---|---|
| 0 | Base, en su propio PR | Tablas, permisos, evento, formato de la firma y clave del servidor | | |
| 1 | Registrar y aprobar | Contrato, código, decisión y firma en las dos operaciones del equipo | Dispositivos completo, menos quitar | Clave, registro, tres palabras, QR |
| 2 | Solo equipos aprobados | Firma en toda `/mobile/**`, sesión atada al equipo, recorte por equipo, historial con su nombre, fin de `DeviceSignatureGuard` | La lista de sesiones muestra el equipo | Firma cada envío; avisos de sucursal, dueña y hora |
| 3 | Quitar desde lejos | Quitar con motivo | Ventana de quitar y motivo en la ficha | Consulta cada 30 s, borrado y «Ya no tiene acceso» |

3. **Publicación:** 1 y 2 van juntas a staging. Al publicarlas, cada teléfono de prueba se registra. Antes hay que cargar `TECHSTORE_DEVICE_CODE_KEY` en el servidor: sin ella no arranca.
4. **Rutas que se tocan de a una rama:** `contracts/`, `identity` y la seguridad de `channels`. Ninguna otra historia puede tenerlas abiertas a la vez.
5. **Después:** CU-17 usa el equipo, su sucursal, su dueña y su clave. La sincronización (Sprint 12) usa la misma firma.

## Escenarios de calidad y riesgos

| Escenario | Cómo se cubre | Riesgo que queda |
|---|---|---|
| Copian la sesión de una caja | La firma necesita una clave que no sale del equipo (R1, R2) y la sesión vale solo donde nació (R16) | Un equipo desbloqueado y robado sirve hasta que lo quiten: por eso la historia 3 es P1 |
| Repiten o alteran una solicitud | Firma del contenido y número de un solo uso (R3) | Ninguno conocido |
| Prueban códigos al azar | Tres frenos (R6) | Alguien puede detener los registros por un rato |
| Se pierde un equipo sin internet | Se borra al conectarse; lo guardado se oculta a las 12 horas (R11) | Con la app cerrada no se borra hasta abrirla |

| Riesgo | Qué se hace |
|---|---|
| La firma tarda más de lo previsto en un equipo barato | Se mide en el más lento al empezar la historia 2, antes de lo demás. Si pasa de 50 ms, se reabre R1 |
| Una operación nueva de la app queda sin proteger | La cadena niega todo lo que no trae firma, y la prueba de SC-002 recorre las operaciones existentes |
| La app borra por error | Solo `DEVICE_REMOVED` borra, y el servidor lo responde únicamente a una firma buena de un equipo rechazado o quitado |
| El token de la app no trae `sid`, o cambia al renovarse | Se comprueba con el Keycloak real antes de escribir la historia 2; si falta, se agrega en el realm (R16) |
| El proxy cambia la dirección y rompe la firma | Prueba en staging con parámetros y tildes, en la historia 2 |
| Un equipo sin Google Play no lee el QR | El código escrito a mano siempre está |
| No entra en el Sprint 3 (01/02 al 12/02/2027) | Las historias 1 y 2 no se pueden publicar por separado. Se decide con una persona a mitad del sprint |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Firma propia en vez de un estándar completo | FR-008 pide rechazar solicitudes alteradas y repetidas, y en el Sprint 12 no habrá token de una persona | DPoP no cubre el cuerpo; mTLS exige una autoridad de certificados propia (R1) |
| `/mobile/me` exige la firma sin una versión nueva de la operación | ADR-004 ya pedía la firma en toda llamada de la app, y la especificación 005 solo la suspendió fuera de producción. La decisión 9 acepta que los teléfonos de prueba dejen de entrar | Mantener una versión sin firma dejaría abierta la puerta que esta historia cierra (FR-009) |
| Una escritura por solicitud (`device_request`) | Es lo que impide repetir una solicitud capturada, con dos réplicas | En memoria no lo ve la otra réplica; en MongoDB pararía la app cuando caiga |
| `uqr` en la web | El QR se arma en el navegador para no enviar el código a otro servicio | Escribir el algoritmo a mano es más código y más error |
| `play-services-code-scanner` en la app | FR-003 pide leer el QR | CameraX con ML Kit suma permiso de cámara, pantalla propia y peso |
