# Research: Usuarios, perfiles y permisos (CU-19)

Decisiones de la fase 0. Lo de Keycloak se comprobó el 2026-12-16 con un Keycloak 26.8.2 real y descartable, partiendo de `infra/keycloak/realm-techstore.json`.

## R1. Qué módulo hace cada cosa
- **Decisión:** `identity` (nivel 2) es dueño de usuarios, perfiles, permisos, asignaciones y designaciones. El módulo nuevo `audit` (nivel 14) escucha sus eventos, guarda el registro y sirve el historial. `channels` (nivel 15) pone la sesión y entrega a `identity` los datos del ingreso.
- **Inversión de dependencias:** `identity.api` declara `OpenSessions` (sesiones web abiertas de una persona) y `channels` la implementa, porque ningún módulo depende de `channels`.
- **Por qué:** respeta el orden de `docs/02` §2.1 y no crea ciclos.

## R2. Autorización sin caché
- **Decisión:** el `AuthorizationContext` se arma desde PostgreSQL una vez por solicitud y vive solo en ella. No se guarda en MongoDB.
- **Por qué:** H1 ya lee la persona de PostgreSQL en cada solicitud. Son dos consultas por índice sobre unas 300 personas y 50 perfiles; leer la caché de MongoDB costaría otra consulta parecida. Sin caché, todo cambio rige en la siguiente solicitud (FR-004, SC-002) y no hay invalidación que pueda fallar.
- **Cambia lo escrito:** `docs/02` §3.2 y ADR-015 preveían esa caché. Quedan precisados en esta rama; la aprueba quien aprueba el plan. Se agrega si una medición muestra más de 20 ms por solicitud en armar el contexto.
- **Alternativa:** la caché prevista, con `expiresAt`, versión y borrado por eventos.

## R3. Contexto de autorización
- **Decisión:** `AuthorizationContext(userId, administrator, branches, strongLogin)`. `branches` es un mapa de sucursal a `BranchGrants(permissions, limits)`, ya sumado con RN-23: se juntan las acciones y rige el mayor límite.
  - El Administrador recibe todas las sucursales activas, también las nuevas (FR-018).
  - Sin ingreso con código, los permisos sensibles no entran al contexto (FR-025). Así ningún caso de uso tiene que recordarlo.
  - Todo usuario activo tiene `self:view` y `session:close`.
- **Cómo se pide:** `hasPermission(#branchId, 'Branch', 'sale:void')` mira esa sucursal; `hasPermission(null, 'product:view')` pide tenerlo en alguna. Las listas reciben `ctx.branchesWith(permiso)` y filtran por ellas (E5).
- **Administrador sin comparar nombres:** la columna `profile.code` vale `ADMIN` solo en ese perfil inicial. El nombre se puede cambiar sin efecto.

## R4. Catálogo de permisos declarado en el código
- **Decisión:** cada módulo publica un bean `AppModuleDefinition` (código, nombre, grupo y orden en el menú, permisos, límites y pares incompatibles). Cada permiso dice su acción, si es sensible y a qué perfiles iniciales llega de fábrica (`InitialProfile`).
- **Al arrancar:** `SyncPermissionCatalog` compara con la base bajo un bloqueo (hay dos réplicas). Agrega lo nuevo y se lo da solo a los perfiles iniciales que declara; marca como retirado lo que ya no existe, y deja de valer en todos los perfiles. Se conserva quién lo tenía: si vuelve, cada perfil queda como lo dejó la tienda. Al final quita lo que un perfil ya no puede tener: lo que pasó a ser solo del Administrador y las acciones de un módulo sin su permiso para ver. Cada cambio publica `ProfileChanged` con «el sistema» como autor (FR-009, casos límite).
- **Límites:** `DISCOUNT_PCT`, `VOID_AMOUNT` y `RETURN_AMOUNT` los declarará `sales`; `PO_APPROVAL_AMOUNT`, `purchasing`. Se guardan desde ahora con los valores del prototipo aprobado, pero se muestran cuando exista su módulo (FR-010).
- **Módulos de esta historia:** Usuarios y Perfiles y permisos. El menú muestra Usuarios con `user:view` o con `profile:assign`, para la persona designada (E45).
- **Pruebas:** Compras, Finanzas y los demás módulos de los escenarios se declaran en `src/test` (`SampleModules`) y no llegan al servidor publicado.

## R5. Pantallas sin reglas propias
- **Decisión:** el servidor entrega lo que la pantalla necesita para avisar:
  - `getPermissionCatalog`: módulos, acciones, límites y pares incompatibles;
  - `previewProfileChange` y `previewUserProfiles`: lo que se gana y se pierde, personas afectadas y quién necesitará código (FR-011, FR-017);
  - `allowedActions` y `blockedReason` en cada perfil y usuario, para apagar botones con su motivo.
- Comparar perfiles y «Ver como este perfil» se calculan en la web con esos mismos datos (FR-014): no muestran nada que no esté ya en la respuesta.
- **Por qué:** una regla repetida en la web se desactualiza; el servidor la revisa igual al guardar.

## R6. Un cambio de accesos a la vez
- **Decisión:** todo caso de uso que cambia perfiles, asignaciones, designaciones o estado toma el mismo `pg_advisory_xact_lock` al empezar, vuelve a leer el contexto de quien actúa y recién entonces decide.
- **Por qué:** la regla de «al menos un Administrador» mira varias filas y `version` no la protege. Si dos Administradoras se quitan el perfil a la vez, la segunda ya no lo es cuando le toca y se rechaza. Son pocos cambios al día: la espera no se nota.
- **Además:** `If-Match` con `version` en perfiles y usuarios. Si no coincide, 409 con quién lo cambió y a qué hora (FR-030). Sin cabecera, 428. Reenviar lo mismo que ya está guardado responde 200 sin cambios, como en la spec 004.

## R7. Salvaguardas y reglas de no dar más de lo que se tiene
Reglas de dominio puras, sin Spring, en `identity/domain/policy`; las usan los casos de uso y las vistas previas.
- **`AdministratorPolicy`** (RN-25): siempre queda una persona activa con Administrador; nadie se lo quita a sí misma ni se da de baja; ese perfil conserva todas las acciones de Usuarios y de Perfiles y permisos y no se desactiva.
- **`NoEscalationPolicy`** (RN-28), para quien no es Administrador:
  - todos los permisos y límites del perfil, antes y después, están entre los suyos en cada sucursal donde lo usa alguien; si nadie lo usa, en alguna de las suyas;
  - ninguno es de Perfiles y permisos;
  - no edita ni desactiva un perfil que usa ella o alguien de otra sucursal;
  - no cambia sus propios perfiles ni asigna fuera de sus sucursales.
- **`SensitiveAccountPolicy`** (FR-028): solo el Administrador maneja a quien tiene accesos delicados. Los demás, solo a personas cuyas sucursales están todas entre las suyas.
- `profile:delegate` solo existe en el perfil Administrador: el catálogo lo marca `administratorOnly` y el servidor rechaza incluirlo en otro.

## R8. Registro que no se puede cambiar
- **Decisión:** una sola tabla, `audit.audit_entry`. El historial por perfil y por persona se lee de ahí, así no hay dos versiones de lo ocurrido.
  - **Inalterable:** un disparador de la base rechaza `UPDATE`, `DELETE` y `TRUNCATE`. Cada fila lleva un HMAC-SHA256 que incluye el de la fila anterior; la clave va en `TECHSTORE_AUDIT_KEY`, fuera de la base. Quien altere la base por fuera no puede recalcular la cadena (E56).
  - **En orden:** la fila única `audit.audit_head` se bloquea al agregar y guarda la última posición con su propio sello; así también se nota si borran el final.
  - **Revisión:** `VerifyAuditTrail` recorre la cadena cada noche y registra un error si algo no coincide.
- **Cómo llega un cambio:** por los eventos de R9. El historial se actualiza un instante después de guardar; la pantalla lo vuelve a pedir al abrirlo.
- **Intentos rechazados (FR-037):** el manejador común de errores llama a `AuditApi.recordDenied` con cada 403 por permiso o por las reglas de R7, en una transacción propia, porque la del cambio se deshizo. Vale para todos los módulos que lleguen.
- **Equipo:** canal y navegador («Chrome en Windows», «App»). El equipo registrado se agrega con el registro de dispositivos.
- **Alternativa:** un historial propio en `identity`, como `catalog.change_log` de la spec 004. Habría dos registros del mismo cambio. La spec 004 puede seguir este camino cuando se construya.

## R9. Eventos con entrega asegurada
- **Decisión:** `spring-modulith-starter-jdbc`, con su tabla `event_publication` en el esquema `platform`, creada por Flyway. `identity` publica `ProfileChanged`, `UserProfilesChanged` y `UserAccountChanged` en la transacción del cambio.
- **Consumidores:** `audit`, y dentro de `identity` el que lleva el estado a Keycloak (R11). Todos son idempotentes por `eventId`.
- **Reintento:** un trabajo cada minuto vuelve a entregar lo pendiente. Los trabajos usan ShedLock (`platform.shedlock`), que la spec 004 ya preveía, para correr en una sola réplica.

## R10. Código del celular en Keycloak
- **Decisión:** flujo de ingreso propio, `techstore-ingreso`: contraseña; después, código si la persona tiene el rol `codigo-celular`, o si no lo tiene pero ya conectó su celular. El rol llega por el grupo `codigo-celular`. Los códigos son de 6 números, 30 segundos y un solo uso.
- **Comprobado:**
  | Caso | Resultado |
  |---|---|
  | Sin el grupo y sin celular | Entra solo con contraseña |
  | Con el grupo y sin celular | Obliga a conectarlo antes de entrar (E33) |
  | Código incorrecto, vencido o ya usado | Se rechaza (E34). El anterior y el siguiente también sirven (`otpPolicyLookAheadWindow: 1`, FR-026), por si el reloj del celular está atrasado o adelantado; uno más viejo está vencido |
  | Sale del grupo con el celular conectado | Se lo sigue pidiendo (caso límite) |
  | Se borra su celular | El código viejo deja de servir (E36) |
- **Cómo sabe el servidor que hubo código:** el token trae `amr` con `otp`. La excepción es la primera vez: al conectar el celular, `amr` trae solo `pwd`. Keycloak fija `auth_time` al terminar ese paso, así que el ingreso también es fuerte si la credencial del celular se creó antes de `auth_time` y dentro de los 30 minutos que dura un ingreso. Se pregunta a Keycloak una sola vez, al entrar, y la fecha queda en `app_user.phone_connected_at`. En la web el resultado va en la sesión; en la app se compara esa fecha con el `auth_time` del token, sin otra llamada. Con o sin código, el ingreso solo es fuerte si Keycloak confirma un celular conectado: pudo escribir el código justo antes de que se lo quitaran.
- **Un solo celular por persona:** si Keycloak guarda más de uno, se queda el primero y se cierran todas las sesiones. El otro lo pudo conectar alguien que solo sabe la contraseña, con una página que dejó abierta antes.
- **Si el grupo llega tarde:** la persona entra sin código y sus accesos delicados no funcionan (R3). El error nunca abre un acceso (SC-007).
- **Alternativa:** pedir el código dos veces en el primer ingreso; confunde sin aportar seguridad.

## R11. El servidor administra cuentas en Keycloak
- **Decisión:** cliente de servicio `techstore-identity`, detrás del puerto `AccountProvider`. Roles: `manage-users`, `view-users`, `query-groups` y `view-events`. Keycloak 26.8 exige además el alcance `kc-admin-api` con el destinatario de la API de administración (`oidc-admin-api-audience-mapper`); sin ambos responde 401.
- **Comprobado:** crea, desactiva, cambia contraseña, quita el celular, lee y cierra sesiones, y desbloquea. Recibe 403 si intenta cambiar el realm, los clientes o darse más permisos.
- **Riesgo:** quien tenga su clave puede cambiar cualquier contraseña. Va solo en variables de entorno, la API de administración no se publica a internet (el servidor la llama por `TECHSTORE_KEYCLOAK_ADMIN_URL`, la dirección interna) y `security-reviewer` revisa la historia.
- **Orden de cada operación:**
  | Operación | Primero | Después |
  |---|---|---|
  | Dar de baja, cerrar sesiones, cambiar perfiles | PostgreSQL: rige ya en el ERP | Keycloak, por evento y con reintento |
  | Dar contraseña, quitar celular, desbloquear | Keycloak: si falla, no cambió nada | PostgreSQL, con su evento. Al quitar el celular, el corte de sesiones del ERP se escribe también justo después de cerrarlas en Keycloak y antes de borrar el celular: si después falla la base, repetir daría 409 y las sesiones web seguirían abiertas |
  | Corregir correo | Keycloak | PostgreSQL |
  | Reactivar | Keycloak: contraseña y después el ingreso | PostgreSQL. Si no se guarda, Keycloak vuelve a quedar apagado |
- Al cambiar el correo o el estado solo viaja eso: Keycloak guarda la ficha entera que recibe, y devolverle «acciones pendientes» leídas antes haría permanente una contraseña temporal dada en ese momento.
- Dos «Dar contraseña» a la vez: vale la última; con volver a darla se arregla. La pantalla evita el doble envío (T077).
- Ninguna llamada ocurre con una transacción abierta. Si Keycloak no responde en 5 s: 503 `IDENTITY_PROVIDER_UNAVAILABLE` y la pantalla dice que se intente otra vez.

## R12. Crear una cuenta sin duplicarla
- **Decisión:** `Idempotency-Key` obligatoria, guardada en `app_user.creation_key` con la huella del contenido.
  1. Si la clave ya creó una cuenta, devuelve esa cuenta, sin contraseña: Elena da otra (E22).
  2. Crea la cuenta en Keycloak sin contraseña, con el atributo `erp_key`. Sin contraseña nadie entra.
  3. Guarda en PostgreSQL la persona, sus perfiles y el evento.
  4. Pone la contraseña temporal y la devuelve.
- Si Keycloak dice que el usuario existe y PostgreSQL no lo conoce, quedó de un intento cortado: se adopta si tiene `erp_key`; si no, `USERNAME_TAKEN`.
- **Comprobado:** un usuario repetido da 409; Keycloak guarda el usuario en minúsculas, así que «JRamos» choca con «jramos» (E21).
- **Correos repetidos:** se permiten (`duplicateEmailsAllowed`), porque la especificación no los prohíbe y nadie entra con el correo. La recuperación por correo, en la spec siguiente, parte del usuario.

## R13. Contraseña temporal
- **Decisión:** cuatro palabras al azar de una lista de 2 048 y dos números («cable-mesa-74-lima»), con `SecureRandom`: unos 50 bits, fácil de dictar. Se devuelve una vez con `Cache-Control: no-store` y no se escribe en registros ni eventos.
- **Vence en 24 horas:** Keycloak no lo trae. `identity.temporary_password` guarda el vencimiento; un trabajo cada minuto borra la credencial vencida si la persona todavía no creó la suya (sigue con `UPDATE_PASSWORD`) y si se creó antes de vencer: una dada en ese momento se queda. Comprobado: desde ahí ve «Usuario o contraseña incorrectos», como pide el caso límite.
- **Comprobado:** obliga a crear una propia, rechaza la que incluye el usuario y la temporal deja de servir al terminar (E19, E20). Si la persona cierra antes de crear la suya, puede volver a empezar dentro de las 24 horas.

- **También desbloquea:** quien la olvidó suele llegar bloqueado y, comprobado, Keycloak no lo dejaría entrar con la nueva hasta 15 minutos después (E40). Pide el mismo permiso que desbloquear.
- **Riesgo abierto:** Keycloak no cierra los ingresos a medio terminar. Quien ya escribió la contraseña anterior y dejó abierta «Crea tu contraseña» puede enviarla después de que se dio otra, y queda la suya (comprobado). Necesita conocer la contraseña anterior y que esa página siga vigente; con accesos delicados se le pide además el celular. Cerrarlo exige una extensión de Keycloak: lo decide una persona antes de salir a producción.
- **Plazo de la página, decidido el 2026-12-29:** «Crea tu contraseña» y «Conecta tu celular» vencen a los 5 minutos (`accessCodeLifespanUserAction`), el valor propio de Keycloak, ahora escrito en el realm. No se baja: las dos páginas comparten el plazo, y conectar el celular puede exigir instalar una aplicación.
- **Los plazos no cierran el riesgo (medido con Keycloak 26.8.4):** sin tocarla, la página vence a los 5 minutos; cada recarga vuelve a empezar la cuenta. Con un plazo de 1 minuto y un máximo de 2 para todo el ingreso (`accessCodeLifespanLogin`), una página recargada cada 40 segundos todavía dejó crear la contraseña a los 3 minutos. Siguen quedando dos salidas: la extensión o aceptar el riesgo por escrito.

## R14. Cerrar sesiones en un minuto
- **Decisión:** `app_user.sessions_valid_from`. Toda sesión web o token de la app con un ingreso anterior a esa hora recibe 401 `SESSION_EXPIRED` en la siguiente solicitud. La mueven: cerrar sesiones, dar contraseña, quitar el celular, dar de baja y reactivar.
- **Por qué:** vale en las dos réplicas y en la app sin buscar sesión por sesión, y ninguna sesión vieja revive (E43). Además se cierran en Keycloak, para que la app no renueve su token.
- **Lista de sesiones (FR-019):** las web salen de MongoDB por el índice de persona de Spring Session; las de la app, de Keycloak. La sesión web suma `login_at`, `strong` y `client`. Las abiertas antes de publicar esto valen como ingreso sin código.

## R15. Bloqueo por intentos
- **Decisión:** lo lleva Keycloak: 5 fallos, 15 minutos (`waitIncrementSeconds` pasa de 60 a 900). Los códigos incorrectos cuentan igual.
- **Comprobado:** aun con la contraseña correcta no entra, también con cinco fallos muy rápidos, y `identity` lo desbloquea al instante. El mensaje es el mismo si el usuario no existe.
- **«Espera 15 minutos» (E38):** Keycloak muestra siempre «Usuario o contraseña incorrectos». La página cuenta los fallos de ese usuario en esa pestaña (`sessionStorage`) y muestra el aviso al quinto, exista o no la cuenta. Desde otro equipo se ve el mensaje de siempre, como pide el caso límite.
- **Lista de usuarios:** Keycloak no lista bloqueados. Se leen sus eventos de bloqueo de los últimos 15 minutos y se confirma cada uno. Keycloak guarda solo ese tipo de evento, por un día. Si no responde, la lista sale igual, sin el dato.

## R16. Datos que se guardan de cada persona
- **Decisión:** `app_user` suma usuario, correo, `phone_connected_at`, `last_login_at`, `sessions_valid_from` y `updated_by`. Se actualizan al entrar por la web o con el primer token nuevo de la app.
- **Por qué:** ordenar y filtrar la lista (E26) exige tenerlos en PostgreSQL; preguntar a Keycloak por cada fila serían 300 llamadas.
- **Búsqueda:** `search_key` sin tildes ni mayúsculas. Con 300 filas no lleva índice de texto: PostgreSQL no lo usaría. Es la excepción a «cada búsqueda llega con su índice» (`docs/02` §2.4) y se revisa con la prueba de SC-006.

## R17. La web se entera sin volver a entrar
- **Decisión:** la web pide `getMyAuthorization` al abrir, al volver a la pestaña, al recibir un 403 y cada 50 segundos mientras la persona usa la pantalla (FR-004).
- **Por qué no siempre:** cada consulta alarga la sesión de 30 minutos. Si se preguntara sin nadie delante, la sesión no vencería nunca (H1). Quien vuelve después de una pausa recibe su menú nuevo con el primer toque.
- **Lo escrito no se pierde:** un 403 al guardar muestra el aviso y deja el formulario como está (caso límite).

## R18. Primera Administradora y recuperación
- **Decisión:** el mismo `jar` acepta `--techstore.admin=crear` y `--techstore.admin=recuperar`, sin abrir puertos. Usan los casos de uso normales, con «Equipo técnico» como autor, e imprimen la contraseña temporal una sola vez en la consola.
- **Por qué:** pasa por las mismas reglas y deja registro (caso límite). Un script directo a la base no podría firmar la fila del registro.
- `crear` solo funciona si no hay ningún Administrador activo. `recuperar` da una contraseña temporal y quita el celular de un Administrador.

## R19. Datos de H1
- `user_branch` desaparece: las sucursales salen de los perfiles (FR-005). Las personas ficticias de H1 reciben un perfil en sus sucursales y las pruebas de H1 se ajustan como anota la spec 005.
- La migración pone a las filas de H1 un usuario y el perfil Vendedor provisionales; la semilla los cambia por los mismos de una base nueva y, si alguna queda, se corrige sola en su siguiente ingreso con el usuario del token.
- Quitar `user_branch` deja sin servicio a la versión anterior mientras se publica. Todavía no hay producción: en staging se publica con una parada corta.
- `tools/usuarios/desactivar-usuario.ps1` se borró al llegar la pantalla que da de baja (US6, T078).

## R20. Errores por campo
- **Decisión:** primer uso de `ValidationProblem` (RNF-29). El manejador común traduce los errores de Bean Validation, y `BusinessException` acepta errores por campo para las reglas que necesitan la base.
- **Choques:** 409 para lo que ya existe o cambió; 403 para lo que la persona no puede, con un `code` que dice la razón; 422 para datos mal escritos, también un valor de otro tipo; 400 solo si el cuerpo no se puede leer o falta una cabecera obligatoria.
