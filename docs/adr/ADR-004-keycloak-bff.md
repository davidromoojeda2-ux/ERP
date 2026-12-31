# ADR-004 Keycloak como proveedor de identidad; patrón BFF para la web y AppAuth con PKCE en la app

| Campo | Valor |
|---|---|
| Estado | **Aceptada** el 2026-12-05 por la persona responsable del proyecto, con cuatro precisiones de la decisión. La precisión 5 se agregó el 2026-12-07 a su pedido. La precisión 6 se aprobó el 2026-12-16 con el plan de CU-19 y la 7, el 2026-12-30 con el de Mi cuenta (CU-08). `security-reviewer` revisa la configuración del realm en el Sprint 3 |
| Fecha | Propuesta: 2026-12-04 · Aceptada: 2026-12-05 |
| Requisitos | RF-SEC-01, RF-SEC-02, RF-SEC-07, RF-SEC-08, RF-SEC-09, RF-SEC-11, RF-SEC-12, RF-SEC-18, RNF-08, RNF-09; `docs/02` §3.1 |
| Relacionados | ADR-014 (Keycloak solo autentica; perfiles en `identity`), ADR-015 (Keycloak en Dokploy; sesiones del BFF en MongoDB), ADR-003 (app nativa), ADR-005 (sincronización autenticada por el dispositivo), ADR-009 (esquemas del ERP) |

## Contexto
El negocio fijó una capa dedicada de autenticación con Keycloak y Spring Security (`docs/01` §1.3). Falta registrar cómo se usa en cada cliente. Necesidades:
- Inicio de sesión con OpenID Connect, MFA con TOTP para quien tenga permisos sensibles, bloqueo por intentos fallidos y cierre de sesiones de un usuario (RF-SEC-01, 02, 09, 11).
- Web: inactividad máxima de 30 min. POS: turno de hasta 12 h con desbloqueo por PIN (RNF-09).
- Cuentas de servicio para integraciones (RF-SEC-12).
- OWASP ASVS nivel 2 y secretos fuera del código (RNF-08).
- Los permisos viven en `identity`, no en el proveedor de identidad (ADR-014).

Si no se decide, la web guardaría tokens en el navegador (expuestos a XSS) y cada cliente resolvería la sesión a su manera.

## Opciones
**Proveedor de identidad**

| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| **Keycloak autoalojado** | Código abierto (Apache 2.0); OIDC, MFA, políticas de contraseña y bloqueo incluidos; grupos para exigir TOTP; corre en el mismo Dokploy (ADR-015); los datos personales quedan en la infraestructura propia (Ley 29733) | Hay que operarlo: actualizaciones, base de datos y respaldo, tema de login en español | Medio: una pieza más que mantener, pero ahorra ~1 sprint frente a construir el login (`docs/03` §6) |
| Proveedor gestionado (Auth0, Okta, Entra ID, Cognito) | Sin operación propia; alta disponibilidad del proveedor | Cobro por usuario activo; datos de identidad fuera de la infraestructura propia; dependencia del proveedor | Medio: costo recurrente y transferencia internacional de datos |
| Login propio con Spring Authorization Server | Control total | Construir y mantener MFA, recuperación, bloqueo y pantallas | Alto: seguridad crítica escrita a mano |

**Sesión en la web**

| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| SPA con tokens en el navegador (PKCE en JavaScript) | Sin estado en el servidor | Tokens alcanzables por XSS; renovación silenciosa frágil con las restricciones de cookies de terceros | Alto para un ERP con sueldos y datos personales |
| **BFF: el backend es el cliente OIDC confidencial** | El navegador solo tiene una cookie `HttpOnly; Secure; SameSite=Strict`; los tokens nunca llegan a JavaScript; CSRF con token de doble envío | Sesión con estado en el servidor (MongoDB, ADR-015); hay que replicarla entre réplicas | Bajo |

## Decisión
Se decide:
- **Keycloak autoalojado** como proveedor de identidad (usuario, contraseña, MFA, bloqueo, sesiones), con el realm `techstore` exportado sin secretos en `infra/keycloak/`. Solo autentica: perfiles, permisos y límites viven en `identity` (ADR-014).
- **Web con patrón BFF**: Spring Security `oauth2Login` como cliente confidencial; sesión por cookie guardada en MongoDB; inactividad de 30 min.
- **App con Authorization Code + PKCE** usando AppAuth; access token de 5 min y refresh token rotativo, ambos cifrados con Android Keystore. Tras el login completo, el turno se desbloquea con PIN de 6 dígitos hasta 12 h.
- **Integraciones con Client Credentials** y alcances mínimos.
- **MFA TOTP por grupo de Keycloak**: `identity` agrega al grupo a quien recibe un permiso sensible (RF-SEC-18).

**Precisiones (2026-12-05)**
1. **Base de Keycloak.** Keycloak usa una base de datos propia (`keycloak`) en la misma instancia de PostgreSQL, con su propio usuario y sin acceso a los esquemas del ERP. Sus migraciones las hace Keycloak, no Flyway (ADR-009). El respaldo y la recuperación a un punto en el tiempo son los de la instancia (ADR-015).
2. **Sesión del POS.** El cliente del POS en Keycloak tiene su propia vida de sesión: inactividad y máximo de 12 h, el largo del turno (RNF-09). El máximo por defecto de un realm de Keycloak es de 10 h y cortaría el turno. Al vencer, el cajero hace un login completo; sin conexión, el turno sigue con el PIN (`docs/02` §3.1).
3. **Sincronización autenticada por el dispositivo.** `GET /sync/changes` y `POST /sync/operations` se autentican con la identidad del dispositivo registrado (firma con su clave no exportable del Android Keystore), no con el token del usuario. Así una cola de hasta 72 h se sube aunque haya vencido la sesión del cajero, y el servidor revalida en cada operación los permisos de quien la hizo (ADR-005, ADR-014). El resto de las llamadas de la app usa el token del usuario. El mecanismo exacto (firma de cada petición con marca de tiempo, o un token corto del dispositivo obtenido con un desafío firmado) lo fija el contrato `sync-api.yaml`, con revisión de `security-reviewer`.
4. **Sesiones del BFF.** Se guardan con `org.mongodb:mongodb-spring-session` 4.x, la integración que mantiene MongoDB, alineada con Spring Session 4 y Spring Boot 4. La prueba del Sprint 2 de ADR-015 confirma la versión exacta. Si fallara, el plan B es Spring Session JDBC en el esquema `platform`.
5. **Validación del token de la app (2026-12-07).** La API móvil es un **OAuth2 Resource Server** de Spring Security, separado de la sesión web. Se comparó con preguntarle a Keycloak en cada llamada:

   | Opción | A favor | En contra |
   |---|---|---|
   | **Validar el JWT en el backend con las claves públicas de Keycloak (JWKS)** | Sin llamada a Keycloak por petición; una caída breve de Keycloak no corta las llamadas con un token vigente | Un token ya emitido vale hasta que vence, aunque se cierre la sesión |
   | Introspección en Keycloak | El cierre de sesión se nota al instante | Una llamada extra por petición; si Keycloak cae, se detiene toda la API móvil |

   - **Una cadena de seguridad por API** (`SecurityFilterChain` con `securityMatcher`), según su prefijo:

     | Prefijo | Quién entra | Cómo se autentica |
     |---|---|---|
     | `/api/**` y las rutas de ingreso | Web | Cookie de sesión con CSRF (`oauth2Login`); no acepta `Bearer` |
     | `/mobile/**` | App | `Bearer` con JWT (`oauth2ResourceServer`) y, en cada llamada, la firma del dispositivo registrado (`X-Device-Signature`); sin sesión ni cookies, y por eso sin CSRF |
     | `/sync/**` | Dispositivo registrado | Firma del dispositivo (precisión 3) |
     | `/webhooks/**` | Meta y TikTok | Firma de cada proveedor (ADR-016) |
     | Todo lo demás | Nadie | Se niega, salvo el chequeo de salud interno (control 2) |

     `contract-designer` fija los prefijos en `contracts/`; las propuestas de `specs/` sin prefijo lo reciben al pasar ahí.
   - **Qué se valida:** firma, emisor (`iss`), vigencia (`exp` y `nbf`, con 60 s de tolerancia) y destinatario (`aud` = `techstore-mobile-api`). Ni Keycloak agrega ese `aud` ni Spring lo comprueba por defecto (control 1).
   - **Qué se toma del token:** solo el usuario (`sub`). Los roles y scopes de Keycloak no dan permisos: con `sub` se arma el mismo `AuthorizationContext` que usa la web, y el `PermissionEvaluator` es uno solo para ambas (ADR-014).
   - **Cierre de sesión (RF-SEC-11):** un token ya emitido puede valer hasta 5 min, más la tolerancia. Los dos casos del requisito no esperan ese plazo: el dispositivo perdido se revoca y recibe `401` al instante, y el usuario desactivado en `identity` se rechaza en la siguiente solicitud, porque sus permisos se leen de PostgreSQL cada vez (ADR-014).
   - **Integraciones (RF-SEC-12, Sprint 10):** tendrán su propia cadena y su propio `aud`; su token no sirve en `/mobile/**`.
   - **Control 1, destinatario del token.** Sin él, un token emitido para otro servicio entra en la API móvil.
     - Backend: un bean `OAuth2TokenValidator<Jwt>` con `new JwtAudienceValidator("techstore-mobile-api")`. Spring Boot lo suma a sus validaciones. Va en el código y no en la configuración, porque el valor es el mismo en todos los entornos y así ninguno puede olvidarlo.
     - Keycloak: el export del realm en `infra/keycloak/` lleva un client scope con el mapper *Audience*, asignado por defecto al cliente de la app. Si falta, la app no entra: el error se nota y no abre ningún acceso.
   - **Control 2, cadena final.** Sin ella, Spring Security no protege una ruta que no coincide con ninguna cadena.
     - La última cadena no lleva `securityMatcher`, permite `/health` y termina en `anyRequest().denyAll()`.
     - También permite el despacho interno de errores (`dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()`). Sin eso, los `404` y `500` de las API llegan como `403`. Pedir `/error` directamente sigue negado.
     - Una prueba recorre todas las rutas del backend (`RequestMappingHandlerMapping`) y falla si alguna queda fuera de los prefijos de la tabla.
   - **Pruebas obligatorias en CI desde la primera cadena** (Sprint 2; el plan de CU-08 las lleva a tareas). Responden `401`: un token vencido, de otro emisor, sin `aud` o con otro `aud`, un ID token, la cookie web en `/mobile/**` y un `Bearer` en `/api/**`. Además: una ruta sin cadena propia se niega con cualquier credencial, el inventario de rutas está completo y un token emitido por un Keycloak real (Testcontainers) con el realm del repositorio entra.
   - **Comprobado el 2026-12-07** en un proyecto de prueba descartable con Spring Boot 4.2.0 y un emisor de tokens simulado: con los valores por defecto entraban el token sin `aud`, el de otro servicio y la ruta olvidada; con los dos controles se rechazan. Falta la prueba con un Keycloak real, que llega con el realm.
   - **Comprobado el 2026-12-15 con un Keycloak real** y el realm del repositorio (H1-07, `CredentialMatrixIT`): su token entra y las demás credenciales responden `401`. El validador de `aud` quedó en el `JwtDecoder` propio de `MobileSecurityConfig` y no en un bean suelto, porque el de Spring Boot no limita las consultas de claves a Keycloak.
   - **Dos operaciones sin una persona (2026-12-29, `specs/009` R1, R4 y R8).** `POST /mobile/devices` (usar un código de registro) y `GET /mobile/devices/current` (cómo va el registro) funcionan solo con la firma del dispositivo: quien lo instala puede no tener usuario y nadie escribe su contraseña en un equipo sin aprobar.
     - Tienen su propia cadena, con esas dos rutas y métodos exactos, antes que la de `/mobile/**`. No miran el token y, si llega uno, solo entra en lo que se firma.
     - Su único permiso es `device:enroll`, que no se ofrece en los perfiles ni recibe una persona.
     - La firma es por solicitud: ECDSA P-256 sobre el método, la dirección, la hora, un número de un solo uso, el cuerpo y las cabeceras que cambian el resultado (`contracts/device-signature.md`). `/sync/**` usará la misma.
   - **Excepción temporal de H1** (spec 005, aprobada el 2026-12-07): hasta el registro de dispositivos del Sprint 3, `/mobile/**` funciona sin la firma del dispositivo solo en local y staging, con cuentas ficticias. Mientras falte, el servidor arranca solo con el perfil `local` o `staging` (y `test`, el de las pruebas automáticas), nunca con `prod`, sin perfil o con uno desconocido.
   - **Fuera de `contracts/`:** `/health` y las rutas de ingreso `/oauth2/**` y `/login/oauth2/**`, que define Spring. Las cubren las pruebas de las cadenas.
6. **Cliente de servicio para administrar cuentas (2026-12-16, plan de CU-19).** `identity` crea, desactiva y desbloquea cuentas, da contraseñas temporales, quita el celular y cierra sesiones con la API de administración de Keycloak.
   - **Permisos:** solo `manage-users`, `view-users`, `query-groups` y `view-events`. No puede cambiar el realm, los clientes ni darse más permisos: recibe `403` (comprobado con Keycloak 26.8.2).
   - **Riesgo:** quien tenga su clave puede cambiar cualquier contraseña. La clave va en los secretos de cada entorno y la API de administración solo se alcanza desde la red interna.
   - **Código del celular:** el flujo de ingreso `techstore-ingreso` lo pide a quien tiene el rol `codigo-celular` o ya conectó su celular. El servidor comprueba en el token que se usó (`amr`).
   - **Quién decide el acceso:** PostgreSQL. Si Keycloak no responde, lo pendiente se reintenta y ningún acceso se abre de más.
   - Detalle en `specs/007-cu-19-usuarios-perfiles/research.md` R10 a R15.
7. **Cambios de la cuenta propia (2026-12-30, plan de CU-08).** Cada persona cambia su contraseña y su celular desde Mi cuenta. Los datos nuevos se escriben solo en la página de Keycloak, sin extensiones: el ERP la abre con una acción (`kc_action`).

   | Opción | A favor | En contra |
   |---|---|---|
   | **Página de Keycloak con `kc_action`, y el servidor se entera por sus eventos** | La contraseña nunca pasa por el ERP; Keycloak pide la actual y aplica sus reglas y su bloqueo | El servidor se entera hasta 20 segundos después si la persona cierra la ventana |
   | Formulario propio y API de administración | Una sola pantalla | La contraseña pasa por el ERP, que tendría que repetir las reglas y el bloqueo |
   | Extensión de Keycloak que avise al servidor | Aviso inmediato | Código Java que revisar en cada versión de Keycloak |

   - **Clientes para volver:** `techstore-web-account` y `techstore-app-account`. El de la web no tiene alcances y nadie canjea su código. El de la app es el segundo cliente con el destinatario `techstore-mobile-api` (control 1): la app se queda con los tokens nuevos, porque el navegador del teléfono puede haber perdido su sesión.
   - **Sesión conservada:** tras un cambio propio se cierran las demás sesiones y sigue la que se está usando, reconocida por su `sid`. Un cierre del Administrador no conserva ninguna.
   - **Comprobar un código dentro del ERP:** `techstore-code-check` tiene un flujo propio, `techstore-solo-codigo`, que revisa usuario y código, sin contraseña. No tiene alcances: su token no dice de quién es ni entra a ninguna API. La sesión que crea se cierra en el momento.
   - **Riesgo:** quien tenga la clave de `techstore-code-check` puede probar códigos. Lo frenan el bloqueo de 5 intentos de Keycloak y un tope de 5 comprobaciones cada 15 minutos en el ERP. La clave va en `TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET`.
   - **Conectar un celular** necesita un permiso del ERP de 10 minutos y un solo uso. Sin él, el servidor borra el celular nuevo.
   - **Riesgo aceptado, ingreso a medias:** quien ya sabe la contraseña puede dejar abierta la página «Crea tu contraseña nueva» y renovarla. Si después el Administrador da una contraseña temporal, esa página todavía puede reemplazarla, porque Keycloak cierra sesiones pero no ingresos sin terminar. La persona nota que la temporal no le sirve, el historial muestra el cambio y el Administrador da otra. No ocurre cuando la persona cambia su propia contraseña, ni a quien usa código si el Administrador no se lo quita: el ingreso a medias también lo habría pedido.
   - **Pendiente para la firma de equipos:** quien usa una computadora con la sesión de Keycloak abierta puede pedir ahí tokens de la app sin escribir la contraseña (`techstore-app` y `techstore-app-account`). Hoy solo muestran su nombre, perfiles y sucursales. La firma del equipo (R16) lo cierra.
   - Detalle en `specs/009-cu-08-equipos-mi-cuenta/research.md` R17 a R23.

## Consecuencias
- Más fácil: login, MFA y bloqueo sin construirlos; cerrar todas las sesiones de un usuario desde un solo lugar; cumplir ASVS en la web sin tokens en el navegador.
- Más difícil: operar Keycloak (versiones, respaldo de su base, tema en español); coordinar el MFA entre Keycloak e `identity`; la sesión del BFF depende de MongoDB.
- Vigilar: avisos de seguridad de Keycloak y su ciclo de versiones; que ningún cliente web reciba tokens; que cada API nueva tenga su cadena de seguridad y su prueba; tamaño y vida de las sesiones en MongoDB; que la sesión del cliente del POS siga cubriendo el turno.
- Revisar al cierre del Sprint 3 (seguridad) y antes de la Fase 3, cuando los clientes del e-commerce necesiten su propio flujo de identidad.
