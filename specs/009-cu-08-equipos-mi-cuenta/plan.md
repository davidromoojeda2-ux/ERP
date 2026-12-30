# Implementation Plan: Equipos de la app (CU-08, Parte A, Sprint 3)

**Branch**: `chore/spec-009-equipos-mi-cuenta` (este plan); una rama `feat/cu-08-us<n>` por historia | **Date**: 2026-12-29 | **Spec**: [spec.md](spec.md) | **Aprobado**: 2026-12-29 por la persona responsable del proyecto

**Input**: Feature specification from `specs/009-cu-08-equipos-mi-cuenta/spec.md`, Parte A, aprobada el 2026-12-29: historias 1 a 3, CU-08-E1 a E24, FR-001 a FR-014 y lo que FR-031 a FR-033 dicen de los equipos.

**Parte B**: lo que funciona sin correo está al final, en «Parte B sin correo». El envío por correo (el enlace de la historia 4 y el correo de la 7) tendrá su propio plan.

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

---

# Parte B sin correo

**Branch**: `feat/cu-08-parte-b-plan` (este plan); una rama `feat/cu-08-<historia>` por historia | **Date**: 2026-12-30 | **Aprobado**: pendiente

**Input**: la Parte B de `spec.md`, aprobada el 2026-12-29, en lo que funciona sin correo:

| Bloque | Escenarios | Requisitos |
|---|---|---|
| Historia 4, solo el aviso | CU-08-E57 | FR-015 sin correo |
| Historia 5, completa | CU-08-E34 a E43 y E56 | FR-019 a FR-023, FR-025, FR-034 |
| Historia 7, sin el correo | CU-08-E50 a E52 y E59 a E61 | FR-024, FR-038 |
| Todos | | FR-031 a FR-033 de la cuenta propia, FR-035; SC-007, SC-010 y SC-011 |

**Fuera de este plan**: el enlace por correo (E25 a E33, E58, E62), el correo de equipo nuevo y «Avisarme por correo» (E53 a E55), y el PIN en Mi cuenta (Sprint 9).

## Resumen

- **Olvidé mi contraseña:** la página de ingreso dice a quién pedirle una temporal. Es solo un texto; no consulta nada.
- **Mi cuenta:** la persona ve lo suyo. Para cambiar la contraseña o el celular va a la página de ingreso y vuelve. El servidor se entera por los eventos de Keycloak, cierra las demás sesiones y conserva la que está usando.
- **Mis sesiones y avisos:** la persona ve dónde tiene su cuenta abierta y cierra lo que no reconoce. Si alguien entra desde un equipo que no usaba, sus otras sesiones lo avisan, y solo un equipo anterior puede responder.

Decisiones R17 a R32 en [research.md](research.md); tablas en [data-model.md](data-model.md); tareas en [tasks-parte-b.md](tasks-parte-b.md).

## Contexto técnico

Las versiones, las pruebas y los repositorios son los de la Parte A. **No suma ninguna dependencia** ni extensión de Keycloak.

- **Datos:** 6 tablas nuevas, 1 columna en `app_user` y dos migraciones.
- **Keycloak:** 3 clientes nuevos, 1 flujo que solo revisa el código, el evento `UPDATE_CREDENTIAL` guardado, `max_auth_age` del celular, las acciones que no se usan apagadas y cambios en 2 páginas del tema.
- **Contrato:** 9 operaciones para la web y 4 para la app; `getMyAuthorization` suma un campo; 1 evento suma valores.
- **Límites:** cerrar sesiones en 60 segundos como máximo; la contraseña nunca pasa por el ERP; ninguna operación recibe una persona.

## Revisión de la constitución

| Principio | Cumple | Cómo |
|---|---|---|
| I. Especificación primero | Sí, con una decisión pendiente | Parte B aprobada el 2026-12-29 y dibujos el 2026-12-30. R18 pide una frase nueva en FR-020: se escribe en `spec.md` antes de construir la historia 5 |
| II. Contrato primero | Sí | [admin-api.account.yaml](contracts/admin-api.account.yaml), [mobile-api.account.yaml](contracts/mobile-api.account.yaml) y [events.md](contracts/events.md). Todo es compatible: solo suma |
| III. Módulos con límites | Sí | Todo en `identity`; `channels` guarda la sesión y la cookie y llama a su API; `audit` escucha el evento |
| IV. Pruebas primero | Sí | Una prueba por escenario, con el Keycloak real donde decide Keycloak |
| V. Negocio peruano | Sí | Horas en America/Lima y textos en español de Perú. No hay montos |
| VI. Seguridad y auditoría | Sí | `self:edit` en la capa de aplicación, sobre la cuenta de la sesión; cada cambio queda en `audit`; secreto nuevo en variable de entorno. Cada PR pasa por `security-reviewer`. Sin `Idempotency-Key`: repetir una operación deja el mismo resultado |
| VII. Offline primero en la app | Sí | Mi cuenta se ve sin internet. Cambiar la contraseña necesita conexión por naturaleza |
| VIII. Simplicidad | Sí | Sin extensión de Keycloak (R17, R19); el aviso viaja en una consulta que ya existe (R27); «Olvidé mi contraseña» no usa el servidor (R28) |
| IX. Componentes reutilizables | Sí | `code-field` nace en `ui`. Lo demás ya existe: ventana, interruptor, franja, avisos |

**Documentos que cambian.** Los marcados con * son rutas críticas y necesitan la aprobación del dueño:

| Documento | Cambio | Historia |
|---|---|---|
| `spec.md`, FR-020 y E35 | Quien usa el código también lo escribe (R18), si se aprueba | 5 |
| ADR-004 *, precisión 7 | Cambios de la cuenta propia en Keycloak, sesión conservada, cliente que comprueba códigos | 5 |
| `docs/02` §2.4, §3.1 y §3.2 | Tablas, cómo se cierran las demás sesiones, `self:edit` para todo colaborador | 5 y 7 |
| `docs/uml/04` y `12` | Clases nuevas; cambio de contraseña y aviso en la secuencia | 5 y 7 |
| `infra/keycloak/` * y `contracts/` * | Realm, tema, contrato y evento | 4, 5 y 7 |

## Estructura

```text
contracts/openapi/{admin-api,mobile-api}.yaml, contracts/events/user-account-changed.json
infra/keycloak/realm-techstore.json                   # clientes, flujo del código, evento, max_auth_age
infra/keycloak/themes/techstore/login/                # login.ftl, login-config-totp.ftl, textos y estilos

backend/src/main/java/com/techstore/identity/
├── api/                  # IdentityPermissions.SELF_EDIT, SessionValidity y LoginFacts con sid
├── domain/account/       # SessionCutoff, PhoneChange, NewClientNotice
├── application/          # GetMyAccount, StartMyPasswordChange, StartMyPhoneConnection, DisconnectMyPhone,
│                         # SettleAccountChanges, CodeChecks, ListMySessions, CloseMySession, KnownClients,
│                         # AnswerNewClientNotice
└── infrastructure/
    ├── keycloak/         # KeycloakAccounts (eventos, dos celulares), KeycloakPhoneCodes
    ├── persistence/      # JdbcAccountChanges, JdbcPhoneChanges, JdbcKnownClients, JdbcNewClientNotices
    ├── scheduling/       # SettleAccountChangesJob (20 s), CleanAccountDataJob (diario)
    └── web/              # MyAccountController, MobileMyAccountController
backend/src/main/java/com/techstore/channels/
├── webbff/               # sid y known_client en la sesión, AccountReturn, KnownBrowserCookie, lista de sesiones
├── mobileapi/            # sid del token en la revisión del corte
└── security/SessionCutoffFilter.java

web/libs/ui/              # code-field
web/projects/erp-admin/src/app/mi-cuenta/             # página, celular, apagar código, sesiones, equipo nuevo
web/projects/erp-admin/src/app/shell.ts               # enlace a Mi cuenta y franja del aviso

mobile/core/{network/auth,data/profile,domain/account}/   # cambio en el navegador, cuenta guardada
mobile/feature/account/                               # Mi cuenta y equipo nuevo

tests/e2e/test_cu08_mi_cuenta.py
```

## Dependencias y orden

| Orden | Bloque | Base | Web | App | Necesita |
|---|---|---|---|---|---|
| 1 | E57 y acciones apagadas (R32) | Tema y realm de Keycloak | | | Nada: puede ir ya |
| 2 | Historia 5 | Realm, corte con sesión conservada, eventos, código, cuenta | Mi cuenta, contraseña y celular | Mi cuenta y contraseña | La app, su historia 2 de la Parte A integrada |
| 3 | Historia 7 | Equipos conocidos, avisos, sesiones | Mis sesiones, franja y respuesta | Franja y respuesta | Historia 5 y la historia 2 de la Parte A (`device_session`, nombre del equipo) |

1. **En paralelo:** E57 toca solo Keycloak. La historia 5 en la base y la web no depende de los equipos, pero comparte `identity`, `contracts/` y la seguridad de `channels` con las historias 2 y 3 de la Parte A: van de a una rama.
2. **El correo** va después de la historia 7, con su plan.
3. **Publicación:** primero el realm, después el backend; el backend nuevo sin los clientes nuevos dejaría fallar solo los cambios de Mi cuenta. En staging el realm se actualiza sin borrar cuentas, y hoy no hay un modo escrito: es tarea de la historia 5.

## Escenarios de calidad y riesgos

| Escenario | Cómo se cubre | Riesgo que queda |
|---|---|---|
| Roban la contraseña y entran desde otro equipo | Aviso en las otras sesiones; ese equipo no puede quitarlo (R26) | Quien tenga su contraseña y no use código también puede cambiársela: lo resuelve el Administrador |
| Cambian la contraseña y cierran la ventana | El trabajo de 20 segundos cierra las demás sesiones igual (R19) | Ninguno conocido |
| Conectan un celular a mano, también donde el ERP ya se cerró | Sin permiso de Mi cuenta se borra el nuevo (R22) | Hasta 20 segundos conectado |
| El Administrador cierra las sesiones mientras se aplica un cambio | Manda su corte y no se conserva ninguna (R20) | Ninguno conocido |
| Prueban contraseñas desde una sesión abierta | Bloqueo de 5, y tope de códigos para que no se reinicie (R21) | Ninguno conocido |
| Alguien usa el ERP abierto de una persona sin código | La contraseña pide la actual | Puede encender el código con su teléfono y dejarla afuera (R23); un Administrador lo quita |
| Copian la lista de Mis sesiones | Solo lleva resúmenes (R24) | Ninguno conocido |

| Riesgo | Qué se hace |
|---|---|
| Keycloak cambia el evento o la acción en otra versión | Pruebas con el Keycloak real de `infra/keycloak`; se ven al subir de versión |
| El corte cierra la sesión que se acaba de abrir en un primer ingreso con contraseña temporal | Prueba propia antes de activar la lectura de eventos (T093) |
| El navegador del teléfono no conserva la sesión | La app canjea el código y se queda con los tokens nuevos (R17); se prueba en un teléfono real |
| No entra en el Sprint 3 | E57 y la historia 5 valen solas; la 7 puede pasar al siguiente. Lo decide una persona |

## Complejidad que se acepta

| Qué | Por qué | Alternativa más simple descartada |
|---|---|---|
| Un trabajo cada 20 segundos que lee eventos | FR-023 pide 60 segundos aunque la persona no vuelva a Mi cuenta | Aplicarlo solo al volver deja abiertas las otras sesiones si cierra la ventana |
| Un cliente de Keycloak que comprueba solo el código | Las ventanas aprobadas piden el código dentro de Mi cuenta | Guardar la clave del celular en el ERP: duplicaría el secreto y su bloqueo |
| Dos clientes para la cuenta | El título correcto y no mezclar el regreso con el ingreso | Uno solo no sirve: la app necesita tokens y la web no debe recibirlos |
