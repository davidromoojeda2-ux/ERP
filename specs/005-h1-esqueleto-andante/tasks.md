---
description: "Tareas del esqueleto andante (H1, Sprints 1 y 2)"
---

# Tasks: Esqueleto andante, ingreso en la web y en la app (H1)

**Input**: `specs/005-h1-esqueleto-andante/` ([plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/me.yaml](contracts/me.yaml), [quickstart.md](quickstart.md))

**Prerequisites**: PR de arquitectura (ADR-001) integrados en los tres repositorios y spec 006 aprobada. Lo externo (GitHub, VPS, dominio, vistas de ingreso) está en el plan, con su fecha y lo que bloquea. Las vistas de ingreso se aprueban antes de H1-14.

**Tests**: obligatorias por la constitución (principio IV, TDD). Cada prueba lleva en su nombre el ID del escenario (`H1-E<n>`; en métodos de Java y Kotlin, `H1_E<n>_…`), se escribe primero y debe fallar antes de implementar.

**Organization**: por historia de usuario (US1 a US4) y, dentro, por historia de implementación del plan (H1-01 a H1-23). Cada H1-NN es una rama `feat/h1-<NN>-<slug>` y un PR por repositorio. Commits atómicos con el id, por ejemplo `feat(identity): mis datos (H1-05)`. `security-reviewer` revisa los PR de H1-03, 06, 07, 14, 16, 20 y 21.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (otros archivos, sin dependencias pendientes)
- **[Story]**: historia de usuario de `spec.md` (US1 a US4)

## Path Conventions

- Backend: `backend/src/main/java/com/techstore/<módulo>/…` (abreviado `identity/…`, `channels/…`, `shared/…`); pruebas en `backend/src/test/java/com/techstore/…` (abreviado `test/…`); recursos en `backend/src/main/resources/` (abreviado `resources/`)
- Web: `web/projects/erp-admin/src/app/` (abreviado `erp-admin/…`); librerías en `web/libs/`
- App: `mobile/…`; el código de cada módulo va en `src/main/kotlin/com/techstore/…` y sus pruebas en `src/test/` o `src/androidTest/`
- Contrato: `contracts/` (solo lo edita `contract-designer`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: servicios locales, contrato y los tres proyectos compilando.

### H1-01 Entorno local (base, `devops-agent`)

- [X] T001 Cerrar las tareas de `specs/006-h1-01-entorno-local/tasks.md` (spec aprobada el 2026-12-08): PostgreSQL, Keycloak y MongoDB con un comando, en `infra/compose/`

### H1-02 Contratos v0 (base, `contract-designer`)

- [X] T002 [P] Llevar `getMyProfile` y `logoutWeb` de `specs/005-h1-esqueleto-andante/contracts/me.yaml` a `contracts/openapi/admin-api.yaml`, y `getMyMobileProfile` a `contracts/openapi/mobile-api.yaml`, con `info.version: 0.1.0`
- [X] T003 [P] Ejemplos de Ana, Luis, Rocío (sin sucursal), `UNAUTHENTICATED`, `SESSION_EXPIRED`, `NO_ACCESS` y `CSRF_INVALID` en `contracts/examples/me/`
- [X] T004 Reglas de Spectral en `contracts/.spectral.yaml` (toda operación con `operationId` y `x-permission`, errores `application/problem+json`) y mocks que sirven los ejemplos, con su comando, en `contracts/mocks/README.md`

### H1-04 Esqueleto del backend (base, `backend-implementer`)

- [X] T005 Proyecto Maven con las versiones de research R1, Lombok (`backend/lombok.config`), Spotless, Checkstyle, SpotBugs, detección de duplicados, JaCoCo y generación de interfaces desde `contracts/openapi/`, en `backend/pom.xml`. `mvn verify` falla con complejidad mayor de 10, duplicación mayor de 3 % o cobertura menor de 80 % en dominio y aplicación; clase `backend/src/main/java/com/techstore/TechstoreApplication.java`
- [X] T006 Perfiles `local`, `staging` y `prod` sin secretos en `resources/application.yml`, `resources/application-local.yml`, `resources/application-staging.yml` y `resources/application-prod.yml`; `db/seed/h1` solo en las rutas de Flyway de `local` y `staging`

### H1-08 Esqueleto de la web (web, `angular-implementer`)

- [X] T007 [P] Confirmar en angular.dev el soporte de la versión 22 y crear el proyecto `erp-admin` con `npm run lint`, `npm test` y `npm run build` en verde, Prettier y los textos en un archivo de traducción es-PE, en `web/package.json` y `web/angular.json`
- [X] T008 Copiar `contracts/openapi/admin-api.yaml` a `web/contrato/` y generar el cliente con `npm run generate:api` en `web/libs/api-client/`
- [X] T009 Puertas de RNF-24 en `npm run lint`: Stylelint con solo tokens, complejidad ≤ 10, duplicación ≤ 3 %, sin textos escritos en el componente y límites (`data/`, `ui/` y `pages/`; solo `data/` usa `api-client`; Material solo dentro de `ui`), con un ejemplo que debe fallar, en `web/eslint.config.js` y `web/stylelint.config.js`

### H1-12 Esqueleto de la app (app, `android-implementer`)

- [X] T010 [P] Proyecto Gradle con las versiones de research R1, `minSdk` 29, variantes `local` y `staging`, ktlint, Android Lint y detekt (complejidad ≤ 10, sin colores ni textos literales), duplicación ≤ 3 %, cobertura ≥ 80 % en `:core:domain` y textos en `strings.xml`, en `mobile/settings.gradle.kts`, `mobile/gradle/libs.versions.toml` y `mobile/app/build.gradle.kts`
- [X] T011 Módulos `:core:domain` (Kotlin puro), `:core:designsystem`, `:core:network`, `:core:database`, `:core:data`, `:core:security` y `:feature:session`, con una verificación que falla si una feature depende de algo distinto de `:core:domain` y `:core:designsystem`, en `mobile/build-logic/`
- [X] T012 Copiar `contracts/openapi/mobile-api.yaml` a `mobile/contrato/` y generar el cliente en `mobile/core/network/build.gradle.kts`
- [X] T013 `allowBackup=false` y tráfico sin cifrar permitido solo a `localhost` en la variante `local`, en `mobile/app/src/main/AndroidManifest.xml` y `mobile/app/src/local/res/xml/network_security_config.xml`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: cuentas de ingreso, reglas de arquitectura, datos del usuario y componentes.

**⚠️ CRITICAL**: US1 necesita H1-03, 04, 05 y 09. US2 necesita además H1-07 y 13.

### H1-03 Cuentas de ingreso (base, `devops-agent`)

- [X] T014 Realm `techstore` sin usuarios ni secretos en `infra/keycloak/realm-techstore.json`: cliente web confidencial; cliente de la app público con PKCE S256 y client scope con el mapper *Audience* `techstore-mobile-api`; sesión de 12 h, token de 5 min y renovación rotativa (research R6); español; sin registro ni recuperación de contraseña
- [X] T015 Script que crea las cuentas de `data-model.md` (Datos de ejemplo) con sus identificadores fijos y contraseñas generadas en un archivo que git ignora; Pedro queda desactivado y hay una cuenta más sin fila en el ERP. Comprueba que Keycloak respetó los identificadores; si no los acepta por su API, se cargan con la importación del realm. En `infra/keycloak/crear-cuentas.ps1`
- [X] T016 Prueba de cambio de persona (research R5): Ana ingresa, no cierra la sesión de Keycloak y Luis ingresa en el mismo navegador con `prompt=login`; mide también desde qué hora cuenta Keycloak las 12 h al reingresar, y comprueba el mismo mensaje para usuario inexistente y contraseña equivocada, en `tests/e2e/test_h1_keycloak.py`
- [X] T017 Anotar el resultado en `specs/005-h1-esqueleto-andante/research.md` (R5). Si Keycloak rechaza a Luis o conserva la hora de la sesión anterior, H1-06 y H1-14 usan el plan B

### H1-04 Reglas, errores y cadena final (base, `backend-implementer`)

- [X] T018 [P] `ModularityTest`, `ModuleOrderTest`, `LayerRulesTest`, `PermissionDeclaredTest` y `CrossSchemaArchTest` según `docs/02` §11.1, cada una con clases de ejemplo que la incumplen para probar que detecta la falta, en `test/architecture/` y `test/architecture/fixtures/`
- [X] T019 [P] Prueba `DefaultDenyIT`: `/health` responde, una ruta no prevista y `/error` se niegan, y todas las rutas del backend caen en un prefijo de ADR-004, en `test/channels/security/DefaultDenyIT.java`
- [X] T020 [P] Prueba `H1_E25_…`: un error inesperado responde `Problem` con `traceId`; el registro se encuentra con ese código y no contiene cabeceras, cuerpo, parámetros ni nombres, en `test/channels/security/ErrorTraceIT.java`
- [X] T021 Errores de negocio sin Spring en `shared/error/`; `traceId` por solicitud generado en el servidor y `ProblemDetail` en `channels/security/TraceIdFilter.java` y `channels/security/ProblemDetailHandler.java`
- [X] T022 Cadena final que niega todo salvo `/health` y el despacho interno de errores (ADR-004, control 2) en `channels/security/DefaultDenySecurityConfig.java`

### H1-05 Mis datos (base, `backend-implementer`)

- [X] T023 [P] Prueba `IdentitySchemaIT` de las restricciones de `data-model.md` en `test/identity/infrastructure/persistence/IdentitySchemaIT.java`
- [X] T024 [P] Pruebas de `GetMyProfile`: solo las sucursales propias y activas, en orden; sin sucursal; usuario desactivado o inexistente; cualquier permiso distinto de los dos permisos base se niega, en `test/identity/application/GetMyProfileTest.java`
- [X] T025 Migración `resources/db/migration/identity/V<yyyyMMddHHmm>__identity_user_branch.sql` con `data-model.md` `app_user.id`, `app_user.keycloak_sub`, `app_user.display_name`, `app_user.status`, `app_user.created_at`, `app_user.updated_at`, `app_user.version`, `branch.id`, `branch.name`, `branch.status`, `branch.created_at`, `branch.updated_at`, `branch.version`, `user_branch.user_id`, `user_branch.branch_id` y `user_branch.assigned_at`
- [X] T026 Datos de ejemplo de `data-model.md`, con sus identificadores fijos, en `resources/db/seed/h1/R__h1_datos_ejemplo.sql`; volver a cargarlos no pisa los cambios hechos a mano (H1-E5)
- [X] T027 Dominio `identity/domain/AppUser.java` e `identity/domain/Branch.java`; API `identity/api/AuthorizationContext.java` e `identity/api/IdentityPermissions.java` (`self:view` y `session:close`)
- [X] T028 Caso de uso `identity/application/GetMyProfile.java` con sus puertos en `identity/application/port/`; persistencia en `identity/infrastructure/persistence/`; contexto desde el `sub` autenticado, leído de PostgreSQL en cada solicitud, y evaluador de permisos en `identity/infrastructure/security/`
- [X] T029 Prueba de contrato de ambas respuestas en `test/identity/infrastructure/web/MeContractTest.java`
- [X] T030 Controladores `identity/infrastructure/web/MeController.java` (`/api/me`) e `identity/infrastructure/web/MobileMeController.java` (`/mobile/me`) sobre las interfaces generadas, con `Cache-Control: no-store`; siguen negados hasta H1-06 y H1-07

### H1-09 Componentes de la web (web, `angular-implementer`)

- [X] T031 [P] Tokens v2 de `docs/04-direccion-visual-v2.md` en `web/libs/ui/src/tokens/`
- [X] T032 Pruebas y componentes de botón, menú lateral y estados de carga, vacío y error (con código y «Reintentar») en `web/libs/ui/src/`
- [X] T033 Historias de Storybook con revisión de accesibilidad (RNF-13) en `web/.storybook/` y `web/libs/ui/src/`

### H1-13 Componentes de la app (app, `android-implementer`)

- [X] T034 [P] Tema v2 con fondo claro en `mobile/core/designsystem/src/main/kotlin/com/techstore/core/designsystem/theme/`
- [X] T035 Pruebas y componentes de botón y estados de carga, vacío, error con «Reintentar» y sin conexión, con vista previa y accesibilidad (RNF-13), en `mobile/core/designsystem/src/main/kotlin/com/techstore/core/designsystem/component/`

**Checkpoint**: los tres proyectos compilan, el servidor niega todo salvo `/health` y los datos de Ana salen del caso de uso.

---

## Phase 3: User Story 1 - Ingresar a la web y ver mis sucursales (Priority: P1) 🎯 MVP

**Goal**: Ana ingresa a la web y ve su nombre y sus sucursales.

**Independent Test**: ingresar en local con Ana, Luis y Rocío; cada persona ve solo lo suyo.

### H1-06 Servidor de la web (base, `backend-implementer`)

- [X] T036 [US1] Comprobar `mongodb-spring-session` 4.0.0 con Spring Boot 4.2 en una prueba que guarda, lee y vence una sesión en `test/channels/webbff/WebSessionStoreIT.java`; si falla, usar Spring Session JDBC y anotarlo en `specs/005-h1-esqueleto-andante/research.md` (R7)
- [X] T037 [P] [US1] Pruebas del ingreso con un Keycloak real (Testcontainers y el realm del repositorio): cookie `HttpOnly`, `Secure` y `SameSite=Strict`; id de sesión nuevo al ingresar; `prompt=login`; ningún token llega al navegador, en `test/channels/webbff/WebLoginIT.java`
- [X] T038 [P] [US1] Pruebas `H1_E13_…` (el cierre exige CSRF, invalida la sesión y devuelve la dirección de cierre de Keycloak; un usuario desactivado también puede cerrar), `H1_E16_…` (30 min sin uso responde `SESSION_EXPIRED`; sin cookie, `UNAUTHENTICATED`) y `H1_E23_…` (dos copias comparten la sesión; se lee una guardada por la versión anterior; con Keycloak apagado sigue valiendo) en `test/channels/webbff/WebSessionIT.java`
- [X] T039 [US1] Cadena de `/api/**`, `/oauth2/**` y `/login/oauth2/**` con CSRF y respuestas `401` sin redirección en `channels/webbff/WebSecurityConfig.java`; extremos de Keycloak configurados sin consultarlo al arrancar
- [X] T040 [US1] Sesión de 30 min con un principal propio que guarda solo el `sub`, más el `id_token`, y sin tokens de acceso ni de renovación (research R7) en `channels/webbff/WebSessionConfig.java` y `channels/webbff/WebPrincipal.java`
- [X] T041 [US1] Cierre de sesión `logoutWeb` con el permiso base `session:close` en `channels/webbff/WebLogoutHandler.java`
- [X] T042 [US1] Si Keycloak no responde al iniciar el ingreso, o el ingreso falla o se cancela, volver a `/ingreso` con un código de error en lugar de una página en blanco (research R16), con su prueba, en `channels/webbff/LoginAvailabilityFilter.java` y `test/channels/webbff/LoginAvailabilityIT.java`

### H1-10 Inicio en la web (web, `angular-implementer`; navegador, `qa-engineer`)

- [X] T043 [P] [US1] Pruebas de navegador `H1-E1`, `H1-E2`, `H1-E3`, `H1-E4`, `H1-E6` y `H1-E13` (con «Atrás» y recarga), más servidor caído con «Reintentar», en `tests/e2e/test_h1_web.py`
- [X] T044 [P] [US1] Pruebas de componente de Inicio en `erp-admin/inicio/pages/inicio.page.spec.ts`
- [X] T045 [US1] Proxy de desarrollo de `/api`, `/oauth2` y `/login/oauth2` hacia el backend, con la dirección original reenviada, en `web/proxy.conf.json`
- [X] T046 [US1] Sesión en `web/libs/auth/`: `UNAUTHENTICATED` lleva al ingreso (`/oauth2/start`, research R5), la página se vuelve a comprobar al regresar con «Atrás», el cierre usa `endSessionUrl` y nada consulta en segundo plano. Hasta H1-11, `SESSION_EXPIRED`, `NO_ACCESS` y los errores de `/ingreso` muestran el estado de error de `ui` con un texto claro y un botón para volver a entrar; `/ingreso` sin error va a Inicio, que lleva al ingreso a quien no tiene sesión
- [X] T047 [US1] Datos de Inicio en `erp-admin/inicio/data/` y pantalla con nombre, sucursales, aviso sin sucursal, carga, error y cierre de sesión en `erp-admin/inicio/ui/` y `erp-admin/inicio/pages/`

### H1-17 Página de ingreso (base, `angular-implementer`)

Necesita aprobadas las vistas de ingreso. No bloquea el MVP: mientras tanto se usa la página estándar en español.

- [X] T048 [US1] Tema de Keycloak con los tokens v2 y la vista aprobada de `prototipos-v2/web/web-acceso.html`, sin «Olvidé mi contraseña», en `infra/keycloak/themes/techstore/`
- [X] T049 [US1] Prueba de navegador de la página: mismo mensaje en ambos errores (`H1-E3`), teclado, contraste y ancho de teléfono, en `tests/e2e/test_h1_pagina_ingreso.py`

**Checkpoint**: MVP. Ana y Luis ingresan en la web local y ven solo lo suyo.

---

## Phase 4: User Story 2 - Ingresar a la app y ver los mismos datos (Priority: P1)

**Goal**: Ana ve en la app lo mismo que en la web, también sin conexión.

**Independent Test**: ingresar con Ana, comparar con la web, cortar la conexión y volver a abrir la app.

### H1-07 Servidor de la app (base, `backend-implementer`)

Sus pruebas cierran E18, E19 y E20 de US3: ADR-004 las exige desde la primera cadena.

- [X] T050 [P] [US2] Pruebas `H1_E18_…` con cada credencial rechazada de `quickstart.md` (Seguridad) y un token real de Keycloak que sí entra, en `test/channels/mobileapi/CredentialMatrixIT.java`
- [X] T051 [P] [US2] Pruebas `H1_E19_…` (Luis agrega identificadores de Ana o de Surco en ambos canales) y `H1_E20_…` (Pedro no ingresa; un usuario con sesión web o token pierde los datos al desactivarse; una cuenta sin fila en el ERP recibe `NO_ACCESS`) en `test/channels/OwnDataIT.java`
- [X] T052 [P] [US2] Prueba de que el servidor arranca solo en local y staging sin la firma del dispositivo en `test/channels/mobileapi/DeviceSignatureGuardTest.java`
- [X] T053 [US2] Cadena de `/mobile/**` sin sesión ni cookies, con `aud` fijo en el código (ADR-004, control 1), en `channels/mobileapi/MobileSecurityConfig.java`, y bloqueo de arranque en `channels/mobileapi/DeviceSignatureGuard.java`
- [X] T054 [US2] Comando que desactiva una cuenta en `identity` y en Keycloak, que rechaza cualquier entorno distinto de local y staging (plan, Complexity Tracking), en `tools/usuarios/desactivar-usuario.ps1`, con su uso en `infra/README.md`

### H1-14 Ingreso en la app (app, `android-implementer`)

Necesita aprobadas las vistas de ingreso de `prototipos-v2/app/app-acceso.html`.

- [X] T055 [P] [US2] Pruebas `H1_E7_…`, `H1_E8_…`, `H1_E9_…` y `H1_E12_…`, más servicio de ingreso caído y cuenta sin acceso, en `mobile/feature/session/src/test/` (las pantallas corren con Robolectric, sin emulador; en un equipo Android corre la clave de cifrado, en `mobile/core/security/src/androidTest/`)
- [X] T056 [US2] Modelos `MyProfile` y `SessionState` y puertos `SessionRepository` y `ProfileRepository` en `mobile/core/domain/src/main/kotlin/com/techstore/core/domain/session/`
- [X] T057 [US2] Ingreso con AppAuth en el navegador del sistema (PKCE y `prompt=login`) y renovación del token de una en una en `mobile/core/network/src/main/kotlin/com/techstore/core/network/auth/`
- [X] T058 [US2] Tokens cifrados con Android Keystore en `mobile/core/security/src/main/kotlin/com/techstore/core/security/TokenStore.kt` y repositorios en `mobile/core/data/src/main/kotlin/com/techstore/core/data/session/`
- [X] T059 [US2] Pantallas de ingreso e Inicio (nombre, sucursales, sin sucursal, sin acceso, carga y error) en `mobile/feature/session/src/main/kotlin/com/techstore/feature/session/`
- [X] T060 [US2] Guía para usar la app contra el servidor local con `adb reverse` en `mobile/README.md`

### H1-15 Datos sin conexión (app, `android-implementer`)

- [X] T061 [P] [US2] Pruebas `H1_E10_…` (datos, hora de Lima aunque el equipo use otra zona y aviso), `H1_E11_…` (se actualiza solo) y servidor caído con datos guardados en `mobile/core/data/src/test/` y `mobile/feature/session/src/test/` (las pantallas corren con Robolectric, sin emulador)
- [X] T062 [P] [US2] Prueba de que el archivo de la base no se puede leer sin su clave en `mobile/core/database/src/androidTest/`
- [X] T063 [US2] Base cifrada con `data-model.md` `ProfileEntity.sub`, `ProfileEntity.userId`, `ProfileEntity.displayName`, `ProfileEntity.updatedAt`, `BranchEntity.id` y `BranchEntity.name` en `mobile/core/database/src/main/kotlin/com/techstore/core/database/`, y su clave en `mobile/core/security/src/main/kotlin/com/techstore/core/security/DatabaseKeyStore.kt`
- [X] T064 [US2] Inicio lee siempre de Room y se actualiza al volver la conexión, en `mobile/core/data/src/main/kotlin/com/techstore/core/data/profile/`

**Checkpoint**: la app muestra lo mismo que la web, con y sin conexión.

---

## Phase 5: User Story 3 - Cerrar la sesión y proteger los datos (Priority: P1)

**Goal**: nadie ve los datos de otra persona en el mismo equipo.

**Independent Test**: cerrar sesión en la web y en la app, volver atrás, cambiar de persona y pasar los límites de tiempo. E13 queda probado en H1-10; E18, E19 y E20, en H1-07.

### H1-11 Avisos de sesión en la web (web, `angular-implementer`; navegador, `qa-engineer`)

Necesita aprobadas las vistas `sesion-vencida`, `cuenta-sin-acceso` e `ingreso-caido` de `prototipos-v2/web/web-acceso.html`.

- [X] T065 [P] [US3] Pruebas de navegador `H1-E16`, cuenta sin acceso (desactivada y sin fila en el ERP) y servicio de ingreso caído en `tests/e2e/test_h1_avisos_sesion.py`
- [X] T066 [US3] Páginas de sesión vencida y cuenta sin acceso, ambas con salida a ingresar con otra cuenta, en `erp-admin/sesion/pages/`, y su enlace con `SESSION_EXPIRED` y `NO_ACCESS` en `web/libs/auth/`
- [X] T067 [US3] Página `/ingreso` con la vista `ingreso-caido` para el servicio de ingreso caído, con «Reintentar», en `erp-admin/ingreso/pages/ingreso.page.ts`

### H1-16 Cierre de sesión en la app (app, `android-implementer`)

- [X] T068 [P] [US3] Pruebas `H1_E17_…` de la regla de 12 h (research R10): con y sin conexión, reloj atrasado, ajuste menor de 5 min, reloj adelantado y equipo reiniciado, con el límite aceptado en la spec, en `mobile/core/domain/src/test/kotlin/com/techstore/core/domain/session/SessionLimitTest.kt`
- [X] T069 [P] [US3] Pruebas `H1_E14_…` y `H1_E15_…` (no queda base, token ni clave), cambio de persona y borrado con `NO_ACCESS` en `mobile/core/data/src/androidTest/`
- [X] T070 [US3] Regla `SessionLimit` en `mobile/core/domain/src/main/kotlin/com/techstore/core/domain/session/SessionLimit.kt` y marcas de la sesión cifradas en `mobile/core/security/src/main/kotlin/com/techstore/core/security/SessionClockStore.kt`; se revisa al abrir, al volver a la app y mientras está en pantalla
- [X] T071 [US3] Borrado y ocultamiento según la tabla de `data-model.md` (App) en `mobile/core/data/src/main/kotlin/com/techstore/core/data/session/`; cierre en Keycloak con `id_token_hint` si hay conexión
- [X] T072 [US3] Botón de cerrar sesión y aviso de sesión vencida en `mobile/feature/session/src/main/kotlin/com/techstore/feature/session/`

**Checkpoint**: los 20 escenarios de US1 a US3 pasan en local, salvo E5, que se demuestra en staging.

---

## Phase 6: User Story 4 - Publicar y vigilar staging (Priority: P2)

**Goal**: lo aprobado llega solo a staging, y lo que falla no avanza.

**Independent Test**: publicar un cambio visible, proponer uno con una prueba rota y detener una copia del servidor con la web en uso.

H1-18 no espera a US1: empieza al cerrar H1-04.

### H1-18 Verificaciones de la base (base, `devops-agent`)

- [X] T073 [US4] Verificación de cada PR con un único resultado `verificar`: `mvn -B verify` con las pruebas de arquitectura y las puertas de RNF-24, lint y ejemplos del contrato, índice de documentos, dependencias vulnerables y búsqueda de secretos, en `.github/workflows/verificar.yml`; permisos mínimos y acciones fijadas por SHA
- [X] T074 [P] [US4] Imagen del servidor sin usuario root y con `/health` en `backend/Dockerfile`

### H1-19 Verificaciones de web y app (web y app, `devops-agent`)

Necesita GitHub Pro o Team y la cuenta aparte para los PR de agentes.

- [ ] T075 [US4] Prueba `H1-E22` que abre tres PR de prueba (prueba rota, límite violado y secreto falso), comprueba que GitHub no deja integrarlos, los cierra y borra sus ramas, en `tests/e2e/test_h1_publicacion.py`; la lanza una persona, porque escribe en GitHub
- [X] T076 [P] [US4] Verificación de la web (lint con las puertas de RNF-24, pruebas, build, cliente generado sin diferencias, dependencias y secretos) en `web/.github/workflows/verificar.yml`
- [X] T077 [P] [US4] Verificación de la app (`testDebugUnitTest`, ktlint, detekt, Android Lint, duplicación, cobertura, pruebas `androidTest` en un emulador con Android 10, límites de módulos, dependencias y secretos) en `mobile/.github/workflows/verificar.yml`
- [ ] T078 [US4] Proteger `main` en los tres repositorios (resultado `verificar`, rama al día con `main` y una aprobación, del dueño si cambia `.github/`, sin excepciones) con la confirmación de una persona, y documentarlo en `infra/README.md`
- [ ] T079 [US4] Ejecutar la prueba `H1-E22` de `tests/e2e/test_h1_publicacion.py` y dejar los enlaces de los PR en `specs/005-h1-esqueleto-andante/quickstart.md`

### H1-20 Servicios de staging (base, `devops-agent`)

Necesita el VPS asegurado y el dominio.

Archivos listos y probados en local (22/12/2026, [guía](../../infra/dokploy/README.md)). Las tareas se marcan al instalarlos en el VPS. El WAF de T082 espera una decisión: el plugin de ADR-018 tumba Traefik.

- [ ] T080 [US4] Medir la memoria del VPS con sus servicios actuales y estimar la de staging en `infra/README.md`; si no alcanza, detenerse y avisar para ampliarlo (research R14)
- [ ] T081 [US4] PostgreSQL, MongoDB y Keycloak de staging, sin puertos públicos salvo Keycloak por Traefik, secretos en Dokploy y cuentas ficticias creadas con `infra/keycloak/crear-cuentas.ps1`, la página de ingreso de `infra/keycloak/themes/techstore` dentro de la imagen de Keycloak y comprobada en staging, porque si falta Keycloak muestra la suya sin avisar, límite por IP en `/oauth2/**` y `/login/oauth2/**`, registro de Traefik sin los parámetros de la dirección, en `infra/dokploy/servicios.yml`
- [ ] T082 [US4] Rutas de research R4, HTTPS, límite de peticiones y WAF en solo detección (ADR-018) en `infra/dokploy/traefik/`; la consola de administración de Keycloak solo por Tailscale
- [ ] T083 [US4] Registros sin datos personales: Traefik sin parámetros de la dirección ni cabeceras, WAF sin cuerpos y Keycloak sin usuarios en sus eventos de consola, en `infra/dokploy/traefik/` e `infra/keycloak/realm-techstore.json`

### H1-21 Publicar el servidor (base, `devops-agent`)

- [ ] T084 [US4] Prueba `H1-E24` que publica en staging una imagen que no arranca y comprueba que sigue el digest anterior, que la web responde y que salió el aviso, en `tests/e2e/test_h1_publicacion.py`
- [ ] T085 [US4] Dos copias del servidor, con la nueva en marcha antes de detener la anterior, `/health` y vuelta atrás automática, en `infra/dokploy/backend.yml`. Antes, `/health` deja de depender de PostgreSQL, como ya pasa con MongoDB: hoy una caída de 30 s marca enfermas las dos copias. Con límite de memoria (Java usa el 75 % de él) y más de 30 s para apagarse
- [ ] T086 [US4] Al integrar en `main`: construir, subir a `ghcr.io`, publicar por digest a través de Tailscale, confirmar la versión en marcha y avisar a Slack si salió bien o mal, en `.github/workflows/publicar.yml`; los secretos de publicar, en un entorno de GitHub limitado a `main`, para que un PR no pueda leerlos, y se publica la misma imagen que se revisó
- [ ] T087 [US4] Ejecutar la prueba `H1-E24` de `tests/e2e/test_h1_publicacion.py` y dejar el resultado en `specs/005-h1-esqueleto-andante/quickstart.md`

### H1-22 Publicar la web y la app (web y app, `devops-agent`)

- [ ] T088 [US4] Prueba `H1-E23`: Ana sigue en la web mientras se detiene una copia y mientras se publica una versión, en `tests/e2e/test_h1_staging.py`
- [ ] T089 [US4] Prueba `H1-E21` que toma un PR integrado, comprueba su aprobación y sus verificaciones, y mide el tiempo hasta que su versión está en staging y sale el aviso (15 min como máximo), para la web y el servidor, en `tests/e2e/test_h1_publicacion.py`
- [ ] T090 [P] [US4] Imagen de la web con sus cabeceras de seguridad, `index.html` sin caché y publicación con aviso a Slack en `web/Dockerfile`, `web/nginx.conf` y `web/.github/workflows/publicar.yml`
- [ ] T091 [P] [US4] Instalable de prueba de la variante `staging`, firmado con una clave guardada en GitHub, y aviso a Slack en `mobile/.github/workflows/publicar.yml`
- [ ] T092 [US4] Pruebas de navegador contra staging después de cada publicación del servidor o la web, con aviso a Slack si fallan, en `.github/workflows/e2e-staging.yml`; sin las que escriben en GitHub o detienen copias
- [ ] T093 [US4] Ejecutar las pruebas `H1-E21` y `H1-E23` con un cambio visible en la web y otro en el servidor, y dejar los tiempos en `specs/005-h1-esqueleto-andante/quickstart.md`

**Checkpoint**: un cambio aprobado llega a staging sin pasos manuales.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: H1-23, aceptación en staging (base, `qa-engineer`).

- [ ] T094 [P] Pruebas `H1-E5` (el nombre nuevo de Miraflores se ve al recargar) y `H1-E25` (con el código de un error se encuentra su registro, sin datos personales) en `tests/e2e/test_h1_staging.py`
- [ ] T095 [P] Medir SC-002 con 100 ingresos por canal: la web en `tests/e2e/medir_ingresos.py` y la app con UI Automator en `mobile/app/src/androidTest/kotlin/com/techstore/app/LoginTimeTest.kt`, con el límite de peticiones ajustado solo para esa medición
- [ ] T096 [P] Verificar que los 26 escenarios tienen una prueba automática que los cita en los tres repositorios (SC-007) en `tools/docs/verificar_escenarios.py`
- [ ] T097 [P] Correr las pruebas web en las dos últimas versiones de Chrome, Edge y Firefox (RNF-14) en `tests/e2e/conftest.py`
- [ ] T098 Una persona levanta el sistema completo en menos de 30 minutos con la guía de `infra/README.md`, `web/README.md` y `mobile/README.md` (SC-006, FR-016)
- [ ] T099 Ejecutar `specs/005-h1-esqueleto-andante/quickstart.md` completo en staging y anotar ahí SC-001 a SC-007, con 5 publicaciones seguidas (SC-004) y 5 pruebas de continuidad (SC-005)
- [x] T101 [US1] Botón apagado hasta completar y aviso por campo en `infra/keycloak/themes/techstore/login/`, con sus pruebas `H1-E26` en `tests/e2e/test_h1_pagina_ingreso.py`
- [ ] T100 Actualizar `CHANGELOG.md` y `docs/02-diseno-sistema.md` si algo cambió, regenerar `docs/indice-spec.md` y avisar a `#techstore-avisos`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup** y **Foundational**: el orden lo dan las dependencias entre H1-NN del [plan](plan.md#historias-de-implementación).
- **US1**: H1-03, 05 y 09 → H1-06 → H1-10. H1-17 espera las vistas de ingreso.
- **US2**: H1-06 → H1-07; con H1-13 → H1-14 → H1-15.
- **US3**: H1-10 → H1-11; H1-15 → H1-16.
- **US4**: H1-04 → H1-18 → H1-19 y H1-20; H1-07 y H1-20 → H1-21 → H1-22, que también espera H1-10, 16 y 19.
- **Polish**: H1-11, 17 y 22.

### Within Each User Story

- Pruebas primero, fallando; luego dominio → casos de uso → adaptadores → pantalla.
- `web/libs/auth/`, `mobile/feature/session/`, `mobile/core/data/` e `infra/README.md` los tocan varias historias: una a la vez sobre esos archivos.

### Parallel Opportunities

- H1-01 con H1-02.
- Tras H1-02: servidor (H1-04, 05), web (H1-08, 09) y app (H1-12, 13) a la vez. H1-04 espera también a H1-01.
- H1-03 con H1-04 y 05; H1-18 con H1-05 a 07; H1-10 y 11 con H1-14 a 16.
- H1-06 y H1-07 nunca a la vez: comparten la seguridad.

## Parallel Example: después de H1-02

```text
backend-implementer: H1-04 → H1-05 → H1-06 → H1-07
angular-implementer: H1-08 → H1-09 → H1-10 → H1-11
android-implementer: H1-12 → H1-13 → H1-14 → H1-15 → H1-16
devops-agent:        H1-03 → H1-18 → H1-20 → H1-19 → H1-21 → H1-22
```

## Implementation Strategy

### MVP First (US1)

1. H1-01 a H1-06, H1-08 y H1-09.
2. H1-10: Ana y Luis ingresan en la web local.
3. **Validar** antes de seguir con la app.

### Incremental Delivery

1. MVP → demostración en local.
2. US2 y US3 → web y app completas en local.
3. US4 → staging, en paralelo desde H1-18.
4. H1-23 → revisión del Sprint 2, el 29/01/2027.

## Notes

- El orden de las fases no frena el camino más largo del plan: H1-07 puede empezar al cerrar H1-06, sin esperar H1-10.
- `contracts/` solo lo edita `contract-designer` (H1-02).
- Proteger `main`, contratar servicios y crear cuentas externas lo decide y confirma una persona.
