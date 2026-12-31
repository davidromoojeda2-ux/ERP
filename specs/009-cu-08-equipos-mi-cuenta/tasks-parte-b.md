---
description: "Tareas de Mi cuenta y los avisos, sin correo (CU-08, Parte B)"
---

# Tasks: Mi cuenta y avisos, sin correo (CU-08, Parte B)

**Input**: `specs/009-cu-08-equipos-mi-cuenta/`: [plan.md](plan.md) («Parte B sin correo»), [spec.md](spec.md), [research.md](research.md) (R17 a R32), [data-model.md](data-model.md), [contracts/](contracts/) y [quickstart.md](quickstart.md)

**Alcance**: CU-08-E34 a E43, E50 a E52, E56, E57 y E59 a E61. El envío por correo tendrá sus propias tareas.

**Por qué un archivo aparte**: [tasks.md](tasks.md) es de la Parte A y se marca al mismo tiempo en otras ramas. La numeración continúa desde T085; T135 y T136 se agregaron después y van donde están escritas. `/speckit-implement` lee `tasks.md`: al usarlo para esta parte, indica este archivo.

**Prerequisites**: plan aprobado el 2026-12-30, con la decisión de R18. Los dibujos de E57, de la historia 5 y del aviso ya están aprobados (2026-12-30).

**Tests**: obligatorias (constitución, principio IV). Cada una lleva su ID (`CU-08-E<n>`; en Java, `CU08_E<n>_…`), va primero y debe fallar antes de construir.

**Organización, rutas y agentes**: los de [tasks.md](tasks.md). Un PR por historia en cada repositorio; primero la base. Antes de cada PR corren `reviewer` y `security-reviewer`. Lo que toca `infra/`, `contracts/` o `docs/adr/` espera la aprobación del dueño.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (otros archivos, sin dependencias pendientes)
- **[Story]**: US4, US5 o US7 de `spec.md`

---

## Phase 7: User Story 4, solo el aviso - «Olvidé mi contraseña» (Priority: P1)

**Goal**: quien olvidó su contraseña sabe a quién pedir una temporal.

**Independent Test**: tocar el enlace en la web y en la app, con y sin JavaScript, y pedir el enlace directo a Keycloak con un usuario que existe y otro que no.

- [X] T085 [P] [US4] Prueba de navegador de E57 en `tests/e2e/test_cu08_mi_cuenta.py`: texto de la vista `olvide`, sin «Enviar enlace», mismo contenido para cualquier usuario, volver al ingreso, solo teclado y ancho de teléfono (SC-010)
- [X] T086 [P] [US4] Prueba en `test/identity/infrastructure/keycloak/RealmLoginFlowIT.java`: pedir el restablecimiento directo da la misma respuesta con un usuario que existe y otro que no, y no crea nada (E57). En el mismo archivo, `delete_credential` y las demás acciones que no se usan, pedidas a mano, dan error, y el ingreso sigue igual (R32)
- [X] T087 [US4] Vista `olvide` en `infra/keycloak/themes/techstore/login/login.ftl`, sus textos en `messages/messages_es.properties` y su estilo en `resources/`, con enlace interno y sin servidor (research R28, agente `devops-agent`)
- [X] T135 [US4] Acciones que no se usan apagadas en `infra/keycloak/realm-techstore.json` (research R32, agente `devops-agent`)
- [X] T088 [US4] Línea de la historia en `CHANGELOG.md` y vista comprobada contra `prototipos-v2/web/web-acceso.html` y `prototipos-v2/app/app-acceso.html`

**Checkpoint**: se publica sola. No depende de nada más.

---

## Phase 8: User Story 5 - Cambiar mi contraseña y mi celular (Priority: P2)

**Goal**: cada persona ve su cuenta y cambia su contraseña y su celular sin pedir ayuda.

**Independent Test**: cambiar la contraseña y el celular con datos buenos y malos, encender y apagar el código de Marco, e intentar cambiar la cuenta de otra persona.

### Antes de construir

- [X] T089 [US5] Escribir en `spec.md` (FR-020 y CU-08-E35) lo que se decidió en research R18 y anotar la aprobación (agente `spec-writer`)
- [X] T090 [P] [US5] Precisión 7 en `docs/adr/ADR-004-keycloak-bff.md`: cambios de la cuenta propia en Keycloak, sesión conservada, cliente que comprueba códigos y `techstore-app-account` como segundo cliente con el alcance de la app (R17, R20, R21, agente `arquitecto`)
- [X] T091 [US5] Incorporar las operaciones de la historia 5 de `contracts/admin-api.account.yaml` y `contracts/mobile-api.account.yaml` a `contracts/openapi/`, los valores de `kind` a `contracts/events/user-account-changed.json`, ejemplos en `contracts/examples/account/` y versiones nuevas (agente `contract-designer`)

### Tests (primero, deben fallar)

- [X] T092 [P] [US5] Con el Keycloak real, en `test/identity/infrastructure/keycloak/OwnAccountFlowIT.java`: contraseña actual obligatoria y fallo que suma al bloqueo (E35, E36), reglas de la nueva (E37), cancelar no cambia nada (E39), quien usa el código también lo escribe (R18), y el evento con su `sid`. Con `techstore-app-account`: canje, renovación y navegador sin sesión. El celular creado se reconoce por su hora frente a la del evento (R22)
- [X] T093 [P] [US5] Con el Keycloak real, en `test/identity/application/SettleAccountChangesIT.java`: las demás sesiones web y de la app se cierran y la actual sigue (E35, E38); lo mismo sin volver a Mi cuenta, en menos de 60 segundos; el mismo evento leído por los dos caminos se aplica una vez; con Keycloak caído se reintenta; el primer ingreso con contraseña temporal y el primer celular no cierran la sesión recién abierta. También: dos cambios seguidos desde sesiones distintas; el Administrador cierra las sesiones entre el cambio y su aplicación, y no se conserva ninguna (R20); Keycloak borra el celular y falla la base, y el reintento no borra el bueno; volver con algo pendiente da `503` y no una lista vacía
- [X] T094 [P] [US5] En `test/identity/application/OwnPhoneIT.java`: cambiar con código bueno, malo y repetido (E38), permiso vencido o de otra sesión, segundo celular sin permiso (R22), encender y apagar (E40), Elena por solicitud directa (E41), cuenta bloqueada y cuenta sin celular. También: un permiso usado dos veces; tres celulares conectados; `CONFIGURE_TOTP` a mano sin celular previo, con la sesión del ERP abierta y vencida; ingreso con un cambio en curso; sexta comprobación en 15 minutos; y accesos delicados que ya no valen tras apagar el código (R23)
- [X] T095 [P] [US5] En `test/channels/OwnDataIT.java`: cada operación nueva con el identificador de otra persona en la dirección, el cuerpo y las cabeceras no la cambia ni muestra sus datos (E43, SC-007); un token de `techstore-code-check` o `techstore-web-account` da `401`
- [X] T096 [P] [US5] Pruebas de dominio en `test/identity/domain/account/SessionCutoffTest.java` y `test/identity/domain/account/PhoneChangeTest.java`
- [X] T097 [P] [US5] Prueba de contrato de las operaciones nuevas en `test/identity/infrastructure/web/MyAccountContractTest.java`, con `422`, `409`, `429` y `503`

### Implementation (base)

- [X] T098 [US5] Realm en `infra/keycloak/realm-techstore.json`: clientes `techstore-web-account`, `techstore-app-account` y `techstore-code-check` con su flujo, `UPDATE_CREDENTIAL` en los eventos guardados y `max_auth_age` de `CONFIGURE_TOTP` (R17, R19, R21, R22). `TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET` en `infra/compose/entorno.ps1` y en los secretos por entorno (agente `devops-agent`). `infra/keycloak/crear-cuentas.ps1` asigna el secreto al cliente nuevo. `techstore-web-account` es confidencial, con direcciones de regreso exactas
- [X] T099 [US5] Modo de aplicar cambios del realm en un entorno con cuentas, sin borrarlas, en `infra/keycloak/README.md`, probado sobre una copia (agente `devops-agent`). Conserva apagados `account` y `account-console`
- [X] T100 [US5] Tema en `infra/keycloak/themes/techstore/login/`: `login.ftl` con «Escribe tu contraseña actual» para los clientes `-account`; `login-config-totp.ftl` con nombre único, «El anterior sirve hasta que conectes este» y cierre de las demás sesiones cuando ya había uno; vistas `contrasena-actual`, `contrasena-actual-error`, `contrasena-cambiar`, `celular-nuevo` y `celular-encender`
- [X] T101 [US5] Migración `V<fecha>__identity_own_account.sql` según `data-model.md`: `app_user.kept_session_id`, `account_change.event_id`, `account_change.kind`, `account_change.session_id`, `account_change.result`, `account_change.credentials_to_remove`, `account_change.applied_at`, `phone_change.session_id`, `phone_change.expires_at` y `code_check.checks`, con su prueba de esquema en `test/identity/infrastructure/persistence/OwnAccountSchemaIT.java`
- [X] T102 [US5] Dominio `SessionCutoff` y `PhoneChange` en `identity/domain/account/`
- [X] T103 [US5] Corte con sesión conservada (R20): `sid` en `identity/api/SessionValidity.java`, `identity/application/SessionValidityService.java`, `channels/security/SessionCutoffFilter.java`, `channels/webbff/WebSecurityContextRepository.java` y `channels/mobileapi/MobileSecurityConfig.java`; todo corte del Administrador borra `app_user.kept_session_id`. Un corte ajeno borra también `phone_change`, y `strong` vale solo con un celular conectado (R23)
- [X] T104 [US5] Keycloak: leer eventos y quedarse con el celular nuevo en `identity/application/port/out/AccountProvider.java` e `identity/infrastructure/keycloak/KeycloakAccounts.java`; comprobar un código en `identity/infrastructure/keycloak/KeycloakPhoneCodes.java`, que cierra la sesión que crea (R21). Lo que hoy reconoce solo a `techstore-app` reconoce también `techstore-app-account` (R17)
- [X] T136 [US5] Tope de comprobaciones en `identity/application/CodeChecks.java` e `identity/infrastructure/persistence/JdbcCodeChecks.java`, compartido entre réplicas (R21)
- [X] T105 [US5] `identity/application/SettleAccountChanges.java` y `identity/infrastructure/scheduling/SettleAccountChangesJob.java` (20 segundos, una réplica), con el orden de «Concurrencia» de `data-model.md`; `identity/application/RegisterLoginService.java` aplica antes el cambio en curso (R19, R22)
- [X] T106 [US5] `self:edit` en `identity/api/IdentityPermissions.java` y en los permisos base de `identity/api/AuthorizationContext.java`, con `test/architecture/PermissionDeclaredTest.java` (R30)
- [X] T107 [US5] Casos de uso `GetMyAccount`, `StartMyPasswordChange`, `StartMyPhoneConnection` y `DisconnectMyPhone` en `identity/application/`, y sus operaciones en `identity/infrastructure/web/MyAccountController.java` y `MobileMyAccountController.java`. El regreso de Keycloak en `channels/webbff/AccountReturn.java`, que redirige a Mi cuenta sin parámetros (R17)
- [X] T108 [US5] Historial: `audit/infrastructure/event/` ya arma la acción con el tipo del evento, así que no cambió; `identity/application/AccountChangeWriter.java` pone el canal y el navegador de la sesión que hizo el cambio. En la app dice «App»: el nombre del equipo espera la sesión atada al equipo (T054 de `tasks.md`)
- [X] T109 [US5] Limpieza diaria en `identity/infrastructure/scheduling/CleanAccountDataJob.java` según «Limpieza» de `data-model.md`
- [X] T110 [P] [US5] `docs/02-diseno-sistema.md` §2.4, §3.1 y §3.2, `docs/uml/04-clases-dominio.puml` y `docs/uml/12-secuencia-autenticacion.puml` con sus SVG, e índice regenerado (agente `disenador-sistema`)

### Implementation (web y app, con la base ya integrada)

- [X] T111 [P] [US5] Componente `code-field` de seis números en `web/libs/ui/src/code-field/`, con Storybook, pegar y lector de pantalla. Es una sola casilla para los seis números, como en el dibujo
- [X] T112 [US5] Copiar el contrato, y página Mi cuenta en `web/app/mi-cuenta/pages/mi-cuenta.page.ts` con perfiles, módulos y límites (E34), ruta en `web/app/app.routes.ts` y enlace en `web/app/shell.ts`. La fecha del último cambio, las sesiones y «Avisarme por correo» llegan con la historia 7; el PIN, en el Sprint 9
- [X] T113 [US5] Contraseña y celular en `web/app/mi-cuenta/ui/`: un solo `phone-code-form.ts` para cambiar de celular y apagar el código, y el regreso en `web/app/mi-cuenta/pages/listo.page.ts`, que muestra lo que dice el servidor y si responde `503` ofrece reintentar. Pruebas de E35, E38 a E41 y de cada error junto al campo (FR-033)
- [X] T114 [US5] Cambio de contraseña en `mobile/core/network`: `auth/AccountChangeFlow.kt`, con `techstore-app-account`. Canjea, comprueba que sea la misma persona y reemplaza los tokens; si es otra, los descarta. Pruebas de canje, cancelar, otra persona y sesión nueva
- [X] T115 [US5] Cuenta guardada en `mobile/core/data`: `profile/SavedProfileRepository.kt` y `mobile/core/database`: `ProfileEntity.kt`, con su migración; se borra con el perfil (R29)
- [X] T116 [US5] Pantalla Mi cuenta en `mobile/feature/account`: `AccountScreen.kt` y `AccountViewModel.kt`, con las vistas `mi-cuenta`, `contrasena-guardada` y `cuenta-sin-internet`, cerrar sesión y prueba de E42 con y sin internet. Se hizo sin esperar la firma de equipos en cada solicitud (historia 2 de la Parte A): rige la excepción de H1

### Verificación

- [X] T117 [US5] Prueba de navegador de E34 a E41 y E56 en `tests/e2e/test_cu08_mi_cuenta.py`, con dos navegadores y solo con teclado
- [ ] T118 [US5] Recorrido de la app en un teléfono real (hecho el 2026-12-30 en el emulador; falta el teléfono): cambiar la contraseña con el navegador recién abierto, cerrado del todo y con sus datos borrados; anotar el resultado en `research.md` R17, y la línea de la historia en `CHANGELOG.md`

**Checkpoint**: cada persona maneja su contraseña y su celular; las demás sesiones se cierran.

---

## Phase 9: User Story 7, sin el correo - Mis sesiones y avisos (Priority: P2)

**Goal**: la persona ve sus sesiones, cierra las que no reconoce y se entera de un ingreso desde un equipo nuevo.

**Independent Test**: abrir la cuenta de Ana en dos navegadores y en la app, cerrar una sesión, entrar desde un navegador nuevo e intentar quitar el aviso desde ahí.

**Necesita**: la fase 8 y las tareas T054 y T056 de `tasks.md` (historia 2 de la Parte A).

- [ ] T119 [US7] Incorporar las operaciones de la historia 7, `newClientNotice` en `MyAuthorization` y en la cuenta de la app, y los valores de `kind`, a `contracts/`, con ejemplos y versiones nuevas (agente `contract-designer`)

### Tests (primero, deben fallar)

- [ ] T120 [P] [US7] En `test/identity/application/OwnSessionsIT.java`: tres sesiones con su nombre y la actual marcada (E50), cerrar una web y una de la app con efecto en la siguiente solicitud (E51), la de otra persona da `404` y sigue abierta (E52), la actual da `409`, y la respuesta no trae identificadores reales. También: una sesión nacida con `techstore-app-account`, una cerrada antes de su primera solicitud, y al cerrar una web también termina la de Keycloak (R24)
- [ ] T121 [P] [US7] En `test/identity/application/NewClientNoticeIT.java`: aviso en la web y en la app (E59), también si no había otra sesión; primer ingreso de la cuenta sin aviso; el equipo nuevo y uno posterior no pueden responder ni por solicitud directa (E60); «No fui yo» cancelado, completado, desde otro equipo y pasados 15 minutos; vence a los 30 días; dos personas en el mismo navegador. También: token de la app guardado y usado después de otro ingreso; Keycloak caído durante el ingreso web; un extraño con dos equipos no quita el segundo aviso con el primero; «No fui yo» en la app cuando nace otra sesión
- [ ] T122 [P] [US7] Pruebas de dominio en `test/identity/domain/account/NewClientNoticeTest.java` y ampliar `test/identity/infrastructure/web/MyAccountContractTest.java` y `test/channels/OwnDataIT.java` con las operaciones nuevas (SC-007)

### Implementation (base)

- [ ] T123 [US7] Migración `V<fecha>__identity_known_clients.sql` según `data-model.md`: `known_client.browser_hash`, `known_client.device_id`, `known_client.name`, `new_client_notice.channel`, `new_client_notice.client_name`, `new_client_notice.expires_at`, `new_client_notice.rejected_at`, `new_client_notice.rejected_client_id` y `closed_session.session_id`, con su prueba de esquema en `test/identity/infrastructure/persistence/KnownClientSchemaIT.java`
- [ ] T124 [US7] Equipos conocidos: `channels/webbff/KnownBrowserCookie.java`, el dato en `channels/webbff/WebSecurityContextRepository.java`, y `identity/application/KnownClients.java`, aparte de `RegisterLoginService`: en la web al abrir la sesión y en la app al reclamar cada `sid` (R25)
- [ ] T125 [US7] Avisos: `identity/domain/account/NewClientNotice.java`, `identity/application/AnswerNewClientNotice.java`, cierre desde `SettleAccountChanges` y el dato en `identity/application/GetMyAuthorization.java` y `GetMyAccount.java` (R26, R27)
- [ ] T126 [US7] Sesiones: `identity/application/ListMySessions.java` y `CloseMySession.java`, último uso e identificador en `channels/webbff/MongoOpenSessions.java` y `KeycloakAccounts.java`, y rechazo de lo guardado en `closed_session` antes de reclamar la sesión, en `identity/application/DeviceGateService.java` (R24)
- [ ] T127 [US7] Operaciones en `identity/infrastructure/web/MyAccountController.java` y `MobileMyAccountController.java`, textos en `audit/infrastructure/event/` y limpieza en `CleanAccountDataJob`. `channels/security/DeniedAttempts.java` anota a qué aviso o sesión apuntaba un intento rechazado
- [ ] T128 [P] [US7] `docs/02-diseno-sistema.md` §2.4 y §3.1, `docs/uml/04-clases-dominio.puml` y `docs/uml/12-secuencia-autenticacion.puml` con sus SVG, e índice regenerado (agente `disenador-sistema`)

### Implementation (web y app, con la base ya integrada)

- [ ] T129 [US7] Copiar el contrato, «Mis sesiones» en `web/app/mi-cuenta/ui/my-sessions.ts` y la pregunta «¿Entraste tú?» en `web/app/mi-cuenta/ui/new-client.ts`, con las vistas `equipo-nuevo`, `equipo-nuevo-no` y `equipo-nuevo-ahi`. Pruebas de E50, E51, E60 y E61
- [ ] T130 [US7] Franja del aviso en `web/app/shell.ts`, en todas las páginas, con «Revisar» y sin cerrarla; aparece sin recargar (E59)
- [ ] T131 [US7] En la app: aviso en `mobile/core/domain`: `account/NewClientNotice.kt`, franja en las pantallas principales desde `mobile/app`: `MainActivity.kt`, y la pregunta en `mobile/feature/account`: `NewClientScreen.kt`. Pruebas de E59 y E60, también sin internet

### Verificación

- [ ] T132 [US7] Prueba de navegador de E50 a E52 y E59 a E61 en `tests/e2e/test_cu08_mi_cuenta.py`, con tres navegadores y solo con teclado, y línea de la historia en `CHANGELOG.md`

**Checkpoint**: sin correo, la persona se entera de un ingreso extraño y puede actuar.

---

## Phase 10: Cierre

- [ ] T133 [P] Recorrido completo de «Parte B sin correo» de `quickstart.md` en staging, con sus comprobaciones de seguridad y medidas; pasar las vistas nuevas por el lector de pantalla del teléfono (SC-010)
- [ ] T134 [P] Guía corta para la tienda: cambiar la contraseña, el celular y qué hacer con el aviso, en `docs/operacion/mi-cuenta.md`

---

## Dependencies & Execution Order

- **Fase 7**: sin dependencias. Puede empezar ya.
- **Fase 8**: T089 a T091 → pruebas T092 a T097 → T098 a T109 y T136 → web (T111 a T113) y app (T114 a T116) → T117 y T118. La parte de la app no esperó la historia 2 de la Parte A: rige la excepción de H1.
- **Fase 9**: después de la fase 8 y de la historia 2 de la Parte A.
- **Fase 10**: al final.
- `contracts/`, `identity` y la seguridad de `channels` se tocan en una sola rama a la vez, también frente a las historias 2 y 3 de `tasks.md`.

### En paralelo

- T085 y T086. T090 con T089. T092 a T097, cada una en su archivo.
- Con la base integrada, la web (T111 a T113) y la app (T114 a T116) van a la vez, en repositorios distintos. Igual T129 y T130 con T131.

## Implementation Strategy

1. Fase 7 primero: es corta y resuelve la duda más común; también cierra lo que Keycloak hoy deja pedir a mano (R32).
2. Fase 8 hasta la web; se publica sin esperar a la app.
3. App de la fase 8, y después la fase 9.
4. El envío por correo, con su propio plan.
