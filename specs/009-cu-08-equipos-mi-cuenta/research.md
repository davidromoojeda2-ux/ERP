# Research: Equipos de la app (CU-08, Parte A)

Decisiones técnicas de las historias 1 a 3. Las de la Parte B sin correo están desde R17. Lo que dice «comprobado» se revisó el 2026-12-29 en el código de `develop`, en la fuente enlazada o con una prueba; lo demás se comprueba en la tarea que se indica.

## R1. Cómo demuestra un equipo que es él
- **Decisión:** el equipo firma cada solicitud a `/mobile/**` con su clave (ECDSA P-256, SHA-256) y manda una sola cabecera, `X-Device-Signature`, con cinco datos: versión, huella de la clave (`k`), hora (`t`), número de un solo uso (`n`) y firma (`s`). El texto firmado incluye la huella, método, dirección con sus parámetros, hora, número, resumen del cuerpo, resumen del token de la persona, `Idempotency-Key`, `If-Match` y `Content-Type`. Formato exacto en [contracts/device-signature.md](contracts/device-signature.md).
- **Por qué:** cierra lo que ADR-004 dejó abierto. Cambiar cualquier dato rompe la firma (E14) y un token copiado a un equipo sin aprobar no sirve sin la clave; copiado a otro aprobado, lo impide R16 (E13). No hay que emitir ni renovar otro token, y `/sync/**` usará lo mismo en el Sprint 12.
- **Comprobado:** con el JDK 25 y una clave de prueba, revisar una firma tarda 0,6 ms (p95) en el equipo de desarrollo, y un texto alterado se rechaza. La huella va en el texto desde la revisión de seguridad de la base (2026-12-29): sin ella, de una firma se calculó otra clave con la que también valía.
- **Tipo de contenido, decidido el 2026-12-30** por la persona responsable del proyecto: entra en la firma, porque decide cómo se lee el cuerpo. La otra opción era no firmarlo y aceptar solo JSON. La firma sigue en la versión 1 porque ningún teléfono firma todavía. La app firma el valor que de verdad sale: OkHttp puede agregarle el `charset`.
- **Alternativas:**
  - *Token corto del equipo a cambio de un desafío firmado:* menos firmas, pero dentro de su vigencia una solicitud capturada se puede repetir o alterar.
  - *DPoP (RFC 9449):* [Keycloak lo soporta desde la 26.4](https://www.keycloak.org/2025/10/dpop-support-26-4) y [Spring Security también](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/dpop-tokens.html). Protege el token, pero sus datos no incluyen el cuerpo, así que no detecta una solicitud alterada, y `/sync/**` no tendrá token de una persona.
  - *Certificado de cliente (mTLS):* HTTPS termina en Traefik, y habría que administrar una autoridad propia.

## R2. Dónde vive la clave
- **Decisión:** en Android Keystore, creada en el equipo al registrarse, sin permiso para exportarla y con respaldo en el entorno seguro del procesador (TEE). No se pide StrongBox.
- **Por qué:** SC-008 permite 50 ms por solicitud. En un [estudio con un Pixel 8](https://arxiv.org/html/2507.07927v1) (tabla 6), firmar un mensaje de 10 KB tardó 20 ms en el TEE y 150 ms en StrongBox. Nuestro texto tiene menos de 1 KB porque el cuerpo entra ya resumido. En ninguno de los dos la clave sale del equipo, que es lo que pide FR-006.
- **Consecuencia:** el plan de CU-17 (`specs/001`, R6) dice «StrongBox si existe» para esta misma clave. Queda como propuesta corregirlo allí.
- **Por comprobar:** el tiempo real en el equipo de referencia más lento, en la historia 2. Si pasa de 50 ms, se reabre R1.
- **Alternativas:** exigir la certificación de la clave (*key attestation*) prueba que nació en el hardware, pero obliga a mantener las raíces de Google; la aprobación con las tres palabras ya cubre el registro.

## R3. Solicitudes repetidas, reintentos y hora equivocada
- **Decisión:**
  - El servidor acepta 5 minutos de diferencia con su hora y guarda cada número de un solo uso durante 11 minutos en PostgreSQL (`identity.device_request`). Un número ya visto se rechaza, también al usar un código: por eso se guarda por huella y no por equipo, que en ese momento todavía no existe.
  - La app firma en un *network interceptor* de OkHttp: cada envío real lleva hora y número nuevos, también los que OkHttp repite solo.
  - Que un reintento no se aplique dos veces lo resuelve `Idempotency-Key`, que ya es obligatoria en las escrituras reintentables.
  - Si la hora está mal, el servidor responde `401 DEVICE_CLOCK` y la app dice «Corrige la fecha y la hora de este equipo».
- **Por qué:** PostgreSQL, porque hay dos réplicas y MongoDB puede caer sin parar la app (`application.yml`, ADR-015). La hora se pide corregir en vez de compensarla porque el ingreso ya lo exige: AppAuth 0.11.1 rechaza el ingreso con más de 10 minutos de diferencia ([`IdToken.java`](https://github.com/openid/AppAuth-Android/blob/0.11.1/library/java/net/openid/appauth/IdToken.java), línea 282).
- **Por comprobar:** la firma nueva en cada reenvío, con una prueba que corta la conexión (MockWebServer), en la historia 2.
- **Alternativas:** guardar los números en memoria falla con dos réplicas; un contador creciente rechaza solicitudes simultáneas que llegan en otro orden.

## R4. Registrar antes de ingresar
- **Decisión:** dos operaciones funcionan solo con la firma del equipo, sin persona: `POST /mobile/devices` (usar el código) y `GET /mobile/devices/current` (cómo va mi registro). Tienen su propia cadena de seguridad, con esas dos rutas exactas y prioridad sobre `/mobile/**`. En la primera, la app manda además su clave pública en `X-Device-Key`, y la huella debe coincidir.
- **Permiso:** `device:enroll`. No es de una persona ni se ofrece en los perfiles: lo tiene quien probó tener una clave, y solo sirve para esas dos operaciones. Así siguen valiendo las pruebas que exigen un permiso en cada operación.
- **Por qué:** quien instala el equipo no tiene por qué tener usuario (E3), y nadie debe escribir su contraseña en un equipo que aún no se aprobó.
- **Consecuencia:** ADR-004 dice que toda `/mobile/**` lleva token; se precisa con esta excepción al integrar la historia 1.

## R5. El código de registro
- **Decisión:** 8 caracteres al azar entre 28 que no se confunden, `23456789ACDEFGHJKMNPQRTUVWXY` (sin 0, O, 1, I, L, B, S ni Z). Se guarda solo su HMAC-SHA256 con una clave del servidor nueva, `TECHSTORE_DEVICE_CODE_KEY`. Se muestra una vez.
- **Por qué:** son 3,8 × 10¹¹ combinaciones. Un resumen sin clave se podría probar entero en poco tiempo si alguien copia la base.
- **Idempotencia (E8):** si la misma clave envía otra vez, recibe su registro tal como está, sin gastar otro código.
- **Identificador:** el equipo hereda el `id` de su código. El historial queda unido desde que se generó, sin otra columna.

## R6. Frenar a quien prueba códigos
- **Decisión, tres frenos (FR-004):**
  1. Por equipo (huella de la clave): al quinto código incorrecto seguido, 15 minutos de espera, aunque el siguiente sea bueno (E7).
  2. Para todos: con 500 incorrectos en 15 minutos, el equipo técnico ve un aviso en el log y nadie espera; con 3 000, los registros se detienen hasta que termine ese plazo, con otro aviso.
  3. En Traefik: 20 por minuto por dirección de internet en `POST /mobile/devices`.
- **Por qué:** crear otra clave es gratis para quien no usa la app, así que el freno por equipo no basta. Con el segundo, la probabilidad de acertar un código vigente es de una en 126 millones cada 15 minutos, y aun así una persona debe aprobar el equipo comparando las tres palabras. El ERP no usa la dirección de internet porque hoy no la recibe de forma confiable del proxy.
- **Riesgo aceptado:** alguien podría detener los registros por un rato. No afecta a los equipos ya registrados. Hoy basta una dirección de internet y, con el tercer freno (T058), hacen falta diez: 20 por minuto son 300 en 15 minutos.
- **Tope decidido el 2026-12-30** por la persona responsable del proyecto: de 500 a 3 000, con el aviso en 500. La revisión de seguridad del 2026-12-29 había sugerido 10 000.

## R7. Las tres palabras
- **Decisión:** el servidor las calcula con los primeros 33 bits de la huella de la clave y la lista de 2 048 palabras que ya usa para las contraseñas temporales. Las entrega al equipo y a la web; no se guardan.
- **Por qué:** otra clave da otras palabras (FR-005), y solo quien tiene la clave puede pedir las suyas, porque la consulta va firmada. Con la lista en un solo sitio no hay dos copias que mantener iguales.
- **Alternativa:** calcularlas también en la app; exige llevar la lista allí y no protege de nada más.

## R8. En qué orden se revisa una solicitud
- **Decisión:** primero el equipo, después la persona, después el permiso.

| Paso | Si falla | Qué hace la app |
|---|---|---|
| Hay cabecera y se entiende | `401 DEVICE_UNVERIFIED` | Aviso de error |
| La clave está registrada | `401 DEVICE_UNKNOWN` | Va a registrar; no borra |
| La firma corresponde | `401 DEVICE_UNVERIFIED` | Aviso de error |
| No fue rechazado ni quitado | `401 DEVICE_REMOVED` | **Borra todo** y muestra «Este equipo ya no tiene acceso» |
| La hora es cercana | `401 DEVICE_CLOCK` | Pide corregir la hora |
| El número no se usó | `401 DEVICE_UNVERIFIED` | Aviso de error |
| Ya fue aprobado | `401 DEVICE_PENDING` | «Falta que lo aprueben» |
| Token de la persona | `401 UNAUTHENTICATED` o `SESSION_EXPIRED` | Como hoy |
| La sesión nació en ese equipo (R16) | `401 UNAUTHENTICATED` | Como hoy |
| La persona puede usar ese equipo | `403 DEVICE_WRONG_BRANCH`, `DEVICE_BRANCH_CLOSED` o `DEVICE_WRONG_OWNER` | Cierra la sesión y dice por qué |

- **Por qué:** un equipo quitado debe enterarse aunque el token haya vencido o la hora esté mal. Además, un equipo sin aprobar no llega a registrar un ingreso ni a consultar Keycloak. `DEVICE_REMOVED` es la única respuesta que borra, y solo sale con una firma buena.
- **Cambio en la app:** hoy, ante cualquier `401`, `SessionInterceptor` renueva el token y repite (comprobado). Con un código `DEVICE_*` no debe hacerlo.

## R9. Qué ve la persona según el equipo
- **Decisión:** `RequestAccess` recibe el equipo de la solicitud. En una caja o depósito deja solo la sucursal del equipo; en un celular, solo entra su dueña, con todas sus sucursales. Si no le queda nada, responde el `403` de R8, que se registra como los demás.
- **Por qué:** es el único lugar que arma los permisos de cada solicitud (comprobado). Al recortar ahí, ningún módulo presente o futuro puede olvidarse del filtro, y Elena entra en cualquier caja pero ve solo esa sucursal (E15).
- **Sin caché:** el equipo se lee en cada solicitud, así que quitarlo rige en la siguiente (FR-013).

## R10. Último uso y estado
- **Decisión:** `last_seen_at` se actualiza como mucho cada 5 minutos. «Sin conexión» no se guarda: se calcula al leer, cuando pasan más de 24 horas.
- **Por qué:** con 24 horas de plazo, 5 minutos no cambian nada y se evita una escritura por solicitud.

## R11. Que la app se entere y borre
- **Decisión:** con la app en pantalla, consulta `GET /mobile/devices/current` cada 30 segundos, al volver a ella y al recuperar la conexión. Si recibe `DEVICE_REMOVED`, borra la base, la sesión, las marcas de tiempo y la clave.
- **Por qué:** cumple el minuto de SC-003 sin notificaciones push, que llegan con la especificación 003. La app ya tiene un ciclo de 30 segundos para las 12 horas (comprobado).
- **Límite:** con la app cerrada, el borrado ocurre al abrirla. El servidor ya no le responde desde antes.

## R12. Historial y lista de sesiones
- **Decisión:**
  - Un evento nuevo, `DeviceChanged`, que `audit` guarda. El código nunca viaja en él.
  - Lo hecho desde la app se registra con canal `APP` y equipo «Caja 1, Centro». Hoy `Actors` escribe siempre `WEB` (comprobado) y se corrige.
  - La lista de sesiones de la persona muestra el nombre del equipo: cruza las sesiones de Keycloak con `identity.device_session` (R16).
- **Comprobado el 2026-12-30** (T045, `AppSessionIdIT`): el dato `sid` del token es el mismo identificador que devuelve la administración de Keycloak 26.8.4, leído con la cuenta de servicio `techstore-identity`. No hace falta cruzar la lista por la hora de ingreso.
- **`DeviceSessionStarted`** no se crea aquí: ninguna historia de la Parte A lo usa. Lo define CU-17 cuando lo necesite.

## R13. Cuadro QR
- **Decisión:**
  - *Web:* `uqr` 0.1.3 (MIT, sin dependencias) calcula los cuadros y un componente `qr-code` de `ui` los dibuja en SVG.
  - *App:* [Google code scanner](https://developers.google.com/ml-kit/code-scanner) 16.1.0. Pide Android 6 o superior (la app ya pide 10) y no necesita el permiso de cámara.
  - *Contenido:* `TECHSTORE:EQUIPO:K7M492QX`. Cualquier otro texto se trata como código que no sirve.
- **Por qué:** la app no toca la cámara ni la imagen, y no hay que diseñar otra pantalla. El QR se arma en el navegador para que el código no pase por otro servicio.
- **Límite:** necesita Google Play y descarga el lector la primera vez. Si falla, queda escribir el código a mano, que siempre está.
- **Privacidad (Ley 29733):** según Google, la imagen y el código leído no salen del equipo, pero la librería le envía datos de uso: marca, modelo, versión de Android, rendimiento y un identificador del equipo para diagnóstico. Antes de producción, una persona decide si basta con informarlo al personal y en Google Play, o si se cambia por un lector que no envía nada, como ZXing, con permiso de cámara y pantalla propia.
- **Alternativa:** CameraX con ML Kit funciona sin Google Play, pero suma permiso, pantalla propia y peso.

## R14. Avisar en la web que el equipo ya se registró
- **Decisión:** mientras el código está en pantalla y vigente, la web consulta la lista cada 5 segundos y la ventana pasa sola a mostrar las tres palabras. Fuera de eso, la lista se actualiza al volver a la pestaña.
- **Por qué:** ayuda a cumplir los 3 minutos de SC-001. Consultar siempre mantendría viva la sesión web, que debe cerrarse a los 30 minutos sin uso; así se alarga 15 minutos como máximo.

## R15. Fin de la excepción de H1
- **Decisión (FR-009):** la historia 2 borra `DeviceSignatureGuard` y su prueba. La firma vale en todos los entornos, sin ningún ajuste para apagarla.
- **Pruebas:** una utilidad firma como un equipo de prueba. Otra recorre todas las operaciones de `/mobile/**` y comprueba que rechazan a un equipo desconocido, por aprobar, rechazado, quitado o sin firma (SC-002). Una operación nueva entra sola en esa prueba.
- **Publicación:** la app anterior deja de funcionar en staging. Por eso las historias 1 y 2 se publican juntas, y después se registra cada teléfono de prueba.

## R16. Una sesión vale solo en el equipo donde nació
- **Decisión:** `identity.device_session` une cada sesión de Keycloak (el dato `sid` del token) con el primer equipo que la usa. Si otro equipo presenta un token de esa sesión, el servidor responde `401 UNAUTHENTICATED`. Un token de la app sin `sid` también se rechaza.
- **Por qué:** la firma sola prueba que el equipo está aprobado, no que la sesión sea suya. Sin esto, la sesión de Lucía copiada de Caja 1 a Caja 3, las dos de Centro, funcionaría, y E13 lo prohíbe.
- **Costo:** una lectura por clave primaria en cada solicitud, y una escritura por ingreso.
- **Comprobado el 2026-12-30** (T045, `AppSessionIdIT`) con Keycloak 26.8.4 y el realm del repositorio: el token de acceso de la app trae `sid`, se conserva en dos renovaciones seguidas y cada ingreso recibe otro. El realm no cambia.
- **Límite:** si alguien copia un token recién creado y lo usa antes que el equipo dueño, la sesión queda en el equipo equivocado y la persona ve que debe ingresar otra vez. Necesita, además, tener ya un equipo aprobado.
- **Alternativa:** DPoP en Keycloak ataría el token a la clave desde que nace y quitaría ese límite. Exige que AppAuth firme el canje del código, y se suma a la firma en vez de reemplazarla (R1).

---

# Parte B sin correo: Mi cuenta y el ingreso

Decisiones de CU-08-E57 y de las historias 5 y 7, sin el envío por correo, que tendrá su plan. «Medido» quiere decir probado el 2026-12-30 con Keycloak 26.8.4 real, el realm y el tema del repositorio, y cuentas de prueba. Lo demás se comprueba en la tarea que se indica.

## R17. La contraseña y el celular nuevos se escriben en la página de ingreso
- **Decisión (FR-020):** Mi cuenta abre la página de ingreso de Keycloak con una acción pedida: `kc_action=UPDATE_PASSWORD` o `kc_action=CONFIGURE_TOTP`. Al terminar o cancelar, Keycloak devuelve a la persona a Mi cuenta. No hay extensión de Keycloak.
- **Clientes propios:** `techstore-web-account` y `techstore-app-account`. Con ellos el tema sabe que debe decir «Escribe tu contraseña actual», y el regreso no pasa por el ingreso de la web.
  - El de la web es confidencial, no tiene alcances y nadie canjea su código: solo sirve para volver. Vuelve a una dirección del servidor, que redirige a Mi cuenta sin parámetros, porque Keycloak agrega el `sid` real (medido).
  - El de la app tiene los mismos alcances que `techstore-app`. La app sí canjea el código y se queda con los tokens nuevos, porque si el navegador del teléfono perdió su sesión, Keycloak crea otra y cierra la anterior. Todo lo que hoy reconoce solo a `techstore-app` debe reconocer también a este.
- **Medido:** pide la contraseña actual aunque la sesión esté abierta (E35); una mala suma al bloqueo de 5 (E36); al terminar la sesión de Keycloak es la misma (`sid`), también con un cliente aparte; «Cancelar» vuelve sin cambiar nada (E39); el tema recibe el nombre del cliente. Si el navegador no tiene sesión, pide usuario y contraseña, y nace otra sesión.
- **Comprobado (T092, `OwnAccountFlowIT`):** el cliente de la app canjea su código, sus tokens traen el destinatario de la app y el mismo `sid`, y se renuevan. En el mismo segundo del ingreso Keycloak no repite la contraseña, porque la acaba de recibir.
- **Comprobado (T114):** si en el navegador había otra persona, la app descarta sus tokens y sigue con los suyos (`AccountChangeFlowTest`).
- **Recorrido (T118, 2026-12-30, emulador con Chrome y servidor real):** con el navegador recién abierto pide solo la contraseña actual; cerrado del todo o con sus datos borrados pide también el usuario. En los tres casos la contraseña cambia, dice «Contraseña guardada.» y la app sigue dentro. Al cancelar no cambia nada; sin internet dice «Necesitas internet»; con otra persona en el navegador lo dice y no cambia de sesión. Falta un teléfono real.
- **Encontrado (T117):** al venir de Mi cuenta el tema no recibía el usuario, y «No incluye tu usuario» salía cumplida siempre. Ahora lo toma de `username`, que Keycloak manda en esa página.
- **Lo que dice la dirección al volver no se cree:** la pantalla pregunta al servidor qué cambió (R19).

## R18. Quien usa el código también lo escribe al cambiar su contraseña
- **Decisión (FR-020, E35):** sí, aprobado por la persona responsable del proyecto el 2026-12-30. El dibujo (`contrasena-actual`) pedía solo la contraseña, y FR-034 dice que el código no se repite con la sesión abierta, «salvo donde otro requisito lo pide».
- **Medido:** Keycloak vuelve a pedir todo el ingreso: contraseña y, a quien lo usa, código. Tampoco lo evitan sus niveles de autenticación (nivel 1 contraseña, nivel 2 código con 12 horas de validez): se probó y lo pidió igual.
- **Por qué:** quien usa el código ve una página más, «Escribe tu código», que ya existe, y queda mejor protegido: quien encuentra la computadora abierta y sabe la contraseña no puede cambiarla. A quien no usa código no le cambia nada.
- **Alternativas:** una extensión de Keycloak en Java, que habría que mantener y revisar en cada versión; o un flujo de solo contraseña para esos clientes, que se descarta: cualquiera con la contraseña de otra persona obtendría una sesión sin código.

## R19. Cómo se entera el servidor
- **Decisión:** Keycloak guarda el evento `UPDATE_CREDENTIAL` y el servidor lo lee en dos momentos: cuando la persona vuelve a Mi cuenta (`settleMyAccountChanges`) y en un trabajo cada 20 segundos, en una sola réplica, por si cerró la ventana antes de volver.
- **Alcance:** cuentan los eventos de cualquier cliente, no solo los de R17. La acción se puede pedir a mano con `techstore-web`, y las demás sesiones también deben cerrarse.
- **Una sola vez:** cada cambio se guarda en `identity.account_change`, con el identificador del evento como único. Los dos caminos pueden correr a la vez.
- **En orden:** Keycloak los entrega del más nuevo al más antiguo (medido); se aplican al revés, con la fila de la persona bloqueada.
- **Lo pendiente se dice:** si el cambio ya se anotó y falta algo en Keycloak, `settleMyAccountChanges` lo termina o responde `503`. Nunca una lista vacía, que la pantalla leería como «canceló».
- **Medido:** el evento trae la persona, la hora, si fue `password` u `otp`, y en `code_id` el `sid` de la sesión que hizo el cambio. Se puede leer 0,2 segundos después del cambio, con la cuenta de servicio `techstore-identity`. No dice qué celular fue. Hoy el realm no los guarda: hay que sumar el tipo a `enabledEventTypes`.
- **Una falla no detiene a las demás:** el trabajo sigue con la persona siguiente si una da error, y aplica el cambio aunque no pueda leer desde qué navegador se hizo.
- **Límite:** Keycloak conserva los eventos 24 horas. Si el servidor está apagado más que eso, el cambio vale, pero no queda en el historial; las sesiones, de 12 horas, ya habrían vencido.
- **Alternativa:** una extensión que avise al servidor en el momento; más piezas para ganar segundos.

## R20. Cerrar las demás sesiones y conservar la que se usa
- **Decisión (FR-023):** al corte que ya existe (`app_user.sessions_valid_from`) se suma `kept_session_id`, el `sid` que se salva. Una sesión vale si ingresó después del corte o si es la conservada. Cualquier otro corte (Administrador, baja) borra esa excepción y el permiso de R22.
- **Un cambio atrasado no revive nada:** el corte de una contraseña es la hora del cambio. Si al aplicarlo ya hay un corte posterior, este se queda y no se conserva ninguna sesión.
- **Dónde está el `sid`:** la web lo guarda en su sesión al ingresar y la app lo trae en su token. Las sesiones abiertas antes de publicar esto no lo tienen y se cierran con el primer cambio propio.
- **Además:** la página manda `logout-sessions=on`, y Keycloak cierra sus otras sesiones. Medido: la app ya no pudo renovar. Solo con eso, un token de la app seguiría vivo hasta 5 minutos; por eso hace falta el corte.
- **Medido:** `auth_time` queda en segundos y el evento en milisegundos. Sin la sesión conservada, el corte rechazaría la sesión nueva de la app por esa diferencia.
- **En el mismo segundo:** `auth_time` no trae milisegundos, así que un ingreso hecho en el mismo segundo del cambio parece anterior y se cierra. Basta entrar otra vez.
- **Caso límite:** si el navegador de la computadora perdió la sesión de Keycloak, el cambio nace en otra sesión y la persona debe ingresar otra vez en la web.

## R21. Comprobar un código dentro de Mi cuenta
- **Decisión (FR-021, FR-022):** la ventana envía los seis números al servidor, y este pregunta a Keycloak con un cliente confidencial, `techstore-code-check`, cuyo flujo solo revisa usuario y código. La persona sale siempre de la sesión, nunca de la solicitud (E43).
- **Medido:** un código malo da `400` y suma al bloqueo de 5; uno bueno da `200` y pone el conteo en cero; el mismo código no sirve dos veces. Con la cuenta bloqueada responde igual que con un código malo, y con una cuenta sin celular, `500`: el servidor revisa las dos cosas aparte.
- **Tope propio:** 5 comprobaciones por persona cada 15 minutos, buenas o malas (`identity.code_check`). Sin él, quien tuviera la sesión y el teléfono de alguien podría reiniciar el conteo con cada código bueno y seguir probando contraseñas.
- **Cuidados:** la sesión que crea se cierra en el momento (medido: `204`); el cliente no tiene alcances, así que sus tokens no abren ninguna API; su secreto va en una variable de entorno, `TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET`.
- **Comprobado (T099):** con el cliente ya sin alcances, un código bueno da `200`; el token no trae persona ni destinatario. Una contraseña no le sirve.
- **Alternativa:** hacerlo todo en la página de ingreso quitaría este cliente, pero cambia las ventanas aprobadas `celular` y `codigo-apagar`.

## R22. Conectar un celular pide un permiso
- **Decisión (E38 a E40):** todo celular se conecta con un permiso de 10 minutos en `identity.phone_change`, que da `startMyPhoneConnection`: al cambiar, después de un código bueno del anterior; al encender, sin código. Con él se abre `CONFIGURE_TOTP`.
- **El permiso vale una vez,** para la sesión que lo pidió, y se gasta en la misma transacción que aplica el cambio. Se compara con la hora del evento, no con la hora en que corre el trabajo.
- **Con permiso:** el servidor conserva el celular nuevo, borra los demás y cierra las otras sesiones. Si la persona cancela, no pasa nada (E39).
- **Sin permiso:** se borra el nuevo. Si había otro, además se cierran todas las sesiones, como hoy hace `RegisterLoginService`. Única excepción: quien está obligado y no tenía ninguno, porque lo conecta al ingresar.
- **Por qué también al encender:** la sesión de Keycloak dura 12 horas y la del ERP 30 minutos sin uso. Sin permiso, quien encuentre un navegador donde el ERP ya se cerró podría conectar su teléfono a mano.
- **Qué celular es:** el evento no lo dice (medido). Es el creado justo antes: la diferencia fue de 9 y 32 milisegundos. Lo que se borra y lo que queda se decide una vez y se guarda por su identificador; un reintento no lo vuelve a decidir.
- **Cambiar la contraseña en otra sesión anula el permiso:** la que lo pidió queda cerrada, y conectar el celular no debe revivirla.
- **Un ingreso en medio:** con un permiso vigente o un cambio a medio terminar, `RegisterLoginService` no borra ningún celular; esa sesión entra sin accesos delicados hasta que se aplique el cambio.
- **Nombre:** Keycloak rechaza dos celulares con el mismo nombre (medido), y el tema los llama siempre «Celular». El tema agrega la fecha y la hora al nombre; no se ve en pantalla.
- **Mientras haya dos:** Keycloak acepta códigos del primero (medido). Dura lo que tarda en volver a Mi cuenta, o 20 segundos. Por eso, al cambiar de celular el corte es la hora en que se aplica.
- **Sin pedir la contraseña otra vez:** Keycloak la pide si el ingreso fue hace más de 5 minutos. Para seguir los dibujos, `max_auth_age` de `CONFIGURE_TOTP` pasa a 43200 segundos, el largo de la sesión (medido). Lo que protege es el permiso.

## R23. Encender y apagar el código
- **Encender (E40):** R22 sin celular previo. El ingreso ya pide el código a quien tiene uno conectado, así que rige desde el próximo. No cierra otras sesiones.
- **Apagar:** código bueno (R21) y borrar el celular con lo que ya usa CU-19. Quien está obligado recibe `409 PHONE_REQUIRED`, aunque envíe la solicitud a mano (E41); «obligado» se calcula en el momento y con el turno de `AccessLock`, para que nadie cambie sus perfiles mientras tanto. No cierra otras sesiones.
- **«Entró con código» se pierde al apagarlo:** la sesión web lo guarda al ingresar. Desde ahora vale solo si la persona tiene un celular conectado, o conservaría accesos delicados que recibiera después. Tampoco vuelve si conecta otro celular en esa sesión: `code_off_at` guarda la hora en que lo apagó, y los accesos delicados piden un ingreso posterior.
- **Conectar el celular al ingresar cuenta como código solo en ese ingreso** (precisa R10 de la spec 007). El servidor compara el `sid` del aviso con el de la sesión. Medido: quien sabía la contraseña y dejaba un ingreso a medias entraba «con código» si la dueña conectaba su celular en ese rato.
- **Si Keycloak lo borró y la respuesta no llegó,** repetir termina lo que faltaba y responde `204`: solo dice «no tiene celular» cuando el ERP tampoco lo tiene.
- **Riesgo aceptado:** alguien que usa la computadora con el ERP todavía abierto de una persona sin código puede conectar su propio teléfono y dejarla afuera. Un Administrador lo quita (CU-19-E36) y queda en el historial.

## R24. Mis sesiones
- **Decisión (FR-024):** la lista une las sesiones web (MongoDB) y las de la app (Keycloak), con su último uso. Las de la app llevan el nombre del equipo, desde `device_session` (R12, R16). La que hace la solicitud va marcada.
- **Identificador:** el resumen SHA-256 del identificador real, que nunca sale del servidor porque con él se podría suplantar la sesión. El servidor lo busca solo entre las sesiones de esa persona: una ajena da `404` (E52).
- **Cerrar:** la web se borra de MongoDB y vale al instante, y también se cierra su sesión de Keycloak. En la app se cierra la de Keycloak (medido: `204`) y su `sid` se guarda en `identity.closed_session`; el servidor la rechaza en la siguiente solicitud, sin esperar los 5 minutos del token (E51), aunque esa sesión todavía no hubiera hecho ninguna.
- **Si Keycloak no responde:** `503`, como en Usuarios. No se muestra una lista a medias que parezca completa.

## R25. Qué es un equipo ya usado
- **Decisión (FR-038):** `identity.known_client`, por persona. En la app, el equipo registrado. En la web, una cookie `__Host-` con 32 bytes al azar, `HttpOnly`, `Secure` y de 400 días, que es lo máximo que aceptan los navegadores; la base guarda solo su resumen.
- **La cookie no da acceso:** solo dice «este navegador ya se usó». Dos personas en el mismo navegador se cuentan aparte.
- **Cuándo se anota:** aparte de la revisión del celular, que a veces termina antes. En la web, siempre al abrir la sesión; si no se puede guardar, no se abre. En la app, la primera vez que se usa cada `sid` (R16), aunque la persona haya ingresado después en otro lado.
- **Al publicar:** nadie tiene equipos conocidos. El primer ingreso de cada cuenta guarda el suyo sin avisar, igual que en una cuenta nueva. Hoy solo hay cuentas de prueba; si ya hubiera personas reales, habría que revisar esto antes de publicar.
- **Borrar las cookies o usar una ventana privada** cuenta como equipo nuevo (ya está en los casos límite).
- **Alternativa:** reconocer por navegador y dirección de internet: la dirección cambia sola y toda la tienda comparte una.

## R26. Quién puede quitar el aviso
- **Decisión (E60):** cada sesión sabe con qué equipo conocido entró. Puede responder solo si ese equipo se usó por primera vez **antes** del ingreso avisado. Tampoco responde un equipo que tiene su propio aviso pendiente: si no, un extraño que entra desde dos equipos quitaría el segundo aviso con el primero. Lo decide el servidor; si no, `403 NOTICE_NEEDS_KNOWN_CLIENT`.
- **«Sí, fui yo»** quita el aviso. **«No fui yo»** lo deja marcado y abre el cambio de contraseña. Si se completa en 15 minutos y desde ese mismo navegador o equipo, el aviso se quita y el equipo extraño se olvida, de modo que otro ingreso suyo volvería a avisar. Si se cancela, el aviso sigue. Se compara el equipo y no la sesión, porque en el teléfono puede nacer otra (R17).
- **Vence** a los 30 días. No se puede apagar.

## R27. Cómo llega el aviso a las pantallas
- **Web:** viaja en `getMyAuthorization`, que ya se consulta al abrir, al volver a la pestaña y cada 50 segundos con uso. No suma consultas ni alarga la sesión.
- **App:** en `getMyMobileAccount`, al abrir, al volver a la app y al recuperar la conexión. Sin notificación push.

## R28. «Olvidé mi contraseña» sin correo
- **Decisión (E57):** una vista dentro de la misma página de ingreso, que se muestra con un enlace interno (`#olvide`) y CSS, sin consultar al servidor. Por eso es igual para todas las personas. Vale para la web y para la app, que usan esa página.
- **Medido:** con `resetPasswordAllowed` apagado, pedir el enlace directo a Keycloak da `400` y la misma página, exista o no el usuario.
- **Después:** el plan del correo decide aquí mismo si se muestra «Enviar enlace».

## R29. Mi cuenta en la app sin internet
- **Decisión (E42):** la app guarda perfiles y sucursales junto al perfil que ya tiene en su base cifrada, y los borra con él. «Cambiar contraseña» se apaga sin conexión.

## R30. Permisos e historial
- **`self:edit`** se suma a los permisos base de toda cuenta activa, sin aparecer en los perfiles. Ver usa `self:view` y cerrar una sesión propia, `session:close` (FR-031). Ninguna operación recibe una persona.
- **Historial:** nuevos valores de `UserAccountChanged.kind` (ver [contracts/events.md](contracts/events.md)). Con la persona como autora y el navegador o equipo de la sesión que hizo el cambio, si todavía existe.

## R31. El código en cada ingreso (E56)
- **Decisión:** no se construye nada. La web ya ingresa con `prompt=login` y la página nunca ofreció recordar el equipo. Solo se agrega la prueba.

## R32. Apagar en Keycloak las acciones que no se usan
- **Decisión:** el realm deja encendidas solo `UPDATE_PASSWORD` y `CONFIGURE_TOTP`. Va con E57, sin esperar a la historia 5, porque ya pasa hoy.
- **Medido:** el realm no declara sus acciones y Keycloak trae varias encendidas. Con la sesión abierta y el identificador del celular, `kc_action=delete_credential` ofreció borrarlo: así Elena, obligada, se saltaría E41. Apagada, vuelve con error. También están encendidas las de cambiar los datos propios, que hace el Administrador, y las de llaves y códigos de respaldo.
- **Comprobado (T086, T135):** el realm se importa con las 14 acciones declaradas, 12 apagadas, y ninguna queda sin declarar. El ingreso sigue igual con `VERIFY_PROFILE` apagada, también con una contraseña temporal.
- **El orden cuenta:** Keycloak pide las pendientes por `priority`. La lista conserva el de siempre: primero conectar el celular y después crear la contraseña.
